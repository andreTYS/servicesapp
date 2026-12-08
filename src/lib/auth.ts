import "server-only";
import { connection } from "next/server";
import { createClient, isDemoMode } from "./supabase/server";
import type { CurrentUser } from "./types";

const DEMO_USER: CurrentUser = { id: "demo-user", name: "Vecino de prueba", email: null };

export async function getCurrentUser(): Promise<CurrentUser | null> {
  if (isDemoMode) {
    await connection();
    return DEMO_USER;
  }
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  const u = data.user;
  if (!u) return null;
  const meta = u.user_metadata ?? {};
  return {
    id: u.id,
    name: (meta.full_name as string) || (meta.name as string) || u.email?.split("@")[0] || "Usuario",
    email: u.email ?? null,
  };
}
