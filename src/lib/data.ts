import "server-only";
import { connection } from "next/server";
import { viewerId } from "./auth";
import { asUser, isUuid, rows, type Tx } from "./db";
import { isDemoMode } from "./mode";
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

export type LatLng = { lat: number; lng: number };
export type ProviderFilters = { category?: string; district?: string; q?: string; near?: LatLng };

/** Distancia en km entre dos puntos (fórmula de haversine). */
export function distanceKm(a: LatLng, b: LatLng) {
  const rad = (d: number) => (d * Math.PI) / 180;
  const h =
    Math.sin(rad(b.lat - a.lat) / 2) ** 2 +
    Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lng - a.lng) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

/** Con "cerca de mí": los más cercanos primero; los que no dieron su ubicación, al final. */
function byDistanceThenRating(a: Provider, b: Provider) {
  const da = a.distance_km ?? Infinity, db = b.distance_km ?? Infinity;
  return da - db || byRating(a, b);
}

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
  const offers = demoStore.offers.filter((o) => o.provider_id === p.id);
  const response = offers.reduce((sum, o) => {
    const req = demoStore.requests.find((r) => r.id === o.request_id);
    const mins = req ? Math.round((Date.parse(o.created_at) - Date.parse(req.created_at)) / 60_000) : 0;
    return sum + Math.min(1440, Math.max(0, mins));
  }, 0);
  const jobs = demoStore.requests.filter(
    (r) => r.status !== "abierto" && offers.some((o) => o.id === r.accepted_offer_id),
  ).length;
  return {
    ...p,
    rating_avg: Math.round(avg * 10) / 10,
    rating_count: rs.length,
    offers_count: offers.length,
    response_minutes_total: response,
    jobs_count: jobs,
  };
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
      .map((p) => ({ ...p, distance_km: f.near && p.lat != null && p.lng != null ? distanceKm(f.near, { lat: p.lat, lng: p.lng }) : null }))
      .sort(f.near ? byDistanceThenRating : byRating)
      .slice(0, limit);
  }

  const q = f.q?.trim().replace(/[\\%_]/g, "\\$&");
  const like = q ? `%${q}%` : "";
  const n = f.near;
  return asUser(null, async (tx) =>
    rows<Provider>(await tx`
      select *, ${n ? tx`case when lat is null or lng is null then null else
        2 * 6371 * asin(sqrt(
          power(sin(radians(lat - ${n.lat}) / 2), 2) +
          cos(radians(${n.lat})) * cos(radians(lat)) * power(sin(radians(lng - ${n.lng}) / 2), 2)
        )) end` : tx`null::float`} as distance_km
      from providers_with_stats
      where active
        ${f.category ? tx`and categories @> array[${f.category}]::text[]` : tx``}
        ${f.district ? tx`and districts @> array[${f.district}]::text[]` : tx``}
        ${q ? tx`and (name ilike ${like} or description ilike ${like})` : tx``}
      order by ${n ? tx`distance_km asc nulls last,` : tx``} rating_avg desc, rating_count desc
      limit ${limit}`),
  );
}

export async function getProvider(id: string): Promise<Provider | null> {
  if (isDemoMode) {
    await connection(); // datos en memoria: siempre leer al momento
    const p = demoStore.providers.find((x) => x.id === id);
    return p ? demoWithStats(p) : null;
  }
  if (!isUuid(id)) return null;
  return asUser(null, async (tx) => {
    const [p] = await tx<Provider[]>`select * from providers_with_stats where id = ${id}`;
    return p ?? null;
  });
}

export async function getProviderByUser(userId: string): Promise<Provider | null> {
  if (isDemoMode) {
    await connection(); // datos en memoria: siempre leer al momento
    const p = demoStore.providers.find((x) => x.user_id === userId);
    return p ? demoWithStats(p) : null;
  }
  return asUser(userId, async (tx) => {
    const [p] = await tx<Provider[]>`select * from providers_with_stats where user_id = ${userId}`;
    return p ?? null;
  });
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
  return asUser(userId, async (tx) => {
    const [p] = await tx<{ id: string }[]>`
      insert into providers (user_id, name, phone, description, categories, districts, price_note, lat, lng)
      values (${userId}, ${input.name}, ${input.phone}, ${input.description},
              ${tx.array(input.categories)}, ${tx.array(input.districts)}, ${input.price_note},
              ${input.lat}, ${input.lng})
      on conflict (user_id) do update set
        name = excluded.name, phone = excluded.phone, description = excluded.description,
        categories = excluded.categories, districts = excluded.districts, price_note = excluded.price_note,
        lat = excluded.lat, lng = excluded.lng
      returning id`;
    return p.id;
  });
}

