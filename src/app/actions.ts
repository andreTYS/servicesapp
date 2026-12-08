"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { isValidCategory, isValidDistrict } from "@/lib/config";
import {
  closeRequest,
  createRequest,
  getProvider,
  upsertProvider,
  upsertReview,
} from "@/lib/data";
import { isValidPeruCell, normalizePhone } from "@/lib/phone";

export type FormState = {
  error?: string;
  ok?: boolean;
  /** Lo que escribió el usuario, para no borrarle el formulario si hay un error. */
  values?: Record<string, string | string[]>;
  /** Cambia en cada intento fallido para volver a montar el formulario con `values`. */
  attempt?: number;
};

const text = (fd: FormData, key: string) => String(fd.get(key) ?? "").trim();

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
  return user;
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
    id = await upsertProvider(user.id, { name, phone, description, categories, districts, price_note });
  } catch {
    return fail(fd, "No se pudo guardar. Intenta de nuevo.");
  }
  revalidatePath("/", "layout");
  redirect(`/maestro/${id}?nuevo=1`);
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

// ---------- Necesito un servicio ----------
export async function createRequestAction(_: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser("/necesito");

  const name = text(fd, "name");
  const phone = normalizePhone(text(fd, "phone"));
  const category = text(fd, "category");
  const district = text(fd, "district");
  const description = text(fd, "description");

  if (name.length < 2 || name.length > 60) return fail(fd, "Escribe tu nombre.");
  if (!isValidPeruCell(phone)) return fail(fd, "El celular debe tener 9 dígitos y empezar con 9.");
  if (!isValidCategory(category)) return fail(fd, "Elige qué tipo de servicio necesitas.");
  if (!isValidDistrict(district)) return fail(fd, "Elige tu distrito.");
  if (description.length < 10 || description.length > 500)
    return fail(fd, "Cuéntanos qué necesitas (entre 10 y 500 letras).");

  try {
    await createRequest(user.id, { name, phone, category, district, description });
  } catch {
    return fail(fd, "No se pudo publicar tu pedido.");
  }
  revalidatePath("/necesito");
  return { ok: true };
}

export async function closeRequestAction(fd: FormData): Promise<void> {
  const user = await requireUser("/necesito");
  await closeRequest(user.id, text(fd, "id"));
  revalidatePath("/necesito");
}
