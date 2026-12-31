import "server-only";

// Envío de mensajes por WhatsApp con Evolution API (https://doc.evolution-api.com).
// Mientras no esté configurado, en desarrollo el código se muestra en pantalla.

const BASE = (process.env.EVOLUTION_API_URL ?? "").replace(/\/+$/, "");
const KEY = process.env.EVOLUTION_API_KEY ?? "";
const INSTANCE = process.env.EVOLUTION_INSTANCE ?? "";

export const whatsappConfigured = Boolean(BASE && KEY && INSTANCE);

/**
 * Modo prueba: sin WhatsApp configurado, el código aparece en la pantalla.
 * Siempre en desarrollo; en producción solo con OTP_DEV_MODE=1 (¡cualquiera
 * podría entrar con cualquier número! úsalo solo para probar).
 */
export const otpDevMode =
  !whatsappConfigured && (process.env.NODE_ENV !== "production" || process.env.OTP_DEV_MODE === "1");

export type SendResult = { ok: true; dev?: true } | { ok: false };

/** Envía un texto a un celular peruano de 9 dígitos. */
export async function sendWhatsApp(phone: string, text: string): Promise<SendResult> {
  if (!whatsappConfigured) {
    if (otpDevMode) return { ok: true, dev: true };
    console.error("[whatsapp] Falta configurar EVOLUTION_API_URL, EVOLUTION_API_KEY y EVOLUTION_INSTANCE");
    return { ok: false };
  }
  try {
    const res = await fetch(`${BASE}/message/sendText/${encodeURIComponent(INSTANCE)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", apikey: KEY },
      body: JSON.stringify({ number: `51${phone}`, text }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) {
      console.error("[whatsapp] Evolution API respondió", res.status, (await res.text()).slice(0, 300));
      return { ok: false };
    }
    return { ok: true };
  } catch (e) {
    console.error("[whatsapp] no se pudo conectar con Evolution API:", (e as Error).message);
    return { ok: false };
  }
}
