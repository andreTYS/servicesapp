import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { RequestForm } from "@/components/request-form";
import { getCurrentUser } from "@/lib/auth";
import { isValidCategory } from "@/lib/config";

export const metadata: Metadata = { title: "Pedir un servicio" };

export default async function PedirPage(props: PageProps<"/pedir">) {
  const sp = await props.searchParams;
  const cat = typeof sp.categoria === "string" && isValidCategory(sp.categoria) ? sp.categoria : undefined;
  const user = await getCurrentUser();
  if (!user) redirect(`/ingresar?next=${encodeURIComponent(cat ? `/pedir?categoria=${cat}` : "/pedir")}`);

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div>
        <h1 className="text-2xl font-extrabold">¿Qué necesitas?</h1>
        <p className="text-sm text-slate-600">
          Publica tu pedido con el precio que ofreces. Los maestros de tu zona te mandan ofertas y tú
          eliges con quién trabajar.
        </p>
      </div>
      <div className="rounded-3xl bg-white p-5 shadow-sm">
        <RequestForm defaultName={user.needsName ? "" : user.name} defaultPhone={user.phone} defaultCategory={cat} />
      </div>
    </div>
  );
}
