import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { safeNext } from "@/lib/safe-next";
import { ProfileForm } from "./profile-form";

export const metadata: Metadata = { title: "Completa tu perfil" };

export default async function PerfilPage(props: PageProps<"/ingresar/perfil">) {
  const sp = await props.searchParams;
  const next = safeNext(typeof sp.next === "string" ? sp.next : null);
  const user = await getCurrentUser();
  if (!user) redirect(`/ingresar?next=${encodeURIComponent(next)}`);
  if (!user.needsProfile) redirect(next);
  const returning = user.name !== "Vecino" && user.role;

  return (
    <div className="mx-auto max-w-sm space-y-4 rounded-3xl bg-white p-6 shadow-sm">
      <h1 className="text-xl font-bold">{returning ? "Actualizamos los términos" : "¡Listo! Completa tu perfil"}</h1>
      <p className="text-sm text-slate-600">
        {returning ? "Revísalos y acéptalos para seguir usando la app." : "Solo una vez. Así sabemos qué mostrarte primero."}
      </p>
      <ProfileForm next={next} defaultName={user.name === "Vecino" ? "" : user.name} defaultRole={user.role} />
    </div>
  );
}
