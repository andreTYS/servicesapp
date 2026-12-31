import { readFile } from "node:fs/promises";
import path from "node:path";
import { db } from "./index";

/**
 * Crea o actualiza las tablas al arrancar el servidor (el esquema es idempotente).
 * Reintenta mientras Postgres termina de iniciar.
 */
export async function migrate() {
  const file = path.join(process.cwd(), "db", "schema.sql");
  const schema = await readFile(file, "utf8");
  for (let i = 1; ; i++) {
    try {
      await db().begin(async (tx) => {
        await tx`select pg_advisory_xact_lock(727274)`; // una sola migración a la vez
        await tx.unsafe(schema);
      });
      console.log("[db] esquema al día");
      return;
    } catch (e) {
      const code = (e as { code?: string }).code;
      const notReady = code === "ECONNREFUSED" || code === "ENOTFOUND" || code === "57P03";
      if (!notReady || i >= 15) throw e;
      console.log(`[db] esperando a Postgres (intento ${i})…`);
      await new Promise((r) => setTimeout(r, 2000));
    }
  }
}
