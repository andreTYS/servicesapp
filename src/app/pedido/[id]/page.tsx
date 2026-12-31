import { BadgeCheck, CircleX, MapPin, Phone, RotateCcw, Star, UserPlus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  acceptOfferAction,
  closeRequestAction,
  reopenRequestAction,
  withdrawOfferAction,
} from "@/app/actions";
import { AutoRefresh } from "@/components/auto-refresh";
import { OfferForm } from "@/components/offer-form";
import { Avatar } from "@/components/provider-card";
import { StatusBadge } from "@/components/request-card";
import { RatingSummary } from "@/components/stars";
import { SubmitButton } from "@/components/submit-button";
import { WhatsAppButton } from "@/components/whatsapp-button";
import { getCurrentUser } from "@/lib/auth";
import { categoryBySlug } from "@/lib/config";
import { getProviderByUser, getRequest, getRequestContact, listOffers } from "@/lib/data";
import { soles, timeAgo } from "@/lib/format";
import { formatPhone, whatsappToChosenProvider, whatsappToRequester } from "@/lib/phone";
import type { OfferWithProvider, ServiceRequest } from "@/lib/types";

export const metadata: Metadata = { title: "Pedido" };

export default async function PedidoPage(props: PageProps<"/pedido/[id]">) {
  const { id } = await props.params;
  const [req, user] = await Promise.all([getRequest(id), getCurrentUser()]);
  if (!req) notFound();

  const isOwner = !!user && user.id === req.user_id;
  // La RLS de la base de datos ya devuelve solo lo que el usuario puede ver.
  const allOffers = user ? await listOffers(req.id) : [];
  const offers = isOwner ? allOffers : allOffers.filter((o) => o.user_id === user?.id);
  const accepted = offers.find((o) => o.id === req.accepted_offer_id) ?? null;

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <RequestHeader req={req} />

      {isOwner ? (
        <OwnerView req={req} offers={offers} accepted={accepted} />
      ) : (
        <MaestroView req={req} userId={user?.id ?? null} myOffer={offers[0] ?? null} accepted={accepted} />
      )}
    </div>
  );
}

function RequestHeader({ req }: { req: ServiceRequest }) {
  const cat = categoryBySlug(req.category);
  return (
    <section className="rounded-3xl bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-2 font-bold">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-50 text-orange-600">
            {cat && <cat.Icon className="h-5 w-5" aria-hidden />}
          </span>
          {cat?.name ?? req.category}
        </span>
        <StatusBadge status={req.status} />
      </div>
      <p className="mt-3 text-lg text-slate-800">{req.description}</p>
      <p className="mt-2 flex items-center gap-1 text-sm text-slate-500">
        <MapPin className="h-4 w-4" aria-hidden /> {req.district} · {req.name} · {timeAgo(req.created_at)}
      </p>
      <div className="mt-4 flex items-baseline justify-between rounded-2xl bg-slate-50 px-4 py-3">
        <span className="text-sm text-slate-600">Ofrece pagar</span>
        <span className="text-3xl font-extrabold">{soles(req.budget)}</span>
      </div>
    </section>
  );
}

// ---------- Vista del vecino que pidió ----------

