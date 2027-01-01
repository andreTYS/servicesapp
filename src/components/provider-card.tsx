import { LocateFixed, MapPin } from "lucide-react";
import Link from "next/link";
import { providerBadges } from "@/lib/badges";
import { categoryBySlug } from "@/lib/config";
import type { Provider } from "@/lib/types";
import { BadgeChips } from "./badges";
import { RatingSummary } from "./stars";

export function Avatar({ name, size = "h-12 w-12 text-lg" }: { name: string; size?: string }) {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");
  return (
    <div
      className={`${size} flex shrink-0 items-center justify-center rounded-full bg-orange-100 font-bold text-orange-700`}
      aria-hidden
    >
      {initials}
    </div>
  );
}

/** "a 350 m", "a 2.4 km", "a 15 km". */
function formatKm(km: number) {
  if (km < 1) return `a ${Math.max(100, Math.round(km * 10) * 100)} m`;
  return `a ${km < 10 ? km.toFixed(1) : Math.round(km)} km`;
}

export function ProviderCard({ p }: { p: Provider }) {
  return (
    <Link
      href={`/maestro/${p.id}`}
      className="flex gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-orange-300 hover:shadow"
    >
      <Avatar name={p.name} />
      <div className="min-w-0 flex-1">
        <h3 className="truncate font-semibold text-slate-900">{p.name}</h3>
        <p className="truncate text-sm text-orange-700">
          {p.categories.map((c) => categoryBySlug(c)?.name ?? c).join(" · ")}
        </p>
        <RatingSummary avg={p.rating_avg} count={p.rating_count} />
        {/* "Celular verificado" lo tienen todos: en la tarjeta solo se muestran los logros. */}
        <BadgeChips badges={providerBadges(p).filter((b) => b.id !== "verificado")} max={2} />
        <p className="mt-1 line-clamp-2 text-sm text-slate-600">{p.description}</p>
        <p className="mt-1 flex items-center gap-1 truncate text-xs text-slate-500">
          {p.distance_km != null && (
            <span className="flex shrink-0 items-center gap-1 rounded-full bg-orange-50 px-2 py-0.5 font-semibold text-orange-700">
              <LocateFixed className="h-3 w-3" aria-hidden /> {formatKm(p.distance_km)}
            </span>
          )}
          <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden /> <span className="truncate">{p.districts.join(", ")}</span>
        </p>
      </div>
    </Link>
  );
}
