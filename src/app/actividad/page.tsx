import { Award, BriefcaseBusiness, ClipboardList, FileText, Hammer, Megaphone, Search } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { switchRoleAction } from "@/app/ingresar/actions";
import { AutoRefresh } from "@/components/auto-refresh";
import { BadgeGoals } from "@/components/badges";
import { RequestCard, StatusBadge } from "@/components/request-card";
import { getCurrentUser } from "@/lib/auth";
import { badgeGoals } from "@/lib/badges";
import { getProviderByUser, listMyOffers, listMyRequests } from "@/lib/data";
import { soles } from "@/lib/format";

export const metadata: Metadata = { title: "Mi actividad" };

export default async function ActividadPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/ingresar?next=/actividad");
  const [requests, offers, provider] = await Promise.all([
    listMyRequests(user.id),
    listMyOffers(user.id),
    getProviderByUser(user.id),
  ]);

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <AutoRefresh seconds={20} />
      <div>
        <h1 className="text-2xl font-extrabold">Mi actividad</h1>
        <p className="text-sm text-slate-600">Hola, {user.name}.</p>
      </div>

      <form action={switchRoleAction} className="flex items-center gap-3 rounded-2xl bg-white p-4 shadow-sm">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-orange-100 text-orange-700">
          {user.role === "maestro" ? <Hammer className="h-5 w-5" aria-hidden /> : <Search className="h-5 w-5" aria-hidden />}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-xs text-slate-500">Usas la app como</p>
          <p className="font-bold">{user.role === "maestro" ? "Maestro" : "Vecino que pide servicios"}</p>
        </div>
        <input type="hidden" name="role" value={user.role === "maestro" ? "cliente" : "maestro"} />
        <button className="btn-secondary shrink-0 px-3 py-2 text-sm">
          {user.role === "maestro" ? "Cambiar a pedir" : "Soy maestro"}
        </button>
      </form>

      {provider && (
        <section id="insignias" className="scroll-mt-20 space-y-3 rounded-2xl bg-white p-4 shadow-sm">
          <div>
            <h2 className="flex items-center gap-2 font-bold"><Award className="h-5 w-5 text-orange-600" aria-hidden /> Mis insignias</h2>
            <p className="text-xs text-slate-500">Se ganan trabajando por la app y los vecinos las ven en tu perfil.</p>
          </div>
          <BadgeGoals goals={badgeGoals(provider)} />
          <Link href={`/maestro/${provider.id}`} className="block text-center text-sm font-medium text-orange-700 underline">
            Ver mi perfil como lo ven los vecinos
          </Link>
        </section>
      )}

      <section className="space-y-3">
        <h2 className="flex items-center gap-2 font-bold"><ClipboardList className="h-5 w-5 text-orange-600" aria-hidden /> Mis pedidos</h2>
        {requests.length === 0 ? (
          <Link href="/pedir" className="flex items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-slate-300 p-6 font-semibold text-slate-600">
            <Megaphone className="h-5 w-5" aria-hidden /> Publica tu primer pedido
          </Link>
        ) : (
          <ul className="space-y-3">
            {requests.map((r) => (
              <li key={r.id}>
                <RequestCard
                  r={r}
                  extra={
                    <>
                      <StatusBadge status={r.status} />
                      {r.status === "abierto" && (
                        <span className={`rounded-full px-2.5 py-1 font-semibold ${r.offer_count ? "bg-orange-600 text-white" : "bg-slate-100 text-slate-500"}`}>
                          {r.offer_count} oferta{r.offer_count === 1 ? "" : "s"}
                        </span>
                      )}
                    </>
                  }
                />
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="flex items-center gap-2 font-bold"><BriefcaseBusiness className="h-5 w-5 text-orange-600" aria-hidden /> Mis ofertas como maestro</h2>
        {!provider ? (
          <Link href="/ofrecer" className="block rounded-2xl bg-white p-4 text-center text-sm shadow-sm">
            ¿Eres maestro? <span className="font-semibold text-orange-700 underline">Regístrate gratis</span> y oferta en pedidos de tu zona.
          </Link>
        ) : offers.length === 0 ? (
          <Link href="/necesito" className="block rounded-2xl bg-white p-4 text-center text-sm shadow-sm">
            Aún no ofertas. <span className="font-semibold text-orange-700 underline">Ver trabajos disponibles</span>
          </Link>
        ) : (
          <ul className="space-y-3">
            {offers.map((o) =>
              o.request ? (
                <li key={o.id}>
                  <RequestCard
                    r={o.request}
                    extra={
                      o.request.accepted_offer_id === o.id ? (
                        <span className="rounded-full bg-green-600 px-2.5 py-1 font-semibold text-white">¡Te eligieron! {soles(o.price)}</span>
                      ) : o.request.status === "abierto" ? (
                        <span className="rounded-full bg-blue-50 px-2.5 py-1 font-semibold text-blue-700">Ofertaste {soles(o.price)} · esperando</span>
                      ) : (
                        <span className="rounded-full bg-slate-100 px-2.5 py-1 font-semibold text-slate-500">Eligió a otro maestro</span>
                      )
                    }
                  />
                </li>
              ) : null,
            )}
          </ul>
        )}
        {provider && (
          <Link href={`/maestro/${provider.id}`} className="block text-center text-sm font-semibold text-orange-700 underline">Ver mi perfil de maestro</Link>
        )}
      </section>
      <p className="text-center text-xs text-slate-500">
        <Link href="/terminos" className="inline-flex items-center gap-1 underline"><FileText className="h-3.5 w-3.5" aria-hidden /> Términos y condiciones</Link>
      </p>
    </div>
  );
}
