import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { cache } from "react";
import { db } from "./db";
import { isDemoMode } from "./mode";
import { TERMS_VERSION } from "./config";
import type { CurrentUser, Role } from "./types";

const DEMO_USER: CurrentUser = { id: "demo-user", name: "Vecino de prueba", phone: null, role: "cliente", needsProfile: false };

export const SESSION_COOKIE = "sm_session";
const SESSION_DAYS = 60;
export const DEVICE_COOKIE = "sm_device";
const DEVICE_DAYS = 30;

const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");

/** Usuario con sesión iniciada (una sola consulta por visita). */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  if (isDemoMode) {
    await connection();
    return DEMO_USER;
  }
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const [u] = await db()<{ id: string; name: string | null; phone: string; role: Role | null; terms_version: string | null }[]>`
    select u.id, u.name, u.phone, u.role, u.terms_version
    from auth.sessions s join auth.users u on u.id = s.user_id
    where s.token_hash = ${sha256(token)} and s.expires_at > now()`;
  if (!u) return null;
  return {
    id: u.id,
    name: u.name ?? "Vecino",
    phone: u.phone,
    role: u.role,
    needsProfile: needsProfile(u),
  };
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
  (await cookies()).set(SESSION_COOKIE, token, cookieOptions(SESSION_DAYS));
}

const cookieOptions = (days: number) => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
  maxAge: days * 86_400,
});

/** Cierra la sesión actual (en la base de datos y en el navegador). */
export async function endSession() {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (token && !isDemoMode) await db()`delete from auth.sessions where token_hash = ${sha256(token)}`;
  store.delete(SESSION_COOKIE);
}

/** Falta nombre, rol o aceptar la versión vigente de los términos. */
export const needsProfile = (u: { name: string | null; role: string | null; terms_version: string | null }) =>
  !u.name || !u.role || u.terms_version !== TERMS_VERSION;

/** Guarda el perfil del primer ingreso (nombre, rol y aceptación de términos). */
export async function saveUserProfile(userId: string, p: { name: string; role: Role }) {
  await db()`
    update auth.users
    set name = ${p.name}, role = ${p.role}, terms_version = ${TERMS_VERSION}, terms_accepted_at = now()
    where id = ${userId}`;
}

export async function setUserRole(userId: string, role: Role) {
  await db()`update auth.users set role = ${role} where id = ${userId}`;
}

// ---------- Celular recordado ----------

export type RememberedUser = { id: string; name: string | null; phone: string; role: Role | null; terms_version: string | null };

/** Dueño del celular recordado en este navegador (si el recuerdo sigue vigente). */
export async function getRememberedUser(): Promise<RememberedUser | null> {
  if (isDemoMode) return null;
  const token = (await cookies()).get(DEVICE_COOKIE)?.value;
  if (!token) return null;
  const [u] = await db()<RememberedUser[]>`
    select u.id, u.name, u.phone, u.role, u.terms_version
    from auth.devices d join auth.users u on u.id = d.user_id
    where d.token_hash = ${sha256(token)} and d.expires_at > now()`;
  return u ?? null;
}

/** Recuerda este celular por 30 días (reemplaza un recuerdo anterior). Solo en Server Actions. */
export async function rememberDevice(userId: string) {
  await forgetDevice();
  const token = randomBytes(32).toString("base64url");
  await db()`
    insert into auth.devices (token_hash, user_id, expires_at)
    values (${sha256(token)}, ${userId}, now() + ${`${DEVICE_DAYS} days`}::interval)`;
  (await cookies()).set(DEVICE_COOKIE, token, cookieOptions(DEVICE_DAYS));
}

/**
 * Entra con el celular recordado, sin código. Devuelve el usuario o null si el
 * recuerdo ya no vale (venció o se olvidó). El plazo de 30 días no se alarga.
 */
export async function loginWithDevice(): Promise<RememberedUser | null> {
  const token = (await cookies()).get(DEVICE_COOKIE)?.value;
  if (!token || isDemoMode) return null;
  const [u] = await db()<RememberedUser[]>`
    with d as (
      update auth.devices set last_used_at = now()
      where token_hash = ${sha256(token)} and expires_at > now()
      returning user_id
    )
    select u.id, u.name, u.phone, u.role, u.terms_version from d join auth.users u on u.id = d.user_id`;
  if (!u) {
    await forgetDevice();
    return null;
  }
  await db()`update auth.users set last_login_at = now() where id = ${u.id}`;
  await startSession(u.id);
  return u;
}

/** Olvida el celular recordado (en la base de datos y en el navegador). */
export async function forgetDevice() {
  const store = await cookies();
  const token = store.get(DEVICE_COOKIE)?.value;
  if (!token) return;
  if (!isDemoMode) await db()`delete from auth.devices where token_hash = ${sha256(token)}`;
  store.delete(DEVICE_COOKIE);
}
