import { BriefcaseBusiness, ChevronRight, Hammer, Plus, Star } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { Filters } from "@/components/filters";
import { InstallPrompt } from "@/components/install-prompt";
import { NearButton } from "@/components/near-button";
import { ProviderCard } from "@/components/provider-card";
import { CATEGORIES } from "@/lib/config";
import { getCurrentUser } from "@/lib/auth";
import { listProviders } from "@/lib/data";

/** Si el usuario eligió "Soy maestro", lo primero que ve son los trabajos disponibles. */
async function MaestroShortcut() {
  const user = await getCurrentUser();
  if (user?.role !== "maestro") return null;
  return (
    <Link href="/necesito" className="flex items-center gap-3 rounded-2xl border-2 border-orange-500 bg-white p-4 shadow-sm active:scale-[0.99]">
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-orange-600 text-white">
        <Hammer className="h-6 w-6" aria-hidden />
      </span>
      <span className="flex-1">
        <span className="block text-xs font-semibold text-orange-700">Modo maestro</span>
        <span className="block font-bold text-slate-900">Ver trabajos disponibles</span>
      </span>
      <ChevronRight className="h-5 w-5 text-slate-400" aria-hidden />
    </Link>
  );
}

export default async function Home() {
  const top = await listProviders({}, 6);

  return (
    <div className="space-y-8">
      <InstallPrompt />
      <Suspense fallback={null}>
        <MaestroShortcut />
      </Suspense>

      <section className="rounded-3xl bg-gradient-to-br from-orange-500 to-orange-700 px-5 py-7 text-white shadow">
        <h1 className="text-2xl font-extrabold leading-tight sm:text-3xl">¿Qué necesitas hoy?</h1>
        <p className="mt-1 text-orange-50">
          Di cuánto ofreces pagar, recibe ofertas de maestros de tu zona y elige al mejor.
        </p>
        <Link
          href="/pedir"
          className="mt-5 flex items-center justify-center gap-2 rounded-2xl bg-white px-5 py-4 text-lg font-extrabold text-orange-700 shadow-sm active:scale-[0.98]"
        >
          <Plus className="h-6 w-6" strokeWidth={2.5} aria-hidden /> Pedir un servicio
        </Link>
        <div className="mt-3 grid grid-cols-4 gap-2">
          {CATEGORIES.slice(0, 4).map((c) => (
            <Link
              key={c.slug}
              href={`/pedir?categoria=${c.slug}`}
              className="flex flex-col items-center gap-1 rounded-xl bg-white/15 px-1 py-2.5 text-center text-[11px] font-semibold leading-tight backdrop-blur active:scale-95"
            >
              <c.Icon className="h-6 w-6" strokeWidth={1.75} aria-hidden />
              {c.name}
            </Link>
          ))}
        </div>
        <Link href="/necesito" className="mt-4 flex items-center justify-center gap-2 text-sm font-semibold text-orange-50 underline underline-offset-4">
          <BriefcaseBusiness className="h-4 w-4" aria-hidden /> Soy maestro: ver trabajos disponibles
        </Link>
      </section>

      <div className="space-y-2">
        <Filters action="/buscar" />
        <NearButton />
      </div>

      <section>
        <h2 className="mb-3 text-lg font-bold">Maestros por rubro</h2>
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
          ["1. Pide y ofrece tu precio", "Cuenta qué necesitas y cuánto ofreces pagar."],
          ["2. Recibe ofertas", "Los maestros aceptan tu precio o te proponen otro. Mira sus estrellas."],
          ["3. Elige y califica", "Escoge al que más te convenga, coordinen por WhatsApp y califícalo al final."],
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
