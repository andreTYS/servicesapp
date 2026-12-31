"use client";

import { CircleCheck, HandCoins } from "lucide-react";
import { useActionState, useState } from "react";
import { offerAction, type FormState } from "@/app/actions";
import { counterSuggestions, soles } from "@/lib/format";

export function OfferForm({
  requestId,
  budget,
  current,
}: {
  requestId: string;
  budget: number;
  /** Precio de la oferta que ya envió este maestro, si hay. */
  current?: number;
}) {
  const [state, action, pending] = useActionState<FormState, FormData>(offerAction, {});
  const [price, setPrice] = useState(String(current && current !== budget ? current : ""));
  const suggestions = counterSuggestions(budget);

  return (
    <div className="space-y-4">
      {state.ok && (
        <p className="flex items-center gap-2 rounded-xl bg-green-50 p-3 text-sm font-medium text-green-800">
          <CircleCheck className="h-5 w-5 shrink-0" aria-hidden />
          ¡Oferta enviada! Si el vecino te elige, aquí verás su WhatsApp.
        </p>
      )}

      <form action={action}>
        <input type="hidden" name="request_id" value={requestId} />
        <input type="hidden" name="price" value={budget} />
        <button className="btn-primary w-full gap-2 py-4 text-lg" disabled={pending}>
          <CircleCheck className="h-5 w-5" aria-hidden /> Aceptar por {soles(budget)}
        </button>
      </form>

      <form key={state.attempt ?? 0} action={action} className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50 p-4">
        <input type="hidden" name="request_id" value={requestId} />
        <p className="flex items-center gap-2 font-semibold"><HandCoins className="h-5 w-5 text-orange-600" aria-hidden /> O propón tu precio</p>
        <div className="flex flex-wrap gap-2">
          {suggestions.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setPrice(String(s))}
              className={`rounded-full border px-3 py-1.5 text-sm font-semibold ${
                price === String(s) ? "border-orange-500 bg-orange-50 text-orange-800" : "border-slate-300 bg-white text-slate-700"
              }`}
            >
              {soles(s)}
            </button>
          ))}
        </div>
        <div className="flex items-center rounded-xl border border-slate-300 bg-white px-3 focus-within:border-orange-500">
          <span className="font-bold text-slate-400">S/</span>
          <input
            name="price"
            required
            inputMode="numeric"
            pattern="[0-9]*"
            aria-label="Tu precio en soles"
            value={price}
            onChange={(e) => setPrice(e.target.value.replace(/\D/g, "").slice(0, 5))}
            className="w-full bg-transparent px-2 py-3 text-xl font-bold outline-none placeholder:text-slate-300"
            placeholder="Otro monto"
          />
        </div>
        <input
          name="message"
          maxLength={200}
          defaultValue={typeof state.values?.message === "string" ? state.values.message : undefined}
          className="input"
          placeholder="Mensaje (opcional): ej. Puedo ir hoy a las 5 pm"
        />
        {state.error && <p className="text-sm font-medium text-red-600">{state.error}</p>}
        <button className="btn-secondary w-full" disabled={pending || !price}>
          {pending ? "Enviando…" : price ? `Enviar oferta de ${soles(Number(price))}` : "Enviar oferta"}
        </button>
      </form>
    </div>
  );
}
