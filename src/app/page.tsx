import { BriefcaseBusiness, ChevronRight, Megaphone, Star } from "lucide-react";
import Link from "next/link";
import { Filters } from "@/components/filters";
import { ProviderCard } from "@/components/provider-card";
import { APP_TAGLINE, CATEGORIES } from "@/lib/config";
import { listProviders } from "@/lib/data";

export default async function Home() {
  const top = await listProviders({}, 6);

  return (
    <div className="space-y-8">
      <section className="rounded-3xl bg-gradient-to-br from-orange-500 to-orange-700 px-5 py-8 text-white shadow">
        <h1 className="text-2xl font-extrabold leading-tight sm:text-3xl">
          ¿Necesitas un gasfitero, electricista o albañil?
        </h1>
        <p className="mt-2 text-orange-50">{APP_TAGLINE}. Mira sus estrellas y escríbeles por WhatsApp.</p>
        <div className="mt-5 grid gap-2 sm:grid-cols-2">
          <Link href="/necesito" className="btn-secondary gap-2 border-white text-orange-700">
            <Megaphone className="h-5 w-5" aria-hidden /> Publicar lo que necesito
          </Link>
          <Link
            href="/ofrecer"
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/70 px-5 py-3 font-semibold text-white hover:bg-white/10"
          >
            <BriefcaseBusiness className="h-5 w-5" aria-hidden /> Soy maestro: ofrecer mis servicios
          </Link>
        </div>
      </section>

      <Filters action="/buscar" />

      <section>
        <h2 className="mb-3 text-lg font-bold">¿Qué servicio buscas?</h2>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-6">
          {CATEGORIES.map((c) => (
            <Link
              key={c.slug}
              href={`/buscar?categoria=${c.slug}`}
              className="group flex flex-col items-center gap-2 rounded-2xl border border-slate-200 bg-white p-3 text-center text-xs font-medium text-slate-700 shadow-sm transition hover:-translate-y-0.5 hover:border-orange-300 hover:shadow"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-orange-50 text-orange-600 transition group-hover:bg-orange-600 group-hover:text-white">
                <c.Icon className="h-6 w-6" strokeWidth={1.75} aria-hidden />
              </span>
              {c.name}
            </Link>
          ))}
        </div>
      </section>

      <section>
        <div className="mb-3 flex items-baseline justify-between">
          <h2 className="flex items-center gap-2 text-lg font-bold"><Star className="h-5 w-5 fill-amber-400 text-amber-400" aria-hidden /> Mejor calificados</h2>
          <Link href="/buscar" className="flex items-center text-sm font-medium text-orange-700">Ver todos <ChevronRight className="h-4 w-4" aria-hidden /></Link>
        </div>
        {top.length === 0 ? (
          <p className="rounded-2xl bg-white p-6 text-center text-slate-500">
            Aún no hay maestros registrados. <Link href="/ofrecer" className="underline">Sé el primero</Link>.
          </p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {top.map((p) => <ProviderCard key={p.id} p={p} />)}
          </div>
        )}
      </section>

      <section className="grid gap-3 rounded-3xl bg-white p-5 shadow-sm sm:grid-cols-3">
        {[
          ["1. Busca", "Elige el rubro y tu distrito, o publica lo que necesitas."],
          ["2. Contacta", "Escribe al maestro por WhatsApp y acuerden precio y día."],
          ["3. Califica", "Deja tus estrellas para que otros vecinos elijan mejor."],
        ].map(([t, d]) => (
          <div key={t}>
            <h3 className="font-bold text-orange-700">{t}</h3>
            <p className="text-sm text-slate-600">{d}</p>
          </div>
        ))}
      </section>
    </div>
  );
}
