import { BriefcaseBusiness, Plus, Search, UserRound, Wrench } from "lucide-react";
import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";
import Link from "next/link";
import { Suspense } from "react";
import { BottomNav, BottomNavView } from "@/components/bottom-nav";
import { ServiceWorkerRegister } from "@/components/sw-register";
import { ThemeButton } from "@/components/theme-button";
import { logoutAction } from "@/app/ingresar/actions";
import { getCurrentUser } from "@/lib/auth";
import { APP_NAME, APP_TAGLINE } from "@/lib/config";
import { isDemoMode } from "@/lib/mode";
import { connection } from "next/server";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: `${APP_NAME} · Maestros y servicios en Moquegua`, template: `%s · ${APP_NAME}` },
  description: APP_TAGLINE,
  applicationName: APP_NAME,
  appleWebApp: { capable: true, title: APP_NAME, statusBarStyle: "default" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#ea580c",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

/** Aviso de modo demo. Dinámico: el modo se conoce al arrancar el servidor, no al compilar. */
async function DemoBanner() {
  await connection();
  if (!isDemoMode) return null;
  return (
    <div className="bg-amber-100 px-4 py-1.5 pt-[max(0.375rem,env(safe-area-inset-top))] text-center text-xs text-amber-900">
      Modo demo: datos de ejemplo. Configura la base de datos para guardar de verdad (ver README).
    </div>
  );
}

async function AuthLink() {
  const user = await getCurrentUser();
  if (isDemoMode) return null;
  return user ? (
    <form action={logoutAction}>
      <button className="rounded-lg px-2 py-1.5 text-slate-500 hover:bg-slate-100">Salir</button>
    </form>
  ) : (
    <Link href="/ingresar" className="rounded-lg px-2 py-1.5 hover:bg-slate-100">
      Ingresar
    </Link>
  );
}

/** Aplica el tema guardado antes de pintar, para que no parpadee en blanco. */
const THEME_SCRIPT = `try{var t=localStorage.getItem("tema");if(t==="oscuro"||(t!=="claro"&&matchMedia("(prefers-color-scheme: dark)").matches))document.documentElement.classList.add("dark")}catch(e){}`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" className={`${geistSans.variable} h-full antialiased`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className="flex min-h-full flex-col font-sans">
        <Suspense fallback={null}>
          <DemoBanner />
        </Suspense>
        <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/95 pt-[env(safe-area-inset-top)] backdrop-blur">
          <nav className="mx-auto flex max-w-5xl items-center gap-3 px-4 py-3">
            <Link href="/" className="flex items-center gap-2 text-lg font-extrabold text-orange-600">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-orange-600 text-white">
                <Wrench className="h-4.5 w-4.5" strokeWidth={2.25} aria-hidden />
              </span>
              {APP_NAME}
            </Link>
            <div className="ml-auto flex items-center gap-1 text-sm font-medium sm:gap-2">
              <Link href="/buscar" className="hidden items-center gap-1.5 rounded-lg px-2 py-1.5 hover:bg-slate-100 md:flex">
                <Search className="h-4 w-4" aria-hidden /> Maestros
              </Link>
              <Link href="/necesito" className="hidden items-center gap-1.5 rounded-lg px-2 py-1.5 hover:bg-slate-100 md:flex">
                <BriefcaseBusiness className="h-4 w-4" aria-hidden /> Trabajos
              </Link>
              <Link href="/actividad" className="hidden items-center gap-1.5 rounded-lg px-2 py-1.5 hover:bg-slate-100 md:flex">
                <UserRound className="h-4 w-4" aria-hidden /> Mi actividad
              </Link>
              <Link href="/pedir" className="btn-primary hidden gap-1.5 px-3 py-2 text-sm md:inline-flex">
                <Plus className="h-4 w-4" aria-hidden /> Pedir servicio
              </Link>
              <ThemeButton />
              <Suspense fallback={null}>
                <AuthLink />
              </Suspense>
            </div>
          </nav>
        </header>

        <main className="mx-auto w-full max-w-5xl flex-1 px-4 pt-5 pb-28 md:pt-6 md:pb-6">{children}</main>

        <footer className="hidden border-t border-slate-200 bg-white px-4 py-6 text-center text-xs text-slate-500 md:block">
          <p>
            {APP_NAME} solo pone en contacto a vecinos con maestros. El trabajo y el pago se acuerdan
            directamente entre ustedes. Califica para ayudar a otros.
          </p>
          <p className="mt-2 space-x-3">
            <Link href="/ofrecer" className="underline">Soy maestro</Link>
            <Link href="/pedir" className="underline">Pedir un servicio</Link>
            <Link href="/terminos" className="underline">Términos y condiciones</Link>
          </p>
        </footer>

        <Suspense fallback={<BottomNavView path="" />}>
          <BottomNav />
        </Suspense>
        <ServiceWorkerRegister />
      </body>
    </html>
  );
}
