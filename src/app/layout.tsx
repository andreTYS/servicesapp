import { ClipboardList, Search, Wrench } from "lucide-react";
import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";
import Link from "next/link";
import { Suspense } from "react";
import { getCurrentUser } from "@/lib/auth";
import { APP_NAME, APP_TAGLINE } from "@/lib/config";
import { isDemoMode } from "@/lib/supabase/server";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: `${APP_NAME} · Maestros y servicios en Moquegua`, template: `%s · ${APP_NAME}` },
  description: APP_TAGLINE,
};

export const viewport: Viewport = { themeColor: "#ea580c" };

async function AuthLink() {
  const user = await getCurrentUser();
  return user ? (
    <form action="/auth/salir" method="post">
      <button className="rounded-lg px-2 py-1.5 text-slate-500 hover:bg-slate-100">Salir</button>
    </form>
  ) : (
    <Link href="/ingresar" className="rounded-lg px-2 py-1.5 hover:bg-slate-100">
      Ingresar
    </Link>
  );
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" className={`${geistSans.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col font-sans">
        {isDemoMode && (
          <div className="bg-amber-100 px-4 py-1.5 text-center text-xs text-amber-900">
            Modo demo: datos de ejemplo. Conecta Supabase para guardar de verdad (ver README).
          </div>
        )}
        <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/95 backdrop-blur">
          <nav className="mx-auto flex max-w-5xl items-center gap-3 px-4 py-3">
            <Link href="/" className="flex items-center gap-2 text-lg font-extrabold text-orange-600">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-orange-600 text-white">
                <Wrench className="h-4.5 w-4.5" strokeWidth={2.25} aria-hidden />
              </span>
              {APP_NAME}
            </Link>
            <div className="ml-auto flex items-center gap-1 text-sm font-medium sm:gap-3">
              <Link href="/buscar" className="flex items-center gap-1.5 rounded-lg px-2 py-1.5 hover:bg-slate-100">
                <Search className="h-4 w-4" aria-hidden /> Buscar
              </Link>
              <Link href="/necesito" className="flex items-center gap-1.5 rounded-lg px-2 py-1.5 hover:bg-slate-100">
                <ClipboardList className="h-4 w-4" aria-hidden /> Pedidos
              </Link>
              {!isDemoMode && (
                <Suspense fallback={null}>
                  <AuthLink />
                </Suspense>
              )}
            </div>
          </nav>
        </header>

        <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6">{children}</main>

        <footer className="border-t border-slate-200 bg-white px-4 py-6 text-center text-xs text-slate-500">
          <p>
            {APP_NAME} solo pone en contacto a vecinos con maestros. Acuerda precio y trabajo
            directamente, y califica para ayudar a otros.
          </p>
          <p className="mt-2 space-x-3">
            <Link href="/ofrecer" className="underline">Ofrecer mis servicios</Link>
            <Link href="/necesito" className="underline">Publicar un pedido</Link>
          </p>
        </footer>
      </body>
    </html>
  );
}
