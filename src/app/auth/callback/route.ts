import { NextResponse, type NextRequest } from "next/server";
import { createClient, isDemoMode } from "@/lib/supabase/server";
import { safeNext } from "@/lib/safe-next";

// Supabase redirige aquí después de Google o del enlace del correo.
export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = safeNext(searchParams.get("next"));

  if (!isDemoMode && code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(`${origin}${next}`);
  }
  return NextResponse.redirect(`${origin}/ingresar?error=1`);
}
