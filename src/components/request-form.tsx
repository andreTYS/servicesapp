"use client";

import { Lock } from "lucide-react";
import { useActionState, useState } from "react";
import { createRequestAction, type FormState } from "@/app/actions";
import { CATEGORIES, DISTRICTS } from "@/lib/config";

const QUICK_PRICES = [20, 40, 60, 100, 150];

export function RequestForm({
  defaultName,
  defaultPhone,
  defaultCategory,
}: {
  defaultName: string;
  defaultPhone?: string | null;
  defaultCategory?: string;
}) {
  const [state, action, pending] = useActionState<FormState, FormData>(createRequestAction, {});
  const v = state.values ?? {};
  const val = (k: string) => (typeof v[k] === "string" ? (v[k] as string) : undefined);

  return (
    <form key={state.attempt ?? 0} action={action} className="space-y-5">
      <fieldset>
        <legend className="label">1. ¿Qué servicio necesitas?</legend>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
          {CATEGORIES.map((c) => (
            <label
              key={c.slug}
              className="flex cursor-pointer flex-col items-center gap-1.5 rounded-2xl border border-slate-200 bg-white p-2.5 text-center text-xs font-medium text-slate-700 select-none has-[:checked]:border-orange-500 has-[:checked]:bg-orange-50 has-[:checked]:text-orange-800"
            >
              <input
                type="radio"
                name="category"
                value={c.slug}
                required
                defaultChecked={(val("category") ?? defaultCategory) === c.slug}
                className="sr-only"
              />
              <c.Icon className="h-6 w-6 text-orange-600" strokeWidth={1.75} aria-hidden />
              {c.name}
            </label>
          ))}
        </div>
      </fieldset>

      <div>
        <label htmlFor="description" className="label">2. Cuéntanos qué pasa</label>
        <textarea
          id="description"
          name="description"
          required
          rows={3}
          maxLength={500}
          defaultValue={val("description")}
          className="input"
          placeholder="ej. Se malogró la terma y no calienta. Necesito a alguien hoy en la tarde."
        />
      </div>

      <BudgetField initial={val("budget")} />

      <div>
        <label htmlFor="district" className="label">4. ¿Dónde?</label>
        <select id="district" name="district" required defaultValue={val("district") ?? ""} className="input">
          <option value="" disabled>Tu distrito</option>
          {DISTRICTS.map((d) => <option key={d} value={d}>{d}</option>)}
        </select>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor="name" className="label">Tu nombre</label>
          <input id="name" name="name" required maxLength={60} defaultValue={val("name") ?? defaultName} className="input" autoComplete="given-name" />
        </div>
        <div>
          <label htmlFor="phone" className="label">Tu WhatsApp</label>
          <input id="phone" name="phone" required inputMode="tel" autoComplete="tel" defaultValue={val("phone") ?? defaultPhone ?? undefined} className="input" placeholder="9XX XXX XXX" />
        </div>
      </div>
      <p className="flex items-start gap-1.5 text-xs text-slate-500">
        <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
        Tu número solo lo verá el maestro que elijas. Los demás solo ven tu nombre y tu distrito.
      </p>

      {state.error && <p className="rounded-xl bg-red-50 p-3 text-sm font-medium text-red-700">{state.error}</p>}
      <button className="btn-primary w-full py-4 text-lg" disabled={pending}>
        {pending ? "Publicando…" : "Pedir ofertas a maestros"}
      </button>
    </form>
  );
}

function BudgetField({ initial }: { initial?: string }) {
  const [budget, setBudget] = useState(initial ?? "");
  return (
    <div>
      <label htmlFor="budget" className="label">3. Ofrece tu precio</label>
      <div className="flex items-center rounded-2xl border-2 border-orange-200 bg-white px-4 focus-within:border-orange-500">
        <span className="text-2xl font-extrabold text-slate-400">S/</span>
        <input
          id="budget"
          name="budget"
          required
          inputMode="numeric"
          pattern="[0-9]*"
          value={budget}
          onChange={(e) => setBudget(e.target.value.replace(/\D/g, "").slice(0, 5))}
          className="w-full bg-transparent px-2 py-3 text-3xl font-extrabold text-slate-900 outline-none placeholder:text-slate-300"
          placeholder="0"
        />
      </div>
      <div className="mt-2 flex flex-wrap gap-2">
        {QUICK_PRICES.map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => setBudget(String(p))}
            className={`rounded-full border px-3 py-1.5 text-sm font-semibold ${
              budget === String(p) ? "border-orange-500 bg-orange-50 text-orange-800" : "border-slate-300 bg-white text-slate-700"
            }`}
          >
            S/ {p}
          </button>
        ))}
      </div>
      <p className="mt-1 text-xs text-slate-500">Los maestros pueden aceptar tu precio o proponerte otro. Tú eliges.</p>
    </div>
  );
}