// ---------- Reseñas (estrellas) ----------

export async function listReviews(providerId: string): Promise<Review[]> {
  if (isDemoMode) {
    await connection(); // datos en memoria: siempre leer al momento
    return demoStore.reviews
      .filter((r) => r.provider_id === providerId)
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
  }
  if (!isUuid(providerId)) return [];
  return asUser(null, async (tx) =>
    rows<Review>(await tx`select * from reviews where provider_id = ${providerId} order by created_at desc`),
  );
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
  await asUser(userId, (tx) => tx`
    insert into reviews (provider_id, user_id, author_name, rating, comment)
    values (${input.provider_id}, ${userId}, ${input.author_name}, ${input.rating}, ${input.comment})
    on conflict (provider_id, user_id) do update set
      author_name = excluded.author_name, rating = excluded.rating,
      comment = excluded.comment, created_at = now()`);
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
  return asUser(null, async (tx) =>
    rows<ServiceRequest>(await tx`
      select * from requests
      where status = 'abierto' and created_at >= ${since}
        ${f.category ? tx`and category = ${f.category}` : tx``}
        ${f.district ? tx`and district = ${f.district}` : tx``}
      order by created_at desc
      limit ${limit}`),
  );
}

export async function getRequest(id: string): Promise<ServiceRequest | null> {
  if (isDemoMode) {
    await connection(); // datos en memoria: siempre leer al momento
    return demoStore.requests.find((r) => r.id === id) ?? null;
  }
  if (!isUuid(id)) return null;
  return asUser(null, async (tx) => {
    const [r] = await tx<ServiceRequest[]>`select * from requests where id = ${id}`;
    return r ?? null;
  });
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
  return asUser(userId, async (tx) =>
    rows<ServiceRequest & { offer_count: number }>(await tx`
      select r.*, (select count(*) from offers o where o.request_id = r.id)::int as offer_count
      from requests r
      where r.user_id = ${userId} and r.created_at >= ${sinceDays(90)}
      order by r.created_at desc`),
  );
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
  return asUser(userId, async (tx) => {
    const [r] = await tx<{ id: string }[]>`
      insert into requests (user_id, name, category, district, description, budget)
      values (${userId}, ${rest.name}, ${rest.category}, ${rest.district}, ${rest.description}, ${rest.budget})
      returning id`;
    await tx`insert into request_contacts (request_id, phone) values (${r.id}, ${phone})`;
    return r.id;
  });
}

/**
 * Celular del vecino: solo para el dueño del pedido y el maestro elegido.
 * Lo garantiza la regla RLS "contacts_select" de la base de datos.
 */
export async function getRequestContact(userId: string, req: ServiceRequest): Promise<string | null> {
  if (isDemoMode) {
    await connection(); // datos en memoria: siempre leer al momento
    const accepted = demoStore.offers.find((o) => o.id === req.accepted_offer_id);
    const allowed = req.user_id === userId || accepted?.user_id === userId;
    return allowed ? (demoStore.contacts[req.id] ?? null) : null;
  }
  return asUser(userId, async (tx) => {
    const [c] = await tx<{ phone: string }[]>`select phone from request_contacts where request_id = ${req.id}`;
    return c?.phone ?? null;
  });
}

/** El dueño elige una oferta: el pedido pasa a "asignado". */
export async function acceptOffer(userId: string, requestId: string, offerId: string): Promise<void> {
  if (isDemoMode) {
    await connection(); // datos en memoria: siempre leer al momento
    const r = demoStore.requests.find((x) => x.id === requestId && x.user_id === userId && x.status === "abierto");
    if (r) Object.assign(r, { status: "asignado", accepted_offer_id: offerId });
    return;
  }
  await asUser(userId, (tx) => tx`
    update requests set status = 'asignado', accepted_offer_id = ${offerId}
    where id = ${requestId} and user_id = ${userId} and status = 'abierto'`);
}

