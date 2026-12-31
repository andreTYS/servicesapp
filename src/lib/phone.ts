import { APP_NAME } from "./config";

/** Deja solo dígitos y quita el prefijo 51 si viene incluido. */
export function normalizePhone(raw: string): string {
  let digits = raw.replace(/\D/g, "");
  if (digits.length === 11 && digits.startsWith("51")) digits = digits.slice(2);
  return digits;
}

/** Celular peruano: 9 dígitos y empieza con 9. */
export function isValidPeruCell(raw: string): boolean {
  return /^9\d{8}$/.test(normalizePhone(raw));
}

export function formatPhone(raw: string): string {
  const d = normalizePhone(raw);
  return d.length === 9 ? `${d.slice(0, 3)} ${d.slice(3, 6)} ${d.slice(6)}` : d;
}

export function whatsappLink(raw: string, message: string): string {
  return `https://wa.me/51${normalizePhone(raw)}?text=${encodeURIComponent(message)}`;
}

export function whatsappToProvider(phone: string, providerName: string) {
  return whatsappLink(
    phone,
    `Hola ${providerName}, te encontré en ${APP_NAME}. Quisiera consultarte por un servicio.`,
  );
}

/** El vecino escribe al maestro que eligió. */
export function whatsappToChosenProvider(phone: string, providerName: string, what: string, price: number) {
  return whatsappLink(
    phone,
    `Hola ${providerName}, acepté tu oferta de S/ ${price} en ${APP_NAME} para: "${what.slice(0, 80)}". ¿Coordinamos?`,
  );
}

/** El maestro elegido escribe al vecino. */
export function whatsappToRequester(phone: string, requesterName: string, what: string, price: number) {
  return whatsappLink(
    phone,
    `Hola ${requesterName}, soy el maestro que elegiste en ${APP_NAME} para: "${what.slice(0, 80)}" (S/ ${price}). ¿A qué hora te queda bien?`,
  );
}
