"use client";

import { Check, LocateFixed, MapPin, X } from "lucide-react";
import { useState } from "react";

/** Pide la ubicación del navegador y la redondea a ~100 m (3 decimales). */
export function getApproxLocation(): Promise<{ lat: number; lng: number }> {
  return new Promise((resolve, reject) => {
    if (!("geolocation" in navigator)) return reject(new Error("Tu navegador no permite ubicación."));
    navigator.geolocation.getCurrentPosition(
      (pos) =>
        resolve({
          lat: Math.round(pos.coords.latitude * 1000) / 1000,
          lng: Math.round(pos.coords.longitude * 1000) / 1000,
        }),
      (err) =>
        reject(
          new Error(
            err.code === err.PERMISSION_DENIED
              ? "No diste permiso. Actívalo en el candado de la barra de direcciones (o en Ajustes del celular) e intenta de nuevo."
              : "No pudimos saber tu ubicación. Revisa que el GPS esté encendido.",
          ),
        ),
      { enableHighAccuracy: false, timeout: 15_000, maximumAge: 5 * 60_000 },
    );
  });
}

const num = (v: unknown) => (v === null || v === undefined || v === "" ? null : Number(v));

/** Para el perfil del maestro: guarda (o quita) su ubicación aproximada. */
export function LocationPicker({ initialLat, initialLng }: { initialLat?: unknown; initialLng?: unknown }) {
  const [loc, setLoc] = useState(() => {
    const lat = num(initialLat), lng = num(initialLng);
    return lat !== null && lng !== null ? { lat, lng } : null;
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function locate() {
    setBusy(true);
    setError(null);
    try {
      setLoc(await getApproxLocation());
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <p className="label">Tu ubicación (opcional)</p>
      <input type="hidden" name="lat" value={loc?.lat ?? ""} />
      <input type="hidden" name="lng" value={loc?.lng ?? ""} />
      {loc ? (
        <div className="flex items-center gap-2 rounded-xl border border-green-200 bg-green-50 px-3 py-2.5 text-sm text-green-800">
          <Check className="h-4 w-4 shrink-0" aria-hidden />
          <span className="flex-1">Ubicación guardada. Los vecinos verán a qué distancia estás.</span>
          <button type="button" onClick={() => setLoc(null)} className="flex items-center gap-1 font-medium underline">
            <X className="h-3.5 w-3.5" aria-hidden /> Quitar
          </button>
        </div>
      ) : (
        <button type="button" onClick={locate} disabled={busy} className="btn-secondary w-full gap-2">
          <LocateFixed className="h-5 w-5" aria-hidden /> {busy ? "Buscando…" : "Usar mi ubicación actual"}
        </button>
      )}
      {error && <p className="mt-1 text-sm text-red-600" role="alert">{error}</p>}
      <p className="mt-1 flex items-start gap-1 text-xs text-slate-500">
        <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
        Sales primero cuando un vecino busca «cerca de mí». Guardamos un punto aproximado (unos 100 m), nunca tu dirección.
      </p>
    </div>
  );
}
