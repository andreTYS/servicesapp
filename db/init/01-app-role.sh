#!/bin/sh
# Lo ejecuta Postgres solo la primera vez (con el volumen vacío).
# Crea el usuario de la app SIN permisos de superusuario: así las reglas de
# seguridad (RLS) se aplican también a la app.
set -e
psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" <<SQL
create role servimoquegua_app login password '${APP_DB_PASSWORD}';
alter database "${POSTGRES_DB}" owner to servimoquegua_app;
alter schema public owner to servimoquegua_app;
SQL
