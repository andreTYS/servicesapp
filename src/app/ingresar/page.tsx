import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { isDemoMode } from "@/lib/mode";
import { safeNext } from "@/lib/safe-next";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Ingresar" };

export default async function IngresarPage(props: PageProps<"/ingresar">) {
  const sp = await props.searchParams;
  const next = safeNext(typeof sp.next === "string" ? sp.next : null);

  const user = await getCurrentUser();
  if (isDemoMode || user) redirect(user?.needsName ? `/ingresar/nombre?next=${encodeURIComponent(next)}` : next);

  return (
    <div className="mx-auto max-w-sm space-y-4 rounded-3xl bg-white p-6 shadow-sm">
      <h1 className="text-xl font-bold">Ingresar</h1>
      <p className="text-sm text-slate-600">
        Te enviamos un código por WhatsApp para confirmar que el número es tuyo. Así evitamos
        pedidos falsos y estrellas truchas.
      </p>
      <LoginForm next={next} />
    </div>
  );
}
