"use client";

import { createBrowserClient } from "@supabase/ssr";
import { useState } from "react";

const supabase = () =>
  createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    (process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)!,
  );

export function LoginButtons({ next }: { next: string }) {
  const [email, setEmail] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const redirectTo = () => `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`;

  async function google() {
    setBusy(true);
    const { error } = await supabase().auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: redirectTo() },
    });
    if (error) {
      setMsg("No se pudo ingresar con Google. Intenta con tu correo.");
      setBusy(false);
    }
  }

  async function magicLink(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const { error } = await supabase().auth.signInWithOtp({
      email,
      options: { emailRedirectTo: redirectTo() },
    });
    setBusy(false);
    setMsg(error ? "No se pudo enviar el correo. Revisa la dirección." : "📩 Te enviamos un enlace. Ábrelo desde tu correo para ingresar.");
  }

  return (
    <div className="space-y-4">
      <button onClick={google} disabled={busy} className="btn-secondary w-full gap-2">
        <span className="text-lg font-bold text-blue-600">G</span> Continuar con Google
      </button>
      <div className="flex items-center gap-3 text-xs text-slate-400">
        <div className="h-px flex-1 bg-slate-200" /> o con tu correo <div className="h-px flex-1 bg-slate-200" />
      </div>
      <form onSubmit={magicLink} className="space-y-2">
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="tucorreo@gmail.com"
          className="input"
        />
        <button className="btn-primary w-full" disabled={busy}>Enviarme enlace para ingresar</button>
      </form>
      {msg && <p className="text-center text-sm text-slate-700">{msg}</p>}
    </div>
  );
}
