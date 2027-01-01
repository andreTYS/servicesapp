"use client";

import { Hammer, Search } from "lucide-react";
import Link from "next/link";
import { useActionState } from "react";
import { SubmitButton } from "@/components/submit-button";
import type { Role } from "@/lib/types";
import { saveProfileAction, type ProfileState } from "../actions";

const ROLES = [
  { value: "cliente", title: "Necesito un servicio", text: "Pido maestros y elijo la mejor oferta", Icon: Search },
  { value: "maestro", title: "Soy maestro", text: "Ofrezco mi trabajo y oferto en pedidos", Icon: Hammer },
] as const;

export function ProfileForm({ next, defaultName, defaultRole }: { next: string; defaultName: string; defaultRole: Role | null }) {
  const [state, action] = useActionState<ProfileState, FormData>(saveProfileAction, {});
  const role = state.role ?? defaultRole ?? "";

  return (
    <form action={action} key={state.attempt} className="space-y-4">
      <input type="hidden" name="next" value={next} />
      <div>
        <label htmlFor="name" className="label">¿Cómo te llamas?</label>
        <input
          id="name"
          name="name"
          required
          minLength={2}
          maxLength={60}
          defaultValue={state.name ?? defaultName}
          placeholder="Ej.: Rosa Quispe"
          autoComplete="name"
          className="input"
        />
      </div>

      <fieldset>
        <legend className="label">¿Cómo vas a usar la app?</legend>
        <div className="grid grid-cols-2 gap-2">
          {ROLES.map(({ value, title, text, Icon }) => (
            <label
              key={value}
              className="flex cursor-pointer flex-col items-center gap-1.5 rounded-2xl border-2 border-slate-200 bg-white p-3 text-center has-[:checked]:border-orange-500 has-[:checked]:bg-orange-50"
            >
              <input type="radio" name="role" value={value} required defaultChecked={role === value} className="sr-only" />
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-orange-100 text-orange-700">
                <Icon className="h-6 w-6" aria-hidden />
              </span>
              <span className="text-sm font-bold text-slate-900">{title}</span>
              <span className="text-xs leading-snug text-slate-500">{text}</span>
            </label>
          ))}
        </div>
        <p className="mt-1.5 text-xs text-slate-500">Puedes cambiarlo cuando quieras en Mi actividad.</p>
      </fieldset>

      <label className="flex items-start gap-2 rounded-xl bg-slate-50 p-3 text-sm text-slate-700">
        <input type="checkbox" name="terms" required className="mt-0.5 h-4 w-4 shrink-0 accent-orange-600" />
        <span>
          Leí y acepto los{" "}
          <Link href="/terminos" target="_blank" className="font-semibold text-orange-700 underline">
            términos y condiciones
          </Link>{" "}
          y la política de privacidad.
        </span>
      </label>

      {state.error && <p className="text-sm text-red-600" role="alert">{state.error}</p>}
      <SubmitButton className="btn-primary w-full">Continuar</SubmitButton>
    </form>
  );
}
