import { Check, MapPin } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { closeRequestAction } from "@/app/actions";
import { Filters } from "@/components/filters";
import { RequestForm } from "@/components/request-form";
import { WhatsAppButton } from "@/components/whatsapp-button";
import { getCurrentUser } from "@/lib/auth";
import { categoryBySlug } from "@/lib/config";
import { listRequests } from "@/lib/data";
import { whatsappToRequester } from "@/lib/phone";

export const metadata: Metadata = { title: "Pedidos de vecinos" };

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || undefined;

function timeAgo(iso: string) {
  const mins = Math.floor((Date.now() - new Date(iso).getTime()) / 60_000);
  if (mins < 60) return `hace ${Math.max(mins, 1)} min`;
  const h = Math.floor(mins / 60);
  if (h < 24) return `hace ${h} h`;
  const d = Math.floor(h / 24);
  return `hace ${d} día${d > 1 ? "s" : ""}`;
}

export default async function NecesitoPage(props: PageProps<"/necesito">) {
  const sp = await props.searchParams;
  const category = one(sp.categoria);
  const district = one(sp.distrito);
  const [requests, user] = await Promise.all([listRequests({ category, district }), getCurrentUser()]);

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div>
        <h1 className="text-xl font-bold">Pedidos de vecinos</h1>
        <p className="text-sm text-slate-600">
          ¿Necesitas a alguien? Publícalo y los maestros te escriben. ¿Eres maestro? Mira los
          pedidos de tu zona y ofrece tu ayuda.
        </p>
      </div>

      {user ? (
        <RequestForm defaultName={user.name} />
      ) : (
        <p className="rounded-2xl bg-white p-4 text-center text-sm shadow-sm">
          <Link href="/ingresar?next=/necesito" className="font-semibold text-orange-700 underline">
            Ingresa
          </Link>{" "}
          para publicar lo que necesitas (es gratis).
        </p>
      )}

      <Filters action="/necesito" category={category} district={district} showSearch={false} />

      <ul className="space-y-3">
        {requests.length === 0 && (
          <li className="rounded-2xl bg-white p-6 text-center text-slate-500">No hay pedidos abiertos con esos filtros.</li>
        )}
        {requests.map((r) => {
          const cat = categoryBySlug(r.category);
          const mine = user?.id === r.user_id;
          return (
            <li key={r.id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-orange-50 px-2.5 py-1 font-semibold text-orange-800">
                  {cat && <cat.Icon className="h-3.5 w-3.5" aria-hidden />} {cat?.name ?? r.category}
                </span>
                <span className="text-slate-400">{timeAgo(r.created_at)}</span>
              </div>
              <p className="mt-2 text-slate-800">{r.description}</p>
              <p className="mt-1 flex items-center gap-1 text-xs text-slate-500"><MapPin className="h-3.5 w-3.5" aria-hidden /> {r.district} · {r.name}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {mine ? (
                  <form action={closeRequestAction}>
                    <input type="hidden" name="id" value={r.id} />
                    <button className="btn-secondary gap-1.5 px-3 py-2 text-sm"><Check className="h-4 w-4" aria-hidden /> Ya conseguí, cerrar pedido</button>
                  </form>
                ) : (
                  <WhatsAppButton small href={whatsappToRequester(r.phone, r.name, r.description)} label="Ofrecer mi ayuda" />
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
