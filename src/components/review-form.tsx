"use client";

import { Star } from "lucide-react";
import { useActionState, useState } from "react";
import { reviewAction, type FormState } from "@/app/actions";

export function ReviewForm({ providerId, defaultName }: { providerId: string; defaultName: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(reviewAction, {});
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);

  if (state.ok) {
    return (
      <p className="rounded-2xl bg-green-50 p-4 text-center font-medium text-green-800">
        ¡Gracias por calificar! Tu opinión ayuda a otros vecinos.
      </p>
    );
  }

  const labels = ["", "Malo", "Regular", "Bueno", "Muy bueno", "Excelente"];
  const shown = hover || rating;

  return (
    <form key={state.attempt ?? 0} action={action} className="space-y-3 rounded-2xl bg-white p-4 shadow-sm">
      <h3 className="font-bold">Califica a este maestro</h3>
      <input type="hidden" name="provider_id" value={providerId} />
      <input type="hidden" name="rating" value={rating || ""} />

      <div className="flex items-center gap-3">
        <div className="flex" onMouseLeave={() => setHover(0)} role="radiogroup" aria-label="Estrellas">
          {[1, 2, 3, 4, 5].map((i) => (
            <button
              key={i}
              type="button"
              role="radio"
              aria-checked={rating === i}
              aria-label={`${i} estrella${i > 1 ? "s" : ""}`}
              onClick={() => setRating(i)}
              onMouseEnter={() => setHover(i)}
              className="p-0.5 transition active:scale-90"
            >
              <Star
                aria-hidden
                className={`h-9 w-9 transition-colors ${i <= shown ? "fill-amber-400 text-amber-400" : "fill-slate-100 text-slate-300"}`}
                strokeWidth={1.5}
              />
            </button>
          ))}
        </div>
        <span className="text-sm font-medium text-slate-600">{labels[shown]}</span>
      </div>

      <div>
        <label className="label" htmlFor="author_name">Tu nombre</label>
        <input id="author_name" name="author_name" defaultValue={(state.values?.author_name as string) ?? defaultName} maxLength={60} className="input" />
      </div>
      <div>
        <label className="label" htmlFor="comment">Comentario (opcional)</label>
        <textarea
          id="comment"
          name="comment"
          rows={3}
          maxLength={500}
          defaultValue={state.values?.comment as string | undefined}
          placeholder="¿Cómo fue el trabajo? ¿Llegó a la hora? ¿Precio justo?"
          className="input"
        />
      </div>

      {state.error && <p className="text-sm font-medium text-red-600">{state.error}</p>}
      <button className="btn-primary w-full" disabled={pending || rating === 0}>
        {pending ? "Enviando…" : "Enviar calificación"}
      </button>
    </form>
  );
}
