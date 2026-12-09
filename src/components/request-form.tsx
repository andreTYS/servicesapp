"use client";

import { CircleCheck, Megaphone } from "lucide-react";
import { useActionState } from "react";
import { createRequestAction, type FormState } from "@/app/actions";
import { CATEGORIES, DISTRICTS } from "@/lib/config";

export function RequestForm({ defaultName }: { defaultName: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(createRequestAction, {});

  const v = state.values ?? {};
  const val = (k: string) => (typeof v[k] === "string" ? (v[k] as string) : undefined);

  if (state.ok) {
    return (
      <div className="rounded-2xl bg-green-50 p-4 text-center text-green-800">
        <p className="flex items-center justify-center gap-2 font-semibold"><CircleCheck className="h-5 w-5" /> ¡Pedido publicado!</p>
        <p className="text-sm">Los maestros te escribirán a tu WhatsApp. Ciérralo cuando ya tengas quién te ayude.</p>
      </div>
    );
  }

  return (
    <form key={state.attempt ?? 0} action={action} className="space-y-3 rounded-3xl bg-white p-5 shadow-sm">
      <h2 className="flex items-center gap-2 font-bold"><Megaphone className="h-5 w-5 text-orange-600" /> Publica lo que necesitas</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        <select name="category" required defaultValue={val("category") ?? ""} className="input">
          <option value="" disabled>¿Qué necesitas?</option>
          {CATEGORIES.map((c) => (
            <option key={c.slug} value={c.slug}>{c.name}</option>
          ))}
        </select>
        <select name="district" required defaultValue={val("district") ?? ""} className="input">
          <option value="" disabled>Tu distrito</option>
          {DISTRICTS.map((d) => <option key={d} value={d}>{d}</option>)}
        </select>
      </div>
      <textarea
        name="description"
        required
        rows={3}
        maxLength={500}
        defaultValue={val("description")}
        className="input"
        placeholder="ej. Se malogró la terma y no calienta. Necesito a alguien hoy en la tarde."
      />
      <div className="grid gap-3 sm:grid-cols-2">
        <input name="name" required maxLength={60} defaultValue={val("name") ?? defaultName} className="input" placeholder="Tu nombre" />
        <input name="phone" required inputMode="tel" defaultValue={val("phone")} className="input" placeholder="Tu WhatsApp 9XX XXX XXX" />
      </div>
      <p className="text-xs text-slate-500">Tu número será visible para que los maestros te contacten. El pedido se oculta solo a los 30 días.</p>
      {state.error && <p className="text-sm font-medium text-red-600">{state.error}</p>}
      <button className="btn-primary w-full" disabled={pending}>
        {pending ? "Publicando…" : "Publicar pedido"}
      </button>
    </form>
  );
}