/** Vuelve a recibir ofertas (por ejemplo, si el maestro elegido no pudo ir). */
export async function reopenRequest(userId: string, requestId: string): Promise<void> {
  if (isDemoMode) {
    await connection(); // datos en memoria: siempre leer al momento
    const r = demoStore.requests.find((x) => x.id === requestId && x.user_id === userId && x.status === "asignado");
    if (r) Object.assign(r, { status: "abierto", accepted_offer_id: null });
    return;
  }
  await asUser(userId, (tx) => tx`
    update requests set status = 'abierto', accepted_offer_id = null
    where id = ${requestId} and user_id = ${userId} and status = 'asignado'`);
}

/** Solo el dueño del pedido puede cerrarlo (lo garantiza también la RLS). */
export async function closeRequest(userId: string, requestId: string): Promise<void> {
  if (isDemoMode) {
    await connection(); // datos en memoria: siempre leer al momento
    const r = demoStore.requests.find((x) => x.id === requestId && x.user_id === userId);
    if (r) r.status = "cerrado";
    return;
  }
  await asUser(userId, (tx) => tx`
    update requests set status = 'cerrado' where id = ${requestId} and user_id = ${userId}`);
}

// ---------- Ofertas de maestros ----------

function attachProviders(offers: Offer[]): OfferWithProvider[] {
  const ids = new Set(offers.map((o) => o.provider_id));
  const providers = demoStore.providers.filter((p) => ids.has(p.id)).map(demoWithStats);
  return offers.map((o) => ({ ...o, provider: providers.find((p) => p.id === o.provider_id) ?? null }));
}

/** Ofertas con los datos del maestro (estrellas incluidas) en una sola consulta. */
const offersWithProvider = (tx: Tx) => tx`
  select o.*, (select to_jsonb(p) from providers_with_stats p where p.id = o.provider_id) as provider
  from offers o`;

/** Ofertas de un pedido (la RLS deja ver todas solo al dueño del pedido; cada maestro ve la suya). */
export async function listOffers(requestId: string): Promise<OfferWithProvider[]> {
  if (isDemoMode) {
    await connection(); // datos en memoria: siempre leer al momento
    return attachProviders(demoStore.offers.filter((o) => o.request_id === requestId).sort(newestFirst));
  }
  if (!isUuid(requestId)) return [];
  return asUser(await viewerId(), async (tx) =>
    rows<OfferWithProvider>(await tx`
      ${offersWithProvider(tx)} where o.request_id = ${requestId} order by o.created_at desc`),
  );
}

export async function getOffer(offerId: string): Promise<OfferWithProvider | null> {
  if (isDemoMode) {
    await connection(); // datos en memoria: siempre leer al momento
    const o = demoStore.offers.find((x) => x.id === offerId);
    return o ? attachProviders([o])[0] : null;
  }
  if (!isUuid(offerId)) return null;
  return asUser(await viewerId(), async (tx) => {
    const [o] = await tx<OfferWithProvider[]>`${offersWithProvider(tx)} where o.id = ${offerId}`;
    return o ?? null;
  });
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
  return asUser(userId, async (tx) =>
    rows<Offer & { request: ServiceRequest | null }>(await tx`
      select o.*, to_jsonb(r) as request
      from offers o left join requests r on r.id = o.request_id
      where o.user_id = ${userId} and o.created_at >= ${sinceDays(90)}
      order by o.created_at desc`),
  );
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
  await asUser(userId, (tx) => tx`
    insert into offers (request_id, provider_id, user_id, price, message)
    values (${input.request_id}, ${input.provider_id}, ${userId}, ${input.price}, ${input.message})
    on conflict (request_id, provider_id) do update set
      price = excluded.price, message = excluded.message, created_at = now()`);
}

export async function withdrawOffer(userId: string, requestId: string): Promise<void> {
  if (isDemoMode) {
    await connection(); // datos en memoria: siempre leer al momento
    demoStore.offers = demoStore.offers.filter((o) => !(o.request_id === requestId && o.user_id === userId));
    return;
  }
  await asUser(userId, (tx) => tx`delete from offers where request_id = ${requestId} and user_id = ${userId}`);
}
