"use client";

import { MessageCircle, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { useActionState } from "react";
import { SubmitButton } from "@/components/submit-button";
import { formatPhone } from "@/lib/phone";
import { loginAction, type LoginState } from "./actions";

export function LoginForm({ next }: { next: string }) {
  const [state, action] = useActionState<LoginState, FormData>(loginAction, { step: "phone" });

  if (state.step === "phone") {
    return (
      <form action={action} key={state.attempt} className="space-y-3">
        <input type="hidden" name="next" value={next} />
        <input type="hidden" name="intent" value="send" />
        <label htmlFor="phone" className="block text-sm font-semibold">Tu celular</label>
        <div className="flex items-stretch overflow-hidden rounded-xl border border-slate-300 bg-white focus-within:border-orange-500 focus-within:ring-2 focus-within:ring-orange-200">
          <span className="flex items-center border-r border-slate-200 bg-slate-50 px-3 text-slate-500">+51</span>
          <input
            id="phone"
            name="phone"
            type="tel"
            inputMode="numeric"
            autoComplete="tel-national"
            required
            maxLength={11}
            defaultValue={state.phone ? formatPhone(state.phone) : ""}
            placeholder="987 654 321"
            className="w-full px-3 py-3 text-lg tracking-wide outline-none"
            autoFocus
          />
        </div>
        {state.error && <p className="text-sm text-red-600" role="alert">{state.error}</p>}
        <SubmitButton className="btn-primary w-full gap-2">
          <MessageCircle className="h-5 w-5" aria-hidden /> Enviarme código por WhatsApp
        </SubmitButton>
        <p className="flex items-start gap-1.5 text-xs text-slate-500">
          <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
          Sin contraseñas. Tu número no se muestra a nadie hasta que tú lo decidas.
        </p>
        <p className="text-xs text-slate-500">
          Al continuar aceptas los{" "}
          <Link href="/terminos" className="font-medium text-orange-700 underline">términos y condiciones</Link>.
        </p>
      </form>
    );
  }

  return (
    <div className="space-y-3" key={state.attempt}>
      {state.info && <p className="text-sm text-slate-700">{state.info}</p>}
      {state.devCode && (
        <p className="rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-900" data-testid="dev-code">
          Modo prueba (WhatsApp aún no conectado). Tu código es <b className="tracking-widest">{state.devCode}</b>
        </p>
      )}
      <form action={action} className="space-y-3">
        <input type="hidden" name="next" value={next} />
        <input type="hidden" name="phone" value={state.phone} />
        <input type="hidden" name="intent" value="verify" />
        <label htmlFor="code" className="block text-sm font-semibold">Código de 6 números</label>
        <input
          id="code"
          name="code"
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9]*"
          maxLength={6}
          required
          placeholder="······"
          className="input text-center text-2xl font-bold tracking-[0.5em]"
          autoFocus
        />
        <label className="flex items-start gap-2 text-sm text-slate-700">
          <input type="checkbox" name="remember" defaultChecked className="mt-0.5 h-4 w-4 accent-orange-600" />
          <span>
            Recordar este celular por 30 días
            <span className="block text-xs text-slate-500">No te pediremos código al volver a entrar. No lo marques en un celular prestado.</span>
          </span>
        </label>
        {state.error && <p className="text-sm text-red-600" role="alert">{state.error}</p>}
        <SubmitButton className="btn-primary w-full">Ingresar</SubmitButton>
      </form>
      <form action={action} className="flex flex-wrap justify-between gap-2 text-sm">
        <input type="hidden" name="next" value={next} />
        <input type="hidden" name="phone" value={state.phone} />
        <button name="intent" value="change" className="text-slate-500 underline">Cambiar número</button>
        <button name="intent" value="send" className="font-medium text-orange-700 underline">Reenviar código</button>
      </form>
    </div>
  );
}