function OwnerView({
  req,
  offers,
  accepted,
}: {
  req: ServiceRequest;
  offers: OfferWithProvider[];
  accepted: OfferWithProvider | null;
}) {
  if (req.status === "asignado" && accepted?.provider) {
    const p = accepted.provider;
    return (
      <section className="space-y-4 rounded-3xl border-2 border-green-200 bg-white p-5 shadow-sm">
        <p className="flex items-center gap-2 font-bold text-green-700">
          <BadgeCheck className="h-5 w-5" aria-hidden /> Elegiste a tu maestro
        </p>
        <OfferRow o={accepted} budget={req.budget} />
        <div className="grid gap-2 sm:grid-cols-2">
          <WhatsAppButton href={whatsappToChosenProvider(p.phone, p.name, req.description, accepted.price)} />
          <a href={`tel:+51${p.phone}`} className="btn-secondary gap-2">
            <Phone className="h-5 w-5" aria-hidden /> Llamar {formatPhone(p.phone)}
          </a>
        </div>
        <div className="grid gap-2 border-t border-slate-100 pt-4 sm:grid-cols-2">
          <form action={closeRequestAction}>
            <input type="hidden" name="request_id" value={req.id} />
            <SubmitButton className="btn-primary w-full gap-2" pendingText="Guardando…">
              <BadgeCheck className="h-5 w-5" aria-hidden /> Trabajo terminado
            </SubmitButton>
          </form>
          <form action={reopenRequestAction}>
            <input type="hidden" name="request_id" value={req.id} />
            <SubmitButton className="btn-secondary w-full gap-2 text-sm" pendingText="Guardando…">
              <RotateCcw className="h-4 w-4" aria-hidden /> No pudo venir: elegir otro
            </SubmitButton>
          </form>
        </div>
      </section>
    );
  }

  if (req.status === "cerrado") {
    return (
      <section className="space-y-3 rounded-3xl bg-white p-5 text-center shadow-sm">
        <p className="font-semibold text-slate-700">Este pedido está cerrado.</p>
        {accepted?.provider && (
          <Link href={`/maestro/${accepted.provider.id}#calificar`} className="btn-primary w-full gap-2">
            <Star className="h-5 w-5" aria-hidden /> Califica a {accepted.provider.name}
          </Link>
        )}
        <Link href="/pedir" className="block text-sm font-semibold text-orange-700 underline">Hacer otro pedido</Link>
      </section>
    );
  }

  return (
    <section className="space-y-3">
      <AutoRefresh seconds={10} />
      <h2 className="flex items-center justify-between px-1 font-bold">
        Ofertas de maestros <span className="text-sm font-medium text-slate-500">{offers.length}</span>
      </h2>
      {offers.length === 0 ? (
        <div className="rounded-3xl bg-white p-8 text-center shadow-sm">
          <span className="relative mx-auto flex h-14 w-14">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-orange-300 opacity-60" />
            <span className="relative inline-flex h-14 w-14 rounded-full bg-orange-500" />
          </span>
          <p className="mt-4 font-semibold">Buscando maestros…</p>
          <p className="text-sm text-slate-500">Las ofertas aparecen aquí solas. Puedes salir y volver cuando quieras.</p>
        </div>
      ) : (
        <ul className="space-y-3">
          {offers.map((o) => (
            <li key={o.id} className="rounded-3xl bg-white p-4 shadow-sm">
              <OfferRow o={o} budget={req.budget} />
              <form action={acceptOfferAction} className="mt-3">
                <input type="hidden" name="request_id" value={req.id} />
                <input type="hidden" name="offer_id" value={o.id} />
                <SubmitButton className="btn-primary w-full" pendingText="Eligiendo…">
                  Elegir por {soles(o.price)}
                </SubmitButton>
              </form>
            </li>
          ))}
        </ul>
      )}
      <form action={closeRequestAction} className="pt-2 text-center">
        <input type="hidden" name="request_id" value={req.id} />
        <SubmitButton className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 underline" pendingText="Cancelando…">
          <CircleX className="h-4 w-4" aria-hidden /> Cancelar pedido
        </SubmitButton>
      </form>
    </section>
  );
}

function OfferRow({ o, budget }: { o: OfferWithProvider; budget: number }) {
  const p = o.provider;
  const diff = o.price - budget;
  return (
    <div className="flex gap-3">
      <Avatar name={p?.name ?? "?"} />
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            {p ? (
              <Link href={`/maestro/${p.id}`} className="block truncate font-semibold hover:underline">{p.name}</Link>
            ) : (
              <span className="font-semibold">Maestro</span>
            )}
            {p && (p.rating_count > 0 ? <RatingSummary avg={p.rating_avg} count={p.rating_count} /> : <span className="text-xs font-semibold text-blue-600">Nuevo</span>)}
          </div>
          <div className="text-right">
            <p className="text-2xl font-extrabold">{soles(o.price)}</p>
            <p className={`text-xs font-semibold ${diff <= 0 ? "text-green-600" : "text-amber-600"}`}>
              {diff === 0 ? "Acepta tu precio" : diff < 0 ? `${soles(-diff)} menos` : `+${soles(diff)}`}
            </p>
          </div>
        </div>
        {o.message && <p className="mt-1 text-sm text-slate-700">“{o.message}”</p>}
        <p className="mt-1 text-xs text-slate-400">{timeAgo(o.created_at)}</p>
      </div>
    </div>
  );
}

