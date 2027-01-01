"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { isValidCategory, isValidDistrict } from "@/lib/config";
import {
  acceptOffer,
  closeRequest,
  createRequest,
  getOffer,
  getProvider,
  getProviderByUser,
  getRequest,
  reopenRequest,
  upsertOffer,
  upsertProvider,
  upsertReview,
  withdrawOffer,
} from "@/lib/data";
import { isValidPeruCell, normalizePhone } from "@/lib/phone";
import { safeNext } from "@/lib/safe-next";

export type FormState = {
  error?: string;
  ok?: boolean;
  /** Lo que escribió el usuario, para no borrarle el formulario si hay un error. */
  values?: Record<string, string | string[]>;
  /** Cambia en cada intento fallido para volver a montar el formulario con `values`. */
  attempt?: number;
};

const text = (fd: FormData, key: string) => String(fd.get(key) ?? "").trim();

/** "S/ 80", "80.00" o "80" -> 80 (soles enteros). NaN si no es un número. */
function soles(fd: FormData, key: string): number {
  const raw = text(fd, key).replace(/s\/|\s/gi, "").replace(",", ".");
  if (!/^\d+(\.\d{1,2})?$/.test(raw)) return NaN;
  return Math.round(Number(raw));
}

const MIN_PRICE = 5;
const MAX_PRICE = 50_000;
const validPrice = (n: number) => Number.isInteger(n) && n >= MIN_PRICE && n <= MAX_PRICE;

function keep(fd: FormData): FormState["values"] {
  const v: Record<string, string | string[]> = {};
  for (const key of new Set(fd.keys())) {
    if (key.startsWith("$")) continue;
    const all = fd.getAll(key).map(String);
    v[key] = all.length > 1 || key === "categories" || key === "districts" ? all : all[0];
  }
  return v;
}

const fail = (fd: FormData, error: string): FormState => ({ error, values: keep(fd), attempt: Date.now() });

async function requireUser(next: string) {
  const user = await getCurrentUser();
  if (!user) redirect(`/ingresar?next=${encodeURIComponent(next)}`);
  // Antes de publicar algo, el usuario completa su perfil y acepta los términos.
  if (user.needsProfile) redirect(`/ingresar/perfil?next=${encodeURIComponent(next)}`);
  return user;
}

/**
 * Ubicación del maestro redondeada a 3 decimales (~100 m), solo si cae en el sur
 * del Perú. Así nunca se guarda su casa exacta.
 */
function approxLocation(latS: string, lngS: string): { lat: number | null; lng: number | null } {
  const lat = Number(latS), lng = Number(lngS);
  if (!latS || !lngS || !Number.isFinite(lat) || !Number.isFinite(lng)) return { lat: null, lng: null };
  if (lat < -19 || lat > -15 || lng < -73 || lng > -69) return { lat: null, lng: null };
  return { lat: Math.round(lat * 1000) / 1000, lng: Math.round(lng * 1000) / 1000 };
}

// ---------- Ofrecer mis servicios ----------
export async function saveProviderAction(_: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser("/ofrecer");

  const name = text(fd, "name");
  const phone = normalizePhone(text(fd, "phone"));
  const description = text(fd, "description");
  const price_note = text(fd, "price_note") || null;
  const categories = fd.getAll("categories").map(String).filter(isValidCategory);
  const districts = fd.getAll("districts").map(String).filter(isValidDistrict);
  const { lat, lng } = approxLocation(text(fd, "lat"), text(fd, "lng"));

  if (name.length < 2 || name.length > 80) return fail(fd, "Escribe tu nombre o el de tu negocio.");
  if (!isValidPeruCell(phone)) return fail(fd, "El celular debe tener 9 dígitos y empezar con 9.");
  if (description.length < 10 || description.length > 600)
    return fail(fd, "Describe tus servicios (entre 10 y 600 letras).");
  if (categories.length < 1 || categories.length > 3)
    return fail(fd, "Elige entre 1 y 3 rubros.");
  if (districts.length < 1) return fail(fd, "Elige al menos un distrito donde trabajas.");
  if (price_note && price_note.length > 80) return fail(fd, "El precio referencial es muy largo.");

  let id: string;
  try {
    id = await upsertProvider(user.id, { name, phone, description, categories, districts, price_note, lat, lng });
  } catch {
    return fail(fd, "No se pudo guardar. Intenta de nuevo.");
  }
  revalidatePath("/", "layout");
  const next = safeNext(text(fd, "next"));
  redirect(next !== "/" ? next : `/maestro/${id}?nuevo=1`);
}

