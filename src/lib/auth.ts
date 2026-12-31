import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { cache } from "react";
import { db } from "./db";
import { isDemoMode } from "./mode";
import type { CurrentUser } from "./types";

const DEMO_USER: CurrentUser = { id: "demo-user", name: "Vecino de prueba", phone: null, needsName: false };

export const SESSION_COOKIE = "sm_session";
const SESSION_DAYS = 60;

const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");

/** Usuario con sesión iniciada (una sola consulta por visita). */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  if (isDemoMode) {
    await connection();
    return DEMO_USER;
  }
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const [u] = await db()<{ id: string; name: string | null; phone: string }[]>`
    select u.id, u.name, u.phone
    from auth.sessions s join auth.users u on u.id = s.user_id
    where s.token_hash = ${sha256(token)} and s.expires_at > now()`;
  if (!u) return null;
  return { id: u.id, name: u.name ?? "Vecino", phone: u.phone, needsName: !u.name };
});

/** Id del usuario actual o null (para las reglas de seguridad de la base de datos). */
export async function viewerId(): Promise<string | null> {
  return (await getCurrentUser())?.id ?? null;
}

/** Abre sesión: guarda el hash del token y deja el token en una cookie httpOnly. Solo en Server Actions. */
export async function startSession(userId: string) {
  const token = randomBytes(32).toString("base64url");
  await db()`
    insert into auth.sessions (token_hash, user_id, expires_at)
    values (${sha256(token)}, ${userId}, now() + ${`${SESSION_DAYS} days`}::interval)`;
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_DAYS * 86_400,
  });
}

/** Cierra la sesión actual (en la base de datos y en el navegador). */
export async function endSession() {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (token && !isDemoMode) await db()`delete from auth.sessions where token_hash = ${sha256(token)}`;
  store.delete(SESSION_COOKIE);
}

export async function setUserName(userId: string, name: string) {
  await db()`update auth.users set name = ${name} where id = ${userId}`;
}
