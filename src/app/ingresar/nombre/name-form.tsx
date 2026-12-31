"use client";

import { useActionState } from "react";
import { SubmitButton } from "@/components/submit-button";
import { saveNameAction } from "../actions";

export function NameForm({ next, defaultName }: { next: string; defaultName: string }) {
  const [state, action] = useActionState(saveNameAction, {});
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="next" value={next} />
      <input
        name="name"
        required
        minLength={2}
        maxLength={60}
        defaultValue={defaultName}
        placeholder="Ej.: Rosa Quispe"
        autoComplete="name"
        className="input"
        aria-label="Tu nombre"
        autoFocus
      />
      {state.error && <p className="text-sm text-red-600" role="alert">{state.error}</p>}
      <SubmitButton className="btn-primary w-full">Continuar</SubmitButton>
    </form>
  );
}