// ---------- Vista del maestro (o visitante) ----------

async function MaestroView({
  req,
  userId,
  myOffer,
  accepted,
}: {
  req: ServiceRequest;
  userId: string | null;
  myOffer: OfferWithProvider | null;
  accepted: OfferWithProvider | null;
}) {
  if (!userId) {
    return (
      <p className="rounded-3xl bg-white p-5 text-center text-sm shadow-sm">
        <Link href={`/ingresar?next=/pedido/${req.id}`} className="font-semibold text-orange-700 underline">Ingresa</Link>{" "}
        para ofertar en este pedido.
      </p>
    );
  }

  if (accepted && myOffer && accepted.id === myOffer.id) {
    const phone = await getRequestContact(userId, req);
    return (
      <section className="space-y-4 rounded-3xl border-2 border-green-200 bg-white p-5 shadow-sm">
        <p className="flex items-center gap-2 text-lg font-bold text-green-700">
          <BadgeCheck className="h-6 w-6" aria-hidden /> ¡Te eligieron por {soles(myOffer.price)}!
        </p>
        {req.status === "cerrado" ? (
          <p className="text-sm text-slate-600">El vecino marcó el trabajo como terminado. ¡Buen trabajo!</p>
        ) : phone ? (
          <div className="grid gap-2 sm:grid-cols-2">
            <WhatsAppButton href={whatsappToRequester(phone, req.name, req.description, myOffer.price)} label={`Escribir a ${req.name}`} />
            <a href={`tel:+51${phone}`} className="btn-secondary gap-2">
              <Phone className="h-5 w-5" aria-hidden /> Llamar {formatPhone(phone)}
            </a>
          </div>
        ) : null}
      </section>
    );
  }

  if (req.status !== "abierto") {
    return (
      <p className="rounded-3xl bg-white p-5 text-center text-sm text-slate-600 shadow-sm">
        Este pedido ya tiene maestro. <Link href="/necesito" className="font-semibold text-orange-700 underline">Ver otros trabajos</Link>
      </p>
    );
  }

  const provider = await getProviderByUser(userId);
  if (!provider) {
    return (
      <section className="space-y-3 rounded-3xl bg-white p-5 text-center shadow-sm">
        <p className="font-semibold">¿Eres maestro? Regístrate gratis para ofertar.</p>
        <Link href={`/ofrecer?next=/pedido/${req.id}`} className="btn-primary w-full gap-2">
          <UserPlus className="h-5 w-5" aria-hidden /> Registrarme como maestro
        </Link>
      </section>
    );
  }

  return (
    <section className="space-y-4 rounded-3xl bg-white p-5 shadow-sm">
      {myOffer && (
        <div className="flex items-center justify-between gap-3 rounded-2xl bg-blue-50 p-3 text-sm text-blue-800">
          <span>
            Tu oferta: <b>{soles(myOffer.price)}</b> · {timeAgo(myOffer.created_at)}. Esperando que el vecino elija.
          </span>
          <form action={withdrawOfferAction}>
            <input type="hidden" name="request_id" value={req.id} />
            <SubmitButton className="shrink-0 font-semibold underline" pendingText="…">Retirar</SubmitButton>
          </form>
        </div>
      )}
      <h2 className="font-bold">{myOffer ? "Cambiar mi oferta" : "Haz tu oferta"}</h2>
      <OfferForm requestId={req.id} budget={req.budget} current={myOffer?.price} />
    </section>
  );
}
