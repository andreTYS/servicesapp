/**
 * Sin DATABASE_URL la app funciona en "modo demo": datos de ejemplo en memoria
 * y un usuario de prueba fijo. Útil para mirar la app sin instalar nada.
 * Ojo: se lee al arrancar el servidor, no al compilar. Úsalo solo dentro de
 * componentes dinámicos (después de cookies(), connection(), etc.).
 */
export const isDemoMode = !process.env.DATABASE_URL;
