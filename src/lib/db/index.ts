// Conexión a Postgres. Sin "server-only" porque también la usa instrumentation.ts.
import postgres from "postgres";

type Sql = postgres.Sql<Record<string, unknown>>;
const g = globalThis as { __servimoqueguaSql?: Sql };

/** Cliente único (se reutiliza entre recargas en desarrollo). */
export function db(): Sql {
  g.__servimoqueguaSql ??= postgres(process.env.DATABASE_URL!, {
    max: 10,
    idle_timeout: 30,
    connect_timeout: 10,
    onnotice: () => {},
    types: {
      // Fechas como texto ISO, igual que en el modo demo y en los tipos de la app.
      tstz: {
        to: 1184,
        from: [1184],
        serialize: (x: Date | string) => (x instanceof Date ? x.toISOString() : x),
        parse: (x: string) => new Date(x).toISOString(),
      },
    },
  }) as unknown as Sql;
  return g.__servimoqueguaSql;
}

export type Tx = postgres.TransactionSql<Record<string, unknown>>;

/**
 * Ejecuta consultas "como" un usuario: las reglas de seguridad de la base de datos
 * (RLS, ver db/schema.sql) leen ese id con auth.uid(). null = visitante sin sesión.
 */
export function asUser<T>(userId: string | null, fn: (tx: Tx) => Promise<T>): Promise<T> {
  return db().begin(async (tx) => {
    await tx`select set_config('app.user_id', ${userId ?? ""}, true)`;
    return fn(tx);
  }) as Promise<T>;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isUuid = (s: string) => UUID.test(s);

/** Convierte el resultado de postgres (RowList) en un arreglo normal. */
export const rows = <T>(r: readonly unknown[]) => Array.from(r) as T[];
