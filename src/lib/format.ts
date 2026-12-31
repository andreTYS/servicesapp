export const soles = (n: number) => `S/ ${n.toLocaleString("es-PE")}`;

export function timeAgo(iso: string) {
  const mins = Math.floor((Date.now() - new Date(iso).getTime()) / 60_000);
  if (mins < 60) return `hace ${Math.max(mins, 1)} min`;
  const h = Math.floor(mins / 60);
  if (h < 24) return `hace ${h} h`;
  const d = Math.floor(h / 24);
  return `hace ${d} día${d > 1 ? "s" : ""}`;
}

/** Montos sugeridos para contraofertar, redondeados a 5 soles. */
export function counterSuggestions(budget: number): number[] {
  const r5 = (n: number) => Math.max(5, Math.round(n / 5) * 5);
  return [...new Set([r5(budget * 1.15), r5(budget * 1.3), r5(budget * 1.5)])].filter((n) => n > budget);
}
