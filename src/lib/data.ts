import "server-only";
import { connection } from "next/server";
import { createClient, isDemoMode } from "./supabase/server";
import { demoId, demoStore } from "./demo-store";
import type {
  Provider,
  ProviderInput,
  RequestInput,
  Review,
  ReviewInput,
  ServiceRequest,
} from "./types";

export type ProviderFilters = { category?: string; district?: string; q?: string };

const REQUEST_DAYS_VISIBLE = 30;

function matchesText(p: Pick<Provider, "name" | "description">, q: string) {
  const needle = q.toLowerCase();
  return p.name.toLowerCase().includes(needle) || p.description.toLowerCase().includes(needle);
}

/** Mejor calificados primero; a igual promedio, el que tiene más reseñas. */
function byRating(a: Provider, b: Provider) {
  return b.rating_avg - a.rating_avg || b.rating_count - a.rating_count;
}

function demoWithStats(p: (typeof demoStore.providers)[number]): Provider {
  const rs = demoStore.reviews.filter((r) => r.provider_id === p.id);
  const avg = rs.length ? rs.reduce((s, r) => s + r.rating, 0) / rs.length : 0;
  return { ...p, rating_avg: Math.round(avg * 10) / 10, rating_count: rs.length };
}

// ---------- Proveedores (maestros) ----------

export async function listProviders(f: ProviderFilters = {}, limit = 50): Promise<Provider[]> {
  if (isDemoMode) {
    await connection(); // datos en memoria: siempre leer al momento
    return demoStore.providers
      .map(demoWithStats)
      .filter((p) => !f.category || p.categories.includes(f.category))
      .filter((p) => !f.district || p.districts.includes(f.district))
      .filter((p) => !f.q || matchesText(p, f.q))
      .sort(byRating)
      .slice(0, limit);
  }

  const supabase = await createClient();
  let query = supabase.from("providers_with_stats").select("*").eq("active", true);
  if (f.category) query = query.contains("categories", [f.category]);
  if (f.district) query = query.contains("districts", [f.district]);
  if (f.q) {
    const safe = f.q.replace(/[%,()]/g, " ").trim();
    if (safe) query = query.or(`name.ilike.%${safe}%,description.ilike.%${safe}%`);
  }
  const { data, error } = await query
    .order("rating_avg", { ascending: false })
    .order("rating_count", { ascending: false })
    .limit(limit);
  if (error) throw error;
  return (data ?? []) as Provider[];
}

export async function getProvider(id: string): Promise<Provider | null> {
  if (isDemoMode) {
    await connection(); // datos en memoria: siempre leer al momento
    const p = demoStore.providers.find((x) => x.id === id);
    return p ? demoWithStats(p) : null;
  }
  const supabase = await createClient();
  const { data } = await supabase.from("providers_with_stats").select("*").eq("id", id).maybeSingle();
  return (data as Provider) ?? null;
}

export async function getProviderByUser(userId: string): Promise<Provider | null> {
  if (isDemoMode) {
    await connection(); // datos en memoria: siempre leer al momento
    const p = demoStore.providers.find((x) => x.user_id === userId);
    return p ? demoWithStats(p) : null;
  }
  const supabase = await createClient();
  const { data } = await supabase
    .from("providers_with_stats")
    .select("*")
    .eq("user_id", userId)
    .maybeSingle();
  return (data as Provider) ?? null;
}

/** Crea o actualiza el perfil del usuario (un perfil por usuario). Devuelve el id. */
export async function upsertProvider(userId: string, input: ProviderInput): Promise<string> {
  if (isDemoMode) {
    await connection(); // datos en memoria: siempre leer al momento
    const existing = demoStore.providers.find((x) => x.user_id === userId);
    if (existing) {
      Object.assign(existing, input);
      return existing.id;
    }
    const id = demoId("p");
    demoStore.providers.push({ ...input, id, user_id: userId, created_at: new Date().toISOString() });
    return id;
  }
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("providers")
    .upsert({ ...input, user_id: userId }, { onConflict: "user_id" })
    .select("id")
    .single();
  if (error) throw error;
  return data.id as string;
}

// ---------- Reseñas (estrellas) ----------

export async function listReviews(providerId: string): Promise<Review[]> {
  if (isDemoMode) {
    await connection(); // datos en memoria: siempre leer al momento
    return demoStore.reviews
      .filter((r) => r.provider_id === providerId)
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
  }
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("reviews")
    .select("*")
    .eq("provider_id", providerId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as Review[];
}

/** Una reseña por usuario y maestro: si ya existía, se reemplaza. */
export async function upsertReview(userId: string, input: ReviewInput): Promise<void> {
  if (isDemoMode) {
    await connection(); // datos en memoria: siempre leer al momento
    // En demo todos comparten el mismo usuario, así que se permite agregar varias.
    demoStore.reviews.push({
      ...input,
      id: demoId("r"),
      user_id: userId,
      created_at: new Date().toISOString(),
    });
    return;
  }
  const supabase = await createClient();
  const { error } = await supabase
    .from("reviews")
    .upsert({ ...input, user_id: userId }, { onConflict: "provider_id,user_id" });
  if (error) throw error;
}

// ---------- Pedidos ("Necesito un servicio") ----------

export async function listRequests(
  f: { category?: string; district?: string } = {},
  limit = 50,
): Promise<ServiceRequest[]> {
  const since = new Date(Date.now() - REQUEST_DAYS_VISIBLE * 86_400_000).toISOString();
  if (isDemoMode) {
    await connection(); // datos en memoria: siempre leer al momento
    return demoStore.requests
      .filter((r) => r.status === "abierto" && r.created_at >= since)
      .filter((r) => !f.category || r.category === f.category)
      .filter((r) => !f.district || r.district === f.district)
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
      .slice(0, limit);
  }
  const supabase = await createClient();
  let query = supabase
    .from("requests")
    .select("*")
    .eq("status", "abierto")
    .gte("created_at", since);
  if (f.category) query = query.eq("category", f.category);
  if (f.district) query = query.eq("district", f.district);
  const { data, error } = await query.order("created_at", { ascending: false }).limit(limit);
  if (error) throw error;
  return (data ?? []) as ServiceRequest[];
}

export async function createRequest(userId: string, input: RequestInput): Promise<void> {
  if (isDemoMode) {
    await connection(); // datos en memoria: siempre leer al momento
    demoStore.requests.push({
      ...input,
      id: demoId("q"),
      user_id: userId,
      status: "abierto",
      created_at: new Date().toISOString(),
    });
    return;
  }
  const supabase = await createClient();
  const { error } = await supabase.from("requests").insert({ ...input, user_id: userId });
  if (error) throw error;
}

/** Solo el dueño del pedido puede cerrarlo (lo garantiza también la RLS en Supabase). */
export async function closeRequest(userId: string, requestId: string): Promise<void> {
  if (isDemoMode) {
    await connection(); // datos en memoria: siempre leer al momento
    const r = demoStore.requests.find((x) => x.id === requestId && x.user_id === userId);
    if (r) r.status = "cerrado";
    return;
  }
  const supabase = await createClient();
  const { error } = await supabase
    .from("requests")
    .update({ status: "cerrado" })
    .eq("id", requestId)
    .eq("user_id", userId);
  if (error) throw error;
}
