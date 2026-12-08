import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ProviderForm } from "@/components/provider-form";
import { getCurrentUser } from "@/lib/auth";
import { getProviderByUser } from "@/lib/data";

export const metadata: Metadata = { title: "Ofrecer mis servicios" };

export default async function OfrecerPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/ingresar?next=/ofrecer");
  const existing = await getProviderByUser(user.id);

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div>
        <h1 className="text-xl font-bold">{existing ? "Editar mi perfil" : "Ofrece tus servicios gratis"}</h1>
        <p className="text-sm text-slate-600">
          Aparece cuando los vecinos busquen tu oficio. Te contactan por WhatsApp y, mientras más
          estrellas tengas, más arriba sales.
        </p>
      </div>
      <ProviderForm initial={existing} />
    </div>
  );
}