// ---------- Calificar con estrellas ----------
export async function reviewAction(_: FormState, fd: FormData): Promise<FormState> {
  const providerId = text(fd, "provider_id");
  const user = await requireUser(`/maestro/${providerId}`);

  const rating = Number(fd.get("rating"));
  const comment = text(fd, "comment");
  const author_name = text(fd, "author_name") || user.name;

  if (!Number.isInteger(rating) || rating < 1 || rating > 5)
    return fail(fd, "Elige de 1 a 5 estrellas.");
  if (comment.length > 500) return fail(fd, "El comentario es muy largo (máx. 500 letras).");
  if (author_name.length < 2 || author_name.length > 60) return fail(fd, "Escribe tu nombre.");

  const provider = await getProvider(providerId);
  if (!provider) return fail(fd, "Este maestro ya no existe.");
  if (provider.user_id === user.id) return fail(fd, "No puedes calificarte a ti mismo.");

  try {
    await upsertReview(user.id, { provider_id: providerId, author_name, rating, comment });
  } catch {
    return fail(fd, "No se pudo guardar tu calificación.");
  }
  revalidatePath(`/maestro/${providerId}`);
  revalidatePath("/", "layout");
  return { ok: true };
}

// ---------- Pedir un servicio (estilo inDrive) ----------
export async function createRequestAction(_: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser("/pedir");

  const name = text(fd, "name");
  const phone = normalizePhone(text(fd, "phone"));
  const category = text(fd, "category");
  const district = text(fd, "district");
  const description = text(fd, "description");
  const budget = soles(fd, "budget");

  if (!isValidCategory(category)) return fail(fd, "Elige qué tipo de servicio necesitas.");
  if (description.length < 10 || description.length > 500)
    return fail(fd, "Cuéntanos qué necesitas (entre 10 y 500 letras).");
  if (!validPrice(budget)) return fail(fd, `Ofrece un precio entre S/ ${MIN_PRICE} y S/ ${MAX_PRICE}.`);
  if (!isValidDistrict(district)) return fail(fd, "Elige tu distrito.");
  if (name.length < 2 || name.length > 60) return fail(fd, "Escribe tu nombre.");
  if (!isValidPeruCell(phone)) return fail(fd, "El celular debe tener 9 dígitos y empezar con 9.");

  let id: string;
  try {
    id = await createRequest(user.id, { name, phone, category, district, description, budget });
  } catch {
    return fail(fd, "No se pudo publicar tu pedido.");
  }
  revalidatePath("/necesito");
  revalidatePath("/actividad");
  redirect(`/pedido/${id}`);
}

function refreshRequest(id: string) {
  revalidatePath(`/pedido/${id}`);
  revalidatePath("/necesito");
  revalidatePath("/actividad");
}

// ---------- Ofertar (maestro) ----------
export async function offerAction(_: FormState, fd: FormData): Promise<FormState> {
  const requestId = text(fd, "request_id");
  const user = await requireUser(`/pedido/${requestId}`);

  const price = soles(fd, "price");
  const message = text(fd, "message");
  if (!validPrice(price)) return fail(fd, `Pon un precio entre S/ ${MIN_PRICE} y S/ ${MAX_PRICE}.`);
  if (message.length > 200) return fail(fd, "El mensaje es muy largo (máx. 200 letras).");

  const [req, provider] = await Promise.all([getRequest(requestId), getProviderByUser(user.id)]);
  if (!req || req.status !== "abierto") return fail(fd, "Este pedido ya no recibe ofertas.");
  if (req.user_id === user.id) return fail(fd, "No puedes ofertar en tu propio pedido.");
  if (!provider) return fail(fd, "Primero regístrate como maestro.");

  try {
    await upsertOffer(user.id, { request_id: requestId, provider_id: provider.id, price, message });
  } catch {
    return fail(fd, "No se pudo enviar tu oferta.");
  }
  refreshRequest(requestId);
  return { ok: true };
}

export async function withdrawOfferAction(fd: FormData): Promise<void> {
  const requestId = text(fd, "request_id");
  const user = await requireUser(`/pedido/${requestId}`);
  const req = await getRequest(requestId);
  if (req?.status === "abierto") await withdrawOffer(user.id, requestId);
  refreshRequest(requestId);
}

// ---------- Elegir oferta / cerrar (dueño del pedido) ----------
export async function acceptOfferAction(fd: FormData): Promise<void> {
  const requestId = text(fd, "request_id");
  const offerId = text(fd, "offer_id");
  const user = await requireUser(`/pedido/${requestId}`);
  const offer = await getOffer(offerId);
  if (offer?.request_id === requestId) await acceptOffer(user.id, requestId, offerId);
  refreshRequest(requestId);
}

export async function reopenRequestAction(fd: FormData): Promise<void> {
  const requestId = text(fd, "request_id");
  const user = await requireUser(`/pedido/${requestId}`);
  await reopenRequest(user.id, requestId);
  refreshRequest(requestId);
}

export async function closeRequestAction(fd: FormData): Promise<void> {
  const requestId = text(fd, "request_id");
  const user = await requireUser(`/pedido/${requestId}`);
  await closeRequest(user.id, requestId);
  refreshRequest(requestId);
}
