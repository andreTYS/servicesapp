"use client";

import { BriefcaseBusiness, House, Plus, Search, UserRound } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/", label: "Inicio", Icon: House, match: (p: string) => p === "/" },
  { href: "/buscar", label: "Maestros", Icon: Search, match: (p: string) => p.startsWith("/buscar") || p.startsWith("/maestro") },
  { href: "/pedir", label: "Pedir", Icon: Plus, match: (p: string) => p.startsWith("/pedir") },
  { href: "/necesito", label: "Trabajos", Icon: BriefcaseBusiness, match: (p: string) => p.startsWith("/necesito") },
  { href: "/actividad", label: "Actividad", Icon: UserRound, match: (p: string) => p.startsWith("/actividad") || p.startsWith("/pedido") || p.startsWith("/ofrecer") },
];

/** Barra de pestañas inferior, solo en celular (como una app). */
export function BottomNav() {
  return <BottomNavView path={usePathname()} />;
}

/** Misma barra sin pestaña activa: se muestra mientras carga la ruta. */
export function BottomNavView({ path }: { path: string }) {
  return (
    <nav
      aria-label="Navegación principal"
      className="fixed inset-x-0 bottom-0 z-20 border-t border-slate-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
    >
      <ul className="mx-auto grid max-w-md grid-cols-5">
        {TABS.map(({ href, label, Icon, match }) => {
          const active = match(path);
          if (href === "/pedir") {
            return (
              <li key={href} className="flex justify-center">
                <Link href={href} aria-current={active ? "page" : undefined} className="-mt-5 flex flex-col items-center gap-0.5 text-[11px] font-semibold text-orange-700">
                  <span className="flex h-14 w-14 items-center justify-center rounded-full bg-orange-600 text-white shadow-lg shadow-orange-600/30 ring-4 ring-white active:scale-95">
                    <Icon className="h-7 w-7" strokeWidth={2.5} aria-hidden />
                  </span>
                  {label}
                </Link>
              </li>
            );
          }
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={`flex flex-col items-center gap-0.5 py-2 text-[11px] font-medium ${active ? "text-orange-600" : "text-slate-500"}`}
              >
                <Icon className="h-6 w-6" strokeWidth={active ? 2.25 : 1.75} aria-hidden />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
