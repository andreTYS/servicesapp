"use client";

import { LocateFixed, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { getApproxLocation } from "./location-picker";

/**
 * "Cerca de mí": pide la ubicación y abre la búsqueda ordenada por distancia.
 * La ubicación viaja solo en el enlace (?cerca=lat,lng); no se guarda.
 */
export function NearButton({ params = {}, active = false, className = "" }: { params?: Record<string, string | undefined>; active?: boolean; className?: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const keep = Object.entries(params).filter((e): e is [string, string] => !!e[1] && e[0] !== "cerca");

  if (active) {
    const qs = new URLSearchParams(keep).toString();
    return (
      <div className={`flex items-center justify-between gap-2 rounded-2xl bg-orange-50 px-4 py-3 text-sm font-semibold text-orange-800 ${className}`}>
        <span className="flex items-center gap-2"><LocateFixed className="h-5 w-5" aria-hidden /> Ordenados por cercanía a ti</span>
        <Link href={`/buscar${qs ? `?${qs}` : ""}`} className="flex items-center gap-1 text-orange-700 underline">
          <X className="h-4 w-4" aria-hidden /> Quitar
        </Link>
      </div>
    );
  }

  async function go() {
    setBusy(true);
    setError(null);
    try {
      const { lat, lng } = await getApproxLocation();
      router.push(`/buscar?${new URLSearchParams([...keep, ["cerca", `${lat},${lng}`]])}`);
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }

  return (
    <div className={className}>
      <button type="button" onClick={go} disabled={busy} className="btn-secondary w-full gap-2">
        <LocateFixed className="h-5 w-5 text-orange-600" aria-hidden /> {busy ? "Buscando tu ubicación…" : "Ver maestros cerca de mí"}
      </button>
      {error && <p className="mt-1 text-sm text-red-600" role="alert">{error}</p>}
    </div>
  );
}
