import { NextResponse, type NextRequest } from "next/server";
import { createClient, isDemoMode } from "@/lib/supabase/server";

export async function POST(request: NextRequest) {
  if (!isDemoMode) {
    const supabase = await createClient();
    await supabase.auth.signOut();
  }
  return NextResponse.redirect(new URL("/", request.url), { status: 303 });
}
