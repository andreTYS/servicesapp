// Se ejecuta una vez al arrancar el servidor, antes de atender visitas.
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs" || !process.env.DATABASE_URL) return;
  if (process.env.NODE_ENV === "production" && (process.env.AUTH_SECRET ?? "").length < 32) {
    throw new Error("Falta AUTH_SECRET (mínimo 32 caracteres) en el .env");
  }
  const { migrate } = await import("./lib/db/migrate");
  await migrate();
}
