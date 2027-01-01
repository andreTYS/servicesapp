import { CircleCheck, MapPin, Phone, Wallet } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BadgeList } from "@/components/badges";
import { Avatar } from "@/components/provider-card";
import { ReviewForm } from "@/components/review-form";
import { RatingSummary, Stars } from "@/components/stars";
import { WhatsAppButton } from "@/components/whatsapp-button";
import { getCurrentUser } from "@/lib/auth";
import { providerBadges } from "@/lib/badges";
import { categoryBySlug } from "@/lib/config";
import { getProvider, listReviews } from "@/lib/data";
import { formatPhone, normalizePhone, whatsappToProvider } from "@/lib/phone";

export async function generateMetadata(props: PageProps<"/maestro/[id]">): Promise<Metadata> {
  const { id } = await props.params;
  const p = await getProvider(id);
  return { title: p ? p.name : "Maestro no encontrado" };
}

export default async function MaestroPage(props: PageProps<"/maestro/[id]">) {
  const { id } = await props.params;
  const sp = await props.searchParams;
  const [p, reviews, user] = await Promise.all([getProvider(id), listReviews(id), getCurrentUser()]);
  if (!p) notFound();

  const isOwner = !!user && user.id === p.user_id;
  const dist = [0, 0, 0, 0, 0];
  reviews.forEach((r) => dist[r.rating - 1]++);

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      {sp.nuevo && (
        <p className="flex items-start gap-2 rounded-2xl bg-green-50 p-4 text-sm text-green-800">
          <CircleCheck className="h-5 w-5 shrink-0" aria-hidden /> ¡Tu perfil está publicado! Comparte este enlace con tus clientes para que te califiquen.
        </p>
      )}

      <section className="rounded-3xl bg-white p-5 shadow-sm">
        <div className="flex items-center gap-4">
          <Avatar name={p.name} size="h-16 w-16 text-2xl" />
          <div className="min-w-0">
            <h1 className="text-xl font-bold">{p.name}</h1>
            <p className="flex flex-wrap gap-x-3 gap-y-1 text-sm text-orange-700">
              {p.categories.map((c) => {
                const cat = categoryBySlug(c);
                return (
                  <span key={c} className="inline-flex items-center gap-1">
                    {cat && <cat.Icon className="h-4 w-4" aria-hidden />} {cat?.name ?? c}
                  </span>
                );
              })}
            </p>
            <RatingSummary avg={p.rating_avg} count={p.rating_count} />
          </div>
        </div>

        <BadgeList badges={providerBadges(p)} />

        <p className="mt-4 whitespace-pre-line text-slate-700">{p.description}</p>
        <dl className="mt-4 space-y-1 text-sm text-slate-600">
          <div className="flex gap-2">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-orange-600" aria-hidden />
            <span><span className="font-medium">Atiende en:</span> {p.districts.join(", ")}</span>
          </div>
          {p.price_note && (
            <div className="flex gap-2">
              <Wallet className="mt-0.5 h-4 w-4 shrink-0 text-orange-600" aria-hidden />
              <span><span className="font-medium">Precio:</span> {p.price_note}</span>
            </div>
          )}
        </dl>

        <div className="mt-5 grid gap-2 sm:grid-cols-2">
          <WhatsAppButton href={whatsappToProvider(p.phone, p.name)} />
          <a href={`tel:+51${normalizePhone(p.phone)}`} className="btn-secondary gap-2">
            <Phone className="h-5 w-5" aria-hidden /> Llamar {formatPhone(p.phone)}
          </a>
        </div>
        {isOwner && (
          <Link href="/ofrecer" className="mt-3 block text-center text-sm font-medium text-orange-700 underline">
            Editar mi perfil
          </Link>
        )}
        {isOwner && (
          <Link href="/actividad#insignias" className="mt-2 block text-center text-sm font-medium text-orange-700 underline">
            Ver qué me falta para más insignias
          </Link>
        )}
      </section>

      <section className="rounded-3xl bg-white p-5 shadow-sm">
        <h2 className="text-lg font-bold">Calificaciones</h2>
        {reviews.length > 0 && (
          <div className="mt-3 flex items-center gap-5">
            <div className="text-center">
              <div className="text-4xl font-extrabold">{p.rating_avg.toFixed(1)}</div>
              <Stars value={p.rating_avg} />
              <div className="text-xs text-slate-500">{p.rating_count} opiniones</div>
            </div>
            <div className="flex-1 space-y-1">
              {[5, 4, 3, 2, 1].map((n) => (
                <div key={n} className="flex items-center gap-2 text-xs text-slate-600">
                  <span className="w-3">{n}</span>
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full bg-amber-400"
                      style={{ width: `${(dist[n - 1] / reviews.length) * 100}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <ul className="mt-4 divide-y divide-slate-100">
          {reviews.length === 0 && (
            <li className="py-3 text-sm text-slate-500">Todavía nadie lo calificó. ¿Ya trabajó contigo?</li>
          )}
          {reviews.map((r) => (
            <li key={r.id} className="py-3">
              <div className="flex items-center justify-between">
                <span className="font-semibold">{r.author_name}</span>
                <span className="text-xs text-slate-400">
                  {new Date(r.created_at).toLocaleDateString("es-PE", { day: "numeric", month: "short", year: "numeric" })}
                </span>
              </div>
              <Stars value={r.rating} size="h-3.5 w-3.5" />
              {r.comment && <p className="mt-1 text-sm text-slate-700">{r.comment}</p>}
            </li>
          ))}
        </ul>
      </section>

      {isOwner ? null : user ? (
        <div id="calificar" className="scroll-mt-20">
          <ReviewForm providerId={p.id} defaultName={user.name} />
        </div>
      ) : (
        <p className="rounded-2xl bg-white p-4 text-center text-sm shadow-sm">
          <Link href={`/ingresar?next=/maestro/${p.id}`} className="font-semibold text-orange-700 underline">
            Ingresa
          </Link>{" "}
          para calificar a este maestro.
        </p>
      )}
    </div>
  );
}
