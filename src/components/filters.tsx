import { CATEGORIES, DISTRICTS } from "@/lib/config";

/** Formulario GET sencillo: funciona aunque el celular cargue lento o sin JavaScript. */
export function Filters({
  action,
  category,
  district,
  q,
  showSearch = true,
}: {
  action: string;
  category?: string;
  district?: string;
  q?: string;
  showSearch?: boolean;
}) {
  return (
    <form action={action} className={`grid gap-2 rounded-2xl bg-white p-3 shadow-sm ${showSearch ? "sm:grid-cols-[1fr_1fr_1fr_auto]" : "sm:grid-cols-[1fr_1fr_auto]"}`}>
      {showSearch && (
        <input
          name="q"
          defaultValue={q}
          placeholder="¿Qué buscas? ej. terma, fuga…"
          className="input"
        />
      )}
      <select name="categoria" defaultValue={category ?? ""} className="input">
        <option value="">Todos los rubros</option>
        {CATEGORIES.map((c) => (
          <option key={c.slug} value={c.slug}>
            {c.icon} {c.name}
          </option>
        ))}
      </select>
      <select name="distrito" defaultValue={district ?? ""} className="input">
        <option value="">Todos los distritos</option>
        {DISTRICTS.map((d) => (
          <option key={d} value={d}>
            {d}
          </option>
        ))}
      </select>
      <button className="btn-primary">Buscar</button>
    </form>
  );
}
