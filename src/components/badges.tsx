import { Award, BadgeCheck, Briefcase, Sparkles, Zap, type LucideIcon } from "lucide-react";
import type { Badge, BadgeGoal, BadgeId } from "@/lib/badges";

const LOOK: Record<BadgeId, { Icon: LucideIcon; cls: string }> = {
  trabajos: { Icon: Briefcase, cls: "bg-orange-50 text-orange-700" },
  calificado: { Icon: Award, cls: "bg-amber-50 text-amber-700" },
  rapido: { Icon: Zap, cls: "bg-blue-50 text-blue-700" },
  nuevo: { Icon: Sparkles, cls: "bg-slate-100 text-slate-600" },
  verificado: { Icon: BadgeCheck, cls: "bg-green-50 text-green-700" },
};

/** Fila de insignias chicas (tarjeta del maestro). */
export function BadgeChips({ badges, max = 3 }: { badges: Badge[]; max?: number }) {
  if (!badges.length) return null;
  return (
    <ul className="mt-1 flex flex-wrap gap-1" aria-label="Insignias">
      {badges.slice(0, max).map((b) => {
        const { Icon, cls } = LOOK[b.id];
        return (
          <li key={b.id} title={b.detail} className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold ${cls}`}>
            <Icon className="h-3 w-3" aria-hidden /> {b.label}
          </li>
        );
      })}
    </ul>
  );
}

/** Insignias con su explicación (perfil del maestro). */
export function BadgeList({ badges }: { badges: Badge[] }) {
  if (!badges.length) return null;
  return (
    <ul className="mt-4 grid gap-2 sm:grid-cols-2">
      {badges.map((b) => {
        const { Icon, cls } = LOOK[b.id];
        return (
          <li key={b.id} className="flex items-start gap-3 rounded-2xl border border-slate-100 p-3">
            <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${cls}`}>
              <Icon className="h-5 w-5" aria-hidden />
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-bold">{b.label}</span>
              <span className="block text-xs text-slate-500">{b.detail}</span>
            </span>
          </li>
        );
      })}
    </ul>
  );
}

/** Metas del maestro: qué insignias tiene y cuánto le falta (solo lo ve él). */
export function BadgeGoals({ goals }: { goals: BadgeGoal[] }) {
  return (
    <ul className="space-y-3">
      {goals.map((g) => {
        const { Icon, cls } = LOOK[g.id];
        return (
          <li key={g.id} className="flex items-start gap-3">
            <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${g.done ? cls : "bg-slate-100 text-slate-400"}`}>
              <Icon className="h-5 w-5" aria-hidden />
            </span>
            <div className="min-w-0 flex-1">
              <p className="flex items-center justify-between gap-2 text-sm font-bold">
                {g.label}
                {g.done && <span className="rounded-full bg-green-50 px-2 py-0.5 text-xs font-semibold text-green-700">Lograda</span>}
              </p>
              <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-100" aria-hidden>
                <div className="h-full rounded-full bg-orange-500" style={{ width: `${Math.round(Math.min(1, g.progress) * 100)}%` }} />
              </div>
              <p className="mt-1 text-xs text-slate-500">{g.hint}</p>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
