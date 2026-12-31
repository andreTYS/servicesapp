import { ChevronRight, MapPin } from "lucide-react";
import Link from "next/link";
import { categoryBySlug } from "@/lib/config";
import { soles, timeAgo } from "@/lib/format";
import type { RequestStatus, ServiceRequest } from "@/lib/types";

const STATUS: Record<RequestStatus, { label: string; cls: string }> = {
  abierto: { label: "Recibiendo ofertas", cls: "bg-blue-50 text-blue-700" },
  asignado: { label: "Maestro elegido", cls: "bg-green-50 text-green-700" },
  cerrado: { label: "Terminado", cls: "bg-slate-100 text-slate-500" },
};

export function StatusBadge({ status }: { status: RequestStatus }) {
  const s = STATUS[status];
  return <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${s.cls}`}>{s.label}</span>;
}

/** Tarjeta de un pedido. `extra` va en la última línea (estado, mi oferta, etc.). */
export function RequestCard({ r, extra }: { r: ServiceRequest; extra?: React.ReactNode }) {
  const cat = categoryBySlug(r.category);
  return (
    <Link
      href={`/pedido/${r.id}`}
      className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-orange-300 active:scale-[0.99]"
    >
      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-orange-50 text-orange-600">
        {cat && <cat.Icon className="h-6 w-6" strokeWidth={1.75} aria-hidden />}
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline justify-between gap-2">
          <h3 className="truncate font-semibold text-slate-900">{cat?.name ?? r.category}</h3>
          <span className="shrink-0 text-lg font-extrabold text-slate-900">{soles(r.budget)}</span>
        </div>
        <p className="line-clamp-2 text-sm text-slate-600">{r.description}</p>
        <p className="mt-1 flex items-center gap-1 text-xs text-slate-500">
          <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden />
          <span className="truncate">{r.district} · {r.name} · {timeAgo(r.created_at)}</span>
        </p>
        {extra && <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">{extra}</div>}
      </div>
      <ChevronRight className="h-5 w-5 shrink-0 text-slate-300" aria-hidden />
    </Link>
  );
}
