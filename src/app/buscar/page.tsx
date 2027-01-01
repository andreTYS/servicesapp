import type { Metadata } from "next";
import Link from "next/link";
import { Filters } from "@/components/filters";
import { NearButton } from "@/components/near-button";
import { ProviderCard } from "@/components/provider-card";
import { categoryBySlug } from "@/lib/config";
import { listProviders } from "@/lib/data";

export const metadata: Metadata = { title: "Buscar maestros" };

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || undefined;

/** "-17.195,-70.935" → punto, solo si es un lugar del Perú. */
function parseNear(v?: string) {
  const [lat, lng] = (v ?? "").split(",").map(Number);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return undefined;
  if (lat < -19 || lat > 0 || lng < -82 || lng > -68) return undefined;
  return { lat, lng };
}

export default async function BuscarPage(props: PageProps<"/buscar">) {
  const sp = await props.searchParams;
  const category = one(sp.categoria);
  const district = one(sp.distrito);
  const q = one(sp.q)?.slice(0, 60);
  const near = parseNear(one(sp.cerca));

  const providers = await listProviders({ category, district, q, near });
  const cat = categoryBySlug(category);

  return (
    <div className="space-y-4">
      <h1 className="flex items-center gap-2 text-xl font-bold">
        {cat && (
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-50 text-orange-600">
            <cat.Icon className="h-5 w-5" aria-hidden />
          </span>
        )}
        {cat ? cat.name : "Todos los maestros"}
        {district ? ` en ${district}` : " en Moquegua"}
      </h1>
      <Filters action="/buscar" category={category} district={district} q={q} />
      <NearButton params={{ categoria: category, distrito: district, q }} active={!!near} />

      <p className="text-sm text-slate-500">
        {providers.length} resultado{providers.length === 1 ? "" : "s"} · ordenados por {near ? "distancia" : "calificación"}
      </p>

      {providers.length === 0 ? (
        <div className="rounded-2xl bg-white p-6 text-center text-slate-600">
          <p>No encontramos maestros con esos filtros.</p>
          <p className="mt-2">
            Publica tu pedido y recibe ofertas de maestros:{" "}
            <Link href={category ? `/pedir?categoria=${category}` : "/pedir"} className="font-semibold text-orange-700 underline">
              Pedir un servicio
            </Link>
          </p>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {providers.map((p) => <ProviderCard key={p.id} p={p} />)}
        </div>
      )}
    </div>
  );
}
