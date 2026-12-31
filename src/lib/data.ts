import "server-only";
import { connection } from "next/server";
import { createClient, isDemoMode } from "./supabase/server";
import { demoId, demoStore } from "./demo-store";
import type {
  Offer,
  OfferInput,
  OfferWithProvider,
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

// ---------- Pedidos estilo inDrive ----------
// El vecino publica qué necesita y cuánto ofrece pagar. Los maestros aceptan
// ese precio o proponen otro. El vecino elige una oferta y recién ahí se
// comparten los celulares entre los dos.

const sinceDays = (days: number) => new Date(Date.now() - days * 86_400_000).toISOString();
const newestFirst = (a: { created_at: string }, b: { created_at: string }) =>
  b.created_at.localeCompare(a.created_at);

/** Pedidos abiertos (recibiendo ofertas) de los últimos 30 días. */
export async function listRequests(
  f: { category?: string; district?: string } = {},
  limit = 50,
): Promise<ServiceRequest[]> {
  const since = sinceDays(REQUEST_DAYS_VISIBLE);
  if (isDemoMode) {
    await connection(); // datos en memoria: siempre leer al momento
    return demoStore.requests
      .filter((r) => r.status === "abierto" && r.created_at >= since)
      .filter((r) => !f.category || r.category === f.category)
      .filter((r) => !f.district || r.district === f.district)
      .sort(newestFirst)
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

export async function getRequest(id: string): Promise<ServiceRequest | null> {
  if (isDemoMode) {
    await connection(); // datos en memoria: siempre leer al momento
    return demoStore.requests.find((r) => r.id === id) ?? null;
  }
  const supabase = await createClient();
  const { data } = await supabase.from("requests").select("*").eq("id", id).maybeSingle();
  return (data as ServiceRequest) ?? null;
}

/** Pedidos del usuario (todos los estados), con cuántas ofertas tiene cada uno. */
export async function listMyRequests(
  userId: string,
): Promise<(ServiceRequest & { offer_count: number })[]> {
  if (isDemoMode) {
    await connection(); // datos en memoria: siempre leer al momento
    return demoStore.requests
      .filter((r) => r.user_id === userId)
      .sort(newestFirst)
      .map((r) => ({ ...r, offer_count: demoStore.offers.filter((o) => o.request_id === r.id).length }));
  }
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("requests")
    .select("*")
    .eq("user_id", userId)
    .gte("created_at", sinceDays(90))
    .order("created_at", { ascending: false });
  if (error) throw error;
  const requests = (data ?? []) as ServiceRequest[];
  if (requests.length === 0) return [];
  const { data: offers } = await supabase
    .from("offers")
    .select("request_id")
    .in("request_id", requests.map((r) => r.id));
  const count = new Map<string, number>();
  for (const o of offers ?? []) count.set(o.request_id, (count.get(o.request_id) ?? 0) + 1);
  return requests.map((r) => ({ ...r, offer_count: count.get(r.id) ?? 0 }));
}

/** Crea el pedido y guarda el celular aparte (privado). Devuelve el id. */
export async function createRequest(userId: string, input: RequestInput): Promise<string> {
  const { phone, ...rest } = input;
  if (isDemoMode) {
    await connection(); // datos en memoria: siempre leer al momento
    const id = demoId("q");
    demoStore.requests.push({
      ...rest,
      id,
      user_id: userId,
      status: "abierto",
      accepted_offer_id: null,
      created_at: new Date().toISOString(),
    });
    demoStore.contacts[id] = phone;
    return id;
  }
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("requests")
    .insert({ ...rest, user_id: userId })
    .select("id")
    .single();
  if (error) throw error;
  const { error: e2 } = await supabase.from("request_contacts").insert({ request_id: data.id, phone });
  if (e2) throw e2;
  return data.id as string;
}

/**
 * Celular del vecino: solo para el dueño del pedido y el maestro elegido.
 * En Supabase lo garantiza la RLS de request_contacts.
 */
export async function getRequestContact(userId: string, req: ServiceRequest): Promise<string | null> {
  if (isDemoMode) {
    await connection(); // datos en memoria: siempre leer al momento
    const accepted = demoStore.offers.find((o) => o.id === req.accepted_offer_id);
    const allowed = req.user_id === userId || accepted?.user_id === userId;
    return allowed ? (demoStore.contacts[req.id] ?? null) : null;
  }
  const supabase = await createClient();
  const { data } = await supabase
    .from("request_contacts")
    .select("phone")
    .eq("request_id", req.id)
    .maybeSingle();
  return (data?.phone as string) ?? null;
}

/** El dueño elige una oferta: el pedido pasa a "asignado". */
export async function acceptOffer(userId: string, requestId: string, offerId: string): Promise<void> {
  if (isDemoMode) {
    await connection(); // datos en memoria: siempre leer al momento
    const r = demoStore.requests.find((x) => x.id === requestId && x.user_id === userId && x.status === "abierto");
    if (r) Object.assign(r, { status: "asignado", accepted_offer_id: offerId });
    return;
  }
  const supabase = await createClient();
  const { error } = await supabase
    .from("requests")
    .update({ status: "asignado", accepted_offer_id: offerId })
    .eq("id", requestId)
    .eq("user_id", userId)
    .eq("status", "abierto");
  if (error) throw error;
}

/** Vuelve a recibir ofertas (por ejemplo, si el maestro elegido no pudo ir). */
export async function reopenRequest(userId: string, requestId: string): Promise<void> {
  if (isDemoMode) {
    await connection(); // datos en memoria: siempre leer al momento
    const r = demoStore.requests.find((x) => x.id === requestId && x.user_id === userId && x.status === "asignado");
    if (r) Object.assign(r, { status: "abierto", accepted_offer_id: null });
    return;
  }
  const supabase = await createClient();
  const { error } = await supabase
    .from("requests")
    .update({ status: "abierto", accepted_offer_id: null })
    .eq("id", requestId)
    .eq("user_id", userId)
    .eq("status", "asignado");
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

// ---------- Ofertas de maestros ----------

async function attachProviders(offers: Offer[]): Promise<OfferWithProvider[]> {
  const ids = [...new Set(offers.map((o) => o.provider_id))];
  let providers: Provider[] = [];
  if (isDemoMode) {
    providers = demoStore.providers.filter((p) => ids.includes(p.id)).map(demoWithStats);
  } else if (ids.length) {
    const supabase = await createClient();
    const { data } = await supabase.from("providers_with_stats").select("*").in("id", ids);
    providers = (data ?? []) as Provider[];
  }
  return offers.map((o) => ({ ...o, provider: providers.find((p) => p.id === o.provider_id) ?? null }));
}

/** Ofertas de un pedido (en Supabase, solo el dueño del pedido las puede leer todas). */
export async function listOffers(requestId: string): Promise<OfferWithProvider[]> {
  if (isDemoMode) {
    await connection(); // datos en memoria: siempre leer al momento
    return attachProviders(demoStore.offers.filter((o) => o.request_id === requestId).sort(newestFirst));
  }
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("offers")
    .select("*")
    .eq("request_id", requestId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return attachProviders((data ?? []) as Offer[]);
}

export async function getOffer(offerId: string): Promise<OfferWithProvider | null> {
  if (isDemoMode) {
    await connection(); // datos en memoria: siempre leer al momento
    const o = demoStore.offers.find((x) => x.id === offerId);
    return o ? (await attachProviders([o]))[0] : null;
  }
  const supabase = await createClient();
  const { data } = await supabase.from("offers").select("*").eq("id", offerId).maybeSingle();
  return data ? (await attachProviders([data as Offer]))[0] : null;
}

/** Ofertas que hizo el usuario (como maestro), con su pedido. */
export async function listMyOffers(
  userId: string,
): Promise<(Offer & { request: ServiceRequest | null })[]> {
  if (isDemoMode) {
    await connection(); // datos en memoria: siempre leer al momento
    return demoStore.offers
      .filter((o) => o.user_id === userId)
      .sort(newestFirst)
      .map((o) => ({ ...o, request: demoStore.requests.find((r) => r.id === o.request_id) ?? null }));
  }
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("offers")
    .select("*")
    .eq("user_id", userId)
    .gte("created_at", sinceDays(90))
    .order("created_at", { ascending: false });
  if (error) throw error;
  const offers = (data ?? []) as Offer[];
  if (offers.length === 0) return [];
  const { data: reqs } = await supabase
    .from("requests")
    .select("*")
    .in("id", offers.map((o) => o.request_id));
  const list = (reqs ?? []) as ServiceRequest[];
  return offers.map((o) => ({ ...o, request: list.find((r) => r.id === o.request_id) ?? null }));
}

/** Una oferta por maestro y pedido: si ya existía, se actualiza el precio y mensaje. */
export async function upsertOffer(userId: string, input: OfferInput): Promise<void> {
  if (isDemoMode) {
    await connection(); // datos en memoria: siempre leer al momento
    const existing = demoStore.offers.find(
      (o) => o.request_id === input.request_id && o.provider_id === input.provider_id,
    );
    if (existing) Object.assign(existing, input, { created_at: new Date().toISOString() });
    else demoStore.offers.push({ ...input, id: demoId("o"), user_id: userId, created_at: new Date().toISOString() });
    return;
  }
  const supabase = await createClient();
  const { error } = await supabase
    .from("offers")
    .upsert(
      { ...input, user_id: userId, created_at: new Date().toISOString() },
      { onConflict: "request_id,provider_id" },
    );
  if (error) throw error;
}

export async function withdrawOffer(userId: string, requestId: string): Promise<void> {
  if (isDemoMode) {
    await connection(); // datos en memoria: siempre leer al momento
    demoStore.offers = demoStore.offers.filter((o) => !(o.request_id === requestId && o.user_id === userId));
    return;
  }
  const supabase = await createClient();
  const { error } = await supabase.from("offers").delete().eq("request_id", requestId).eq("user_id", userId);
  if (error) throw error;
}
