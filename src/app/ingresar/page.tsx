import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { isDemoMode } from "@/lib/supabase/server";
import { safeNext } from "@/lib/safe-next";
import { LoginButtons } from "./login-buttons";

export const metadata: Metadata = { title: "Ingresar" };

export default async function IngresarPage(props: PageProps<"/ingresar">) {
  const sp = await props.searchParams;
  const next = safeNext(typeof sp.next === "string" ? sp.next : null);

  if (isDemoMode || (await getCurrentUser())) redirect(next);

  return (
    <div className="mx-auto max-w-sm space-y-4 rounded-3xl bg-white p-6 shadow-sm">
      <h1 className="text-xl font-bold">Ingresar</h1>
      <p className="text-sm text-slate-600">
        Solo te pedimos ingresar para publicar y calificar. Así evitamos estrellas falsas y spam.
      </p>
      {sp.error && <p className="text-sm text-red-600">El enlace expiró o no es válido. Intenta de nuevo.</p>}
      <LoginButtons next={next} />
    </div>
  );
}
