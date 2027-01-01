import "server-only";
import { createHmac, randomInt, timingSafeEqual } from "node:crypto";
import { needsProfile } from "./auth";
import { db } from "./db";
import { sendWhatsApp } from "./whatsapp";
import { APP_NAME } from "./config";

// Login con código de 6 dígitos por WhatsApp.
// - Se guarda solo el HMAC del código (con AUTH_SECRET), nunca el código.
// - Vence en 5 minutos, máximo 5 intentos por código.
// - Máximo 1 código por minuto y 5 por hora por número; 20 por hora por IP.

const CODE_MINUTES = 5;
const MAX_ATTEMPTS = 5;
const PER_PHONE_HOUR = 5;
const PER_IP_HOUR = 20;

function secret() {
  const s = process.env.AUTH_SECRET ?? "";
  if (s.length >= 32) return s;
  if (process.env.NODE_ENV === "production") throw new Error("Falta AUTH_SECRET");
  return "solo-para-desarrollo-no-usar-en-produccion";
}

const hashCode = (phone: string, code: string) =>
  createHmac("sha256", secret()).update(`${phone}:${code}`).digest("hex");

export type SendCodeResult = { ok: true; devCode?: string } | { ok: false; error: string };

export async function sendLoginCode(phone: string, ip: string): Promise<SendCodeResult> {
  const sql = db();
  await sql`delete from auth.otp_codes where created_at < now() - interval '1 day'`;

  const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
  const error = await sql.begin(async (tx) => {
    // De a uno por número, para que dos pedidos simultáneos no se salten el límite.
    await tx`select pg_advisory_xact_lock(hashtext(${phone}))`;
    const [limits] = await tx<{ last_min: number; last_hour: number; ip_hour: number }[]>`
      select
        count(*) filter (where phone = ${phone} and created_at > now() - interval '1 minute')::int as last_min,
        count(*) filter (where phone = ${phone})::int as last_hour,
        count(*) filter (where ip = ${ip})::int as ip_hour
      from auth.otp_codes
      where created_at > now() - interval '1 hour'`;
    if (limits.last_min > 0) return "Ya te enviamos un código. Espera un minuto para pedir otro.";
    if (limits.last_hour >= PER_PHONE_HOUR || limits.ip_hour >= PER_IP_HOUR)
      return "Pediste muchos códigos. Intenta de nuevo en una hora.";
    await tx`update auth.otp_codes set used_at = now() where phone = ${phone} and used_at is null`;
    await tx`
      insert into auth.otp_codes (phone, code_hash, ip, expires_at)
      values (${phone}, ${hashCode(phone, code)}, ${ip}, now() + ${`${CODE_MINUTES} minutes`}::interval)`;
    return null;
  });
  if (error) return { ok: false, error };

  const sent = await sendWhatsApp(
    phone,
    `*${code}* es tu código para ingresar a ${APP_NAME}.\nVence en ${CODE_MINUTES} minutos. No lo compartas con nadie.`,
  );
  if (!sent.ok) {
    await sql`update auth.otp_codes set used_at = now() where phone = ${phone} and used_at is null`;
    return { ok: false, error: "No pudimos enviarte el WhatsApp. Intenta de nuevo en unos minutos." };
  }
  return sent.dev ? { ok: true, devCode: code } : { ok: true };
}

export type VerifyResult = { ok: true; userId: string; needsProfile: boolean } | { ok: false; error: string };

export async function verifyLoginCode(phone: string, code: string): Promise<VerifyResult> {
  return db().begin(async (tx) => {
    const [otp] = await tx<{ id: string; code_hash: string; attempts: number }[]>`
      select id, code_hash, attempts from auth.otp_codes
      where phone = ${phone} and used_at is null and expires_at > now()
      order by created_at desc limit 1
      for update`;
    if (!otp) return { ok: false, error: "El código venció o ya se usó. Pide uno nuevo." } as const;

    const good = Buffer.from(otp.code_hash, "hex");
    const given = Buffer.from(hashCode(phone, code), "hex");
    if (!timingSafeEqual(good, given)) {
      const attempts = otp.attempts + 1;
      const left = MAX_ATTEMPTS - attempts;
      await tx`
        update auth.otp_codes
        set attempts = ${attempts}, used_at = ${left <= 0 ? tx`now()` : null}
        where id = ${otp.id}`;
      return {
        ok: false,
        error: left > 0 ? `Código incorrecto. Te quedan ${left} intento${left === 1 ? "" : "s"}.` : "Código incorrecto. Pide uno nuevo.",
      } as const;
    }

    await tx`update auth.otp_codes set used_at = now() where id = ${otp.id}`;
    const [user] = await tx<{ id: string; name: string | null; role: string | null; terms_version: string | null }[]>`
      insert into auth.users (phone, last_login_at) values (${phone}, now())
      on conflict (phone) do update set last_login_at = now()
      returning id, name, role, terms_version`;
    return { ok: true, userId: user.id, needsProfile: needsProfile(user) } as const;
  }) as Promise<VerifyResult>;
}
