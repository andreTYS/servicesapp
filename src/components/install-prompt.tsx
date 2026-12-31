"use client";

import { Download, Share, SquarePlus, X } from "lucide-react";
import { useEffect, useState, useSyncExternalStore } from "react";

type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

const KEY = "install-dismissed-at";
const WAIT_DAYS = 14;

const noSubscribe = () => () => {};

/** "ios", "other" o null si ya está instalada o la cerró hace poco. */
function platform(): "ios" | "other" | null {
  const standalone =
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;
  const dismissed = Number(localStorage.getItem(KEY) ?? 0);
  if (standalone || Date.now() - dismissed < WAIT_DAYS * 86_400_000) return null;
  const ua = navigator.userAgent;
  return /iphone|ipad|ipod/i.test(ua) && !/crios|fxios/i.test(ua) ? "ios" : "other";
}

/** Invita a instalar la app: botón en Android/Chrome, instrucciones en iPhone. */
export function InstallPrompt() {
  const where = useSyncExternalStore(noSubscribe, platform, () => null);
  const [event, setEvent] = useState<InstallEvent | null>(null);
  const [closed, setClosed] = useState(false);

  useEffect(() => {
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setEvent(e as InstallEvent);
    };
    const onInstalled = () => setClosed(true);
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  const ios = where === "ios";
  if (closed || !where || (!ios && !event)) return null;

  const dismiss = () => {
    localStorage.setItem(KEY, String(Date.now()));
    setClosed(true);
  };

  return (
    <div className="relative flex items-center gap-3 rounded-2xl border border-orange-200 bg-white p-3 pr-10 shadow-sm">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/icons/icon-192.png" alt="" className="h-12 w-12 rounded-xl" />
      <div className="min-w-0 flex-1 text-sm">
        <p className="font-bold">Instala la app en tu celular</p>
        {ios ? (
          <p className="text-slate-600">
            Toca <Share className="inline h-4 w-4 align-text-bottom" aria-label="Compartir" /> y luego{" "}
            <b className="whitespace-nowrap"><SquarePlus className="inline h-4 w-4 align-text-bottom" aria-hidden /> Agregar a inicio</b>.
          </p>
        ) : (
          <p className="text-slate-600">Gratis, sin Play Store y ocupa casi nada.</p>
        )}
      </div>
      {event && (
        <button
          onClick={async () => {
            await event.prompt();
            await event.userChoice;
            setClosed(true);
          }}
          className="btn-primary shrink-0 gap-1.5 px-3 py-2 text-sm"
        >
          <Download className="h-4 w-4" aria-hidden /> Instalar
        </button>
      )}
      <button onClick={dismiss} aria-label="Cerrar" className="absolute top-2 right-2 rounded-full p-1 text-slate-400 hover:bg-slate-100">
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}
