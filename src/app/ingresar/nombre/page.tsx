import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { safeNext } from "@/lib/safe-next";
import { NameForm } from "./name-form";

export const metadata: Metadata = { title: "Tu nombre" };

export default async function NombrePage(props: PageProps<"/ingresar/nombre">) {
  const sp = await props.searchParams;
  const next = safeNext(typeof sp.next === "string" ? sp.next : null);
  const user = await getCurrentUser();
  if (!user) redirect(`/ingresar?next=${encodeURIComponent(next)}`);

  return (
    <div className="mx-auto max-w-sm space-y-4 rounded-3xl bg-white p-6 shadow-sm">
      <h1 className="text-xl font-bold">¡Listo! ¿Cómo te llamas?</h1>
      <p className="text-sm text-slate-600">Así te verán los maestros cuando les pidas un servicio.</p>
      <NameForm next={next} defaultName={user.needsName ? "" : user.name} />
    </div>
  );
}
