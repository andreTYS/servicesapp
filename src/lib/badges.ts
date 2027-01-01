import type { Provider } from "./types";

// Insignias de los maestros: se calculan con datos reales de la app (nadie las
// compra ni las pone a mano). Sirven para que el vecino confíe y para que el
// maestro tenga metas que desbloquear.

export type BadgeId = "verificado" | "calificado" | "trabajos" | "rapido" | "nuevo";

export type Badge = {
  id: BadgeId;
  label: string;
  /** Qué significa, para el vecino. */
  detail: string;
};

/** Niveles de "veces contratado": cada uno es un logro. */
export const JOB_LEVELS = [1, 5, 10, 25, 50] as const;
export const TOP_RATING = { avg: 4.5, count: 3 } as const;
export const FAST = { minutes: 60, offers: 3 } as const;
const NEW_DAYS = 30;

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export function avgResponseMinutes(p: Provider): number | null {
  return p.offers_count > 0 ? Math.round(p.response_minutes_total / p.offers_count) : null;
}

export function jobLevel(jobs: number): number {
  return [...JOB_LEVELS].reverse().find((n) => jobs >= n) ?? 0;
}

export function providerBadges(p: Provider, now = Date.now()): Badge[] {
  const out: Badge[] = [];
  const level = jobLevel(p.jobs_count);
  if (level > 0) {
    out.push({
      id: "trabajos",
      label: level === 1 ? plural(p.jobs_count, "trabajo", "trabajos") : `${level}+ trabajos`,
      detail: `Lo eligieron en ${plural(p.jobs_count, "pedido", "pedidos")} de la app.`,
    });
  }
  if (p.rating_avg >= TOP_RATING.avg && p.rating_count >= TOP_RATING.count) {
    out.push({
      id: "calificado",
      label: "Muy bien calificado",
      detail: `${p.rating_avg.toFixed(1)} estrellas en ${p.rating_count} opiniones.`,
    });
  }
  const avg = avgResponseMinutes(p);
  if (avg != null && avg <= FAST.minutes && p.offers_count >= FAST.offers) {
    out.push({
      id: "rapido",
      label: "Responde rápido",
      detail: `Oferta en ${avg < 1 ? "menos de 1 minuto" : plural(avg, "minuto", "minutos")} en promedio.`,
    });
  }
  if (p.jobs_count === 0 && now - Date.parse(p.created_at) < NEW_DAYS * 86_400_000) {
    out.push({ id: "nuevo", label: "Nuevo", detail: "Se unió a la app hace poco." });
  }
  if (p.user_id) {
    out.push({ id: "verificado", label: "Celular verificado", detail: "Entró con un código enviado a su WhatsApp." });
  }
  return out;
}

/** Lo que le falta al maestro para su próxima insignia (se lo mostramos solo a él). */
export type BadgeGoal = { id: BadgeId; label: string; done: boolean; hint: string; progress: number };

export function badgeGoals(p: Provider): BadgeGoal[] {
  const nextLevel = JOB_LEVELS.find((n) => p.jobs_count < n);
  const level = jobLevel(p.jobs_count);
  const avg = avgResponseMinutes(p);
  const fastDone = avg != null && avg <= FAST.minutes && p.offers_count >= FAST.offers;
  const topDone = p.rating_avg >= TOP_RATING.avg && p.rating_count >= TOP_RATING.count;

  return [
    {
      id: "trabajos",
      label: nextLevel ? (nextLevel === 1 ? "Primer trabajo" : `${nextLevel}+ trabajos`) : `${level}+ trabajos`,
      done: !nextLevel,
      hint: nextLevel
        ? `Te ${nextLevel - p.jobs_count === 1 ? "falta" : "faltan"} ${plural(nextLevel - p.jobs_count, "trabajo", "trabajos")} por la app.`
        : "¡Llegaste al nivel más alto!",
      progress: nextLevel ? p.jobs_count / nextLevel : 1,
    },
    {
      id: "calificado",
      label: "Muy bien calificado",
      done: topDone,
      hint: topDone
        ? `${p.rating_avg.toFixed(1)} estrellas en ${p.rating_count} opiniones.`
        : p.rating_count < TOP_RATING.count
          ? `Pide a tus clientes que te califiquen: ${p.rating_count} de ${TOP_RATING.count} opiniones, con promedio de ${TOP_RATING.avg} o más.`
          : `Sube tu promedio a ${TOP_RATING.avg} (hoy ${p.rating_avg.toFixed(1)}).`,
      progress: topDone ? 1 : Math.min(p.rating_count / TOP_RATING.count, p.rating_avg / TOP_RATING.avg),
    },
    {
      id: "rapido",
      label: "Responde rápido",
      done: fastDone,
      hint: fastDone
        ? `Ofertas en ${avg} min en promedio.`
        : p.offers_count < FAST.offers
          ? `Haz ${plural(FAST.offers - p.offers_count, "oferta más", "ofertas más")}, en menos de ${FAST.minutes} min desde que sale el pedido.`
          : `Tu promedio es ${avg} min; baja a ${FAST.minutes} min ofertando apenas salga el pedido.`,
      progress: fastDone ? 1 : avg == null ? 0 : Math.min(p.offers_count / FAST.offers, FAST.minutes / Math.max(avg, 1)),
    },
  ];
}
