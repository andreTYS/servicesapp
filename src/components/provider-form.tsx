"use client";

import { useActionState } from "react";
import { saveProviderAction, type FormState } from "@/app/actions";
import { CATEGORIES, DISTRICTS } from "@/lib/config";
import type { Provider } from "@/lib/types";
import { LocationPicker } from "./location-picker";

export function ProviderForm({
  initial,
  next,
  defaultPhone,
  defaultName,
}: {
  initial: Provider | null;
  next?: string;
  defaultPhone?: string | null;
  defaultName?: string;
}) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveProviderAction, {});

  const v = state.values;
  const val = (k: keyof Provider) => (v ? (v[k] as string | undefined) : (initial?.[k] as string | null | undefined) ?? undefined);
  const list = (k: "categories" | "districts") => (v ? ((v[k] as string[] | undefined) ?? []) : (initial?.[k] ?? []));

  return (
    <form key={state.attempt ?? 0} action={action} className="space-y-5 rounded-3xl bg-white p-5 shadow-sm">
      {next && <input type="hidden" name="next" value={next} />}
      <div>
        <label className="label" htmlFor="name">Tu nombre o el de tu negocio</label>
        <input id="name" name="name" required maxLength={80} defaultValue={val("name") ?? defaultName} className="input" placeholder="ej. Juan Pérez - Gasfitería" />
      </div>

      <div>
        <label className="label" htmlFor="phone">Celular con WhatsApp</label>
        <input id="phone" name="phone" required inputMode="tel" defaultValue={val("phone") ?? defaultPhone ?? undefined} className="input" placeholder="9XX XXX XXX" />
        <p className="mt-1 text-xs text-slate-500">Los clientes te escribirán directo a este número.</p>
      </div>

      <fieldset>
        <legend className="label">¿Qué haces? (hasta 3)</legend>
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((c) => (
            <label key={c.slug} className="chip">
              <input
                type="checkbox"
                name="categories"
                value={c.slug}
                defaultChecked={list("categories").includes(c.slug)}
                className="sr-only"
              />
              <c.Icon className="h-4 w-4" aria-hidden /> {c.name}
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className="label">¿Dónde trabajas?</legend>
        <div className="flex flex-wrap gap-2">
          {DISTRICTS.map((d) => (
            <label key={d} className="chip">
              <input
                type="checkbox"
                name="districts"
                value={d}
                defaultChecked={list("districts").includes(d)}
                className="sr-only"
              />
              {d}
            </label>
          ))}
        </div>
      </fieldset>

      <LocationPicker initialLat={v ? v.lat : initial?.lat} initialLng={v ? v.lng : initial?.lng} />

      <div>
        <label className="label" htmlFor="description">Describe tus servicios</label>
        <textarea
          id="description"
          name="description"
          required
          rows={4}
          maxLength={600}
          defaultValue={val("description")}
          className="input"
          placeholder="ej. Instalación de termas, fugas de agua, desatoros. Atiendo fines de semana y emergencias."
        />
      </div>

      <div>
        <label className="label" htmlFor="price_note">Precio referencial (opcional)</label>
        <input id="price_note" name="price_note" maxLength={80} defaultValue={val("price_note") ?? ""} className="input" placeholder="ej. Visita S/ 20, o 'Presupuesto gratis'" />
      </div>

      {state.error && <p className="text-sm font-medium text-red-600">{state.error}</p>}
      <button className="btn-primary w-full" disabled={pending}>
        {pending ? "Guardando…" : initial ? "Guardar cambios" : "Publicar mi perfil gratis"}
      </button>
    </form>
  );
}
