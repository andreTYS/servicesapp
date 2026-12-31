import { Megaphone, UserPlus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { AutoRefresh } from "@/components/auto-refresh";
import { Filters } from "@/components/filters";
import { RequestCard } from "@/components/request-card";
import { getCurrentUser } from "@/lib/auth";
import { getProviderByUser, listMyOffers, listRequests } from "@/lib/data";
import { soles } from "@/lib/format";

export const metadata: Metadata = { title: "Trabajos disponibles" };

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || undefined;

export default async function TrabajosPage(props: PageProps<"/necesito">) {
  const sp = await props.searchParams;
  const category = one(sp.categoria);
  const district = one(sp.distrito);
  const [requests, user] = await Promise.all([listRequests({ category, district }), getCurrentUser()]);
  const [provider, myOffers] = user
    ? await Promise.all([getProviderByUser(user.id), listMyOffers(user.id)])
    : [null, []];
  const offerFor = new Map(myOffers.map((o) => [o.request_id, o]));

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <AutoRefresh seconds={30} />
      <div>
        <h1 className="text-2xl font-extrabold">Trabajos disponibles</h1>
        <p className="text-sm text-slate-600">
          Vecinos que necesitan un maestro ahora. Acepta su precio o propón el tuyo.
        </p>
      </div>

      {user && !provider && (
        <Link href="/ofrecer?next=/necesito" className="flex items-center gap-3 rounded-2xl bg-orange-600 p-4 text-white shadow-sm">
          <UserPlus className="h-6 w-6 shrink-0" aria-hidden />
          <span className="text-sm"><b>¿Eres maestro?</b> Regístrate gratis para poder ofertar.</span>
        </Link>
      )}

      <Filters action="/necesito" category={category} district={district} showSearch={false} />

      {requests.length === 0 ? (
        <div className="rounded-2xl bg-white p-6 text-center text-slate-500">
          No hay pedidos abiertos con esos filtros.
        </div>
      ) : (
        <ul className="space-y-3">
          {requests.map((r) => {
            const mine = user?.id === r.user_id;
            const offer = offerFor.get(r.id);
            return (
              <li key={r.id}>
                <RequestCard
                  r={r}
                  extra={
                    mine ? (
                      <span className="rounded-full bg-slate-100 px-2.5 py-1 font-semibold text-slate-600">Tu pedido</span>
                    ) : offer ? (
                      <span className="rounded-full bg-blue-50 px-2.5 py-1 font-semibold text-blue-700">Ofertaste {soles(offer.price)}</span>
                    ) : null
                  }
                />
              </li>
            );
          })}
        </ul>
      )}

      <Link href="/pedir" className="flex items-center justify-center gap-2 py-2 text-sm font-semibold text-orange-700">
        <Megaphone className="h-4 w-4" aria-hidden /> ¿Necesitas un maestro? Publica tu pedido
      </Link>
    </div>
  );
}
