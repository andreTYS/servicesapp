import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ProviderForm } from "@/components/provider-form";
import { getCurrentUser } from "@/lib/auth";
import { getProviderByUser } from "@/lib/data";
import { safeNext } from "@/lib/safe-next";

export const metadata: Metadata = { title: "Ofrecer mis servicios" };

export default async function OfrecerPage(props: PageProps<"/ofrecer">) {
  const sp = await props.searchParams;
  const next = safeNext(typeof sp.next === "string" ? sp.next : null);
  const user = await getCurrentUser();
  if (!user) redirect(`/ingresar?next=${encodeURIComponent(next !== "/" ? `/ofrecer?next=${next}` : "/ofrecer")}`);
  const existing = await getProviderByUser(user.id);

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div>
        <h1 className="text-xl font-bold">{existing ? "Editar mi perfil" : "Ofrece tus servicios gratis"}</h1>
        <p className="text-sm text-slate-600">
          Aparece cuando los vecinos busquen tu oficio y oferta en sus pedidos. Mientras más
          estrellas tengas, más arriba sales.
        </p>
      </div>
      <ProviderForm initial={existing} next={next !== "/" ? next : undefined} defaultPhone={user.phone} defaultName={user.name === "Vecino" ? undefined : user.name} />
    </div>
  );
}
