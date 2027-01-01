"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import {
  endSession,
  forgetDevice,
  getCurrentUser,
  loginWithDevice,
  needsProfile,
  rememberDevice,
  saveUserProfile,
  setUserRole,
  startSession,
} from "@/lib/auth";
import { getProviderByUser } from "@/lib/data";
import type { Role } from "@/lib/types";
import { isDemoMode } from "@/lib/mode";
import { sendLoginCode, verifyLoginCode } from "@/lib/otp";
import { formatPhone, isValidPeruCell, normalizePhone } from "@/lib/phone";
import { safeNext } from "@/lib/safe-next";

export type LoginState = {
  step: "phone" | "code";
  phone?: string;
  error?: string;
  info?: string;
  /** Solo en modo prueba (sin WhatsApp configurado): el código se muestra en pantalla. */
  devCode?: string;
  attempt?: number;
};

const text = (fd: FormData, key: string) => String(fd.get(key) ?? "").trim();

async function clientIp() {
  const h = await headers();
  return (h.get("x-forwarded-for") ?? "").split(",")[0].trim() || h.get("x-real-ip") || "desconocida";
}

export async function loginAction(prev: LoginState, fd: FormData): Promise<LoginState> {
  if (isDemoMode) redirect("/");
  const intent = text(fd, "intent");
  const next = safeNext(text(fd, "next"));
  const phone = normalizePhone(text(fd, "phone"));

  if (intent === "change") return { step: "phone", phone, attempt: Date.now() };

  if (!isValidPeruCell(phone)) {
    return { step: "phone", phone, error: "Escribe tu celular: 9 dígitos que empiezan con 9.", attempt: Date.now() };
  }

  if (intent === "send") {
    const r = await sendLoginCode(phone, await clientIp());
    if (!r.ok) {
      // Si ya había un código en camino, deja seguir en el paso del código.
      return { step: prev.step === "code" ? "code" : "phone", phone, error: r.error, attempt: Date.now() };
    }
    return {
      step: "code",
      phone,
      info: `Te enviamos un código por WhatsApp al ${formatPhone(phone)}.`,
      devCode: r.devCode,
      attempt: Date.now(),
    };
  }

  // intent === "verify"
  const code = text(fd, "code").replace(/\D/g, "");
  if (code.length !== 6) {
    return { step: "code", phone, error: "El código tiene 6 números.", attempt: Date.now() };
  }
  const r = await verifyLoginCode(phone, code);
  if (!r.ok) return { step: "code", phone, error: r.error, attempt: Date.now() };

  await startSession(r.userId);
  if (fd.get("remember") === "on") await rememberDevice(r.userId);
  else await forgetDevice();
  redirect(r.needsProfile ? profileUrl(next) : next);
}

const profileUrl = (next: string) => `/ingresar/perfil?next=${encodeURIComponent(next)}`;
const isRole = (v: string): v is Role => v === "cliente" || v === "maestro";

export type ProfileState = { error?: string; name?: string; role?: string; attempt?: number };

/** Primer ingreso: nombre, si pide servicios o es maestro, y aceptar los términos. */
export async function saveProfileAction(_: ProfileState, fd: FormData): Promise<ProfileState> {
  const user = await getCurrentUser();
  if (!user) redirect("/ingresar");
  const next = safeNext(text(fd, "next"));
  const name = text(fd, "name").replace(/\s+/g, " ");
  const role = text(fd, "role");
  const back = (error: string): ProfileState => ({ error, name, role, attempt: Date.now() });
  if (name.length < 2 || name.length > 60) return back("Escribe tu nombre (entre 2 y 60 letras).");
  if (!isRole(role)) return back("Elige cómo vas a usar la app.");
  if (fd.get("terms") !== "on") return back("Para continuar, acepta los términos y condiciones.");
  if (!isDemoMode) await saveUserProfile(user.id, { name, role });
  // Un maestro nuevo sigue a armar su perfil de trabajo.
  if (role === "maestro" && !(await getProviderByUser(user.id))) {
    redirect(next !== "/" ? `/ofrecer?next=${encodeURIComponent(next)}` : "/ofrecer");
  }
  redirect(next);
}

/** Cambiar entre "pido servicios" y "soy maestro" (desde Mi actividad). */
export async function switchRoleAction(fd: FormData) {
  const user = await getCurrentUser();
  if (!user) redirect("/ingresar?next=/actividad");
  const role = text(fd, "role");
  if (!isRole(role)) redirect("/actividad");
  if (!isDemoMode) await setUserRole(user.id, role);
  if (role === "maestro" && !(await getProviderByUser(user.id))) redirect("/ofrecer");
  redirect(role === "maestro" ? "/necesito" : "/actividad");
}

/** Entrar con el celular recordado (sin código). */
export async function deviceLoginAction(fd: FormData) {
  const next = safeNext(text(fd, "next"));
  const u = await loginWithDevice();
  if (!u) redirect(`/ingresar?next=${encodeURIComponent(next)}&vencido=1`);
  redirect(needsProfile(u) ? profileUrl(next) : next);
}

/** "Usar otro número": olvida el celular recordado y vuelve al formulario. */
export async function forgetDeviceAction(fd: FormData) {
  const next = safeNext(text(fd, "next"));
  await forgetDevice();
  redirect(`/ingresar?next=${encodeURIComponent(next)}`);
}

/** Cerrar sesión (el celular recordado se mantiene). Como Server Action redirige bien también detrás de Traefik. */
export async function logoutAction() {
  await endSession();
  redirect("/");
}
