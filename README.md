# ServiMoquegua

App web para servicios del día a día en Moquegua: los vecinos encuentran **gasfiteros, electricistas,
albañiles, carpinteros…**, les escriben por **WhatsApp** y los **califican con estrellas**.
La app solo hace de intermediaria: el precio y el trabajo se acuerdan entre ellos.

<p align="center">
  <img src="docs/capturas/escritorio/1-inicio.png" width="700" alt="Inicio en computadora">
</p>

<p align="center">
  <img src="docs/capturas/inicio.png" width="230" alt="Inicio">
  <img src="docs/capturas/perfil-maestro.png" width="230" alt="Perfil de maestro">
  <img src="docs/capturas/pedidos.png" width="230" alt="Pedidos">
</p>

## Qué hace

| Para el vecino | Para el maestro |
|---|---|
| Busca por rubro, distrito o palabra ("terma", "fuga") | Crea su perfil gratis: rubros, distritos, precio referencial |
| Ve a los maestros ordenados por estrellas | Aparece más arriba mientras mejores calificaciones tenga |
| Escribe por WhatsApp o llama con un toque | Ve los **pedidos** de su zona y ofrece su ayuda por WhatsApp |
| Publica un pedido: "Necesito gasfitero en Samegua" | Comparte el enlace de su perfil para juntar reseñas |
| Califica de 1 a 5 estrellas con comentario | No puede calificarse a sí mismo |

- Para publicar y calificar hay que ingresar (con Google o con un enlace al correo). Así se evitan estrellas falsas.
- Cada persona puede dejar **una sola reseña por maestro**; si vuelve a calificar, se reemplaza la anterior.
- Los pedidos se ocultan solos a los 30 días, o cuando el vecino los cierra.

Los rubros, los distritos y el nombre de la app se cambian en `src/lib/config.ts`.

## Probarla en tu computadora (modo demo)

Necesitas tener instalado [Node.js](https://nodejs.org) 20 o una versión más nueva.

```bash
npm install
```

```bash
npm run dev
```

Abre http://localhost:3000. Si no configuraste Supabase, la app arranca en **modo demo**: usa
datos de ejemplo (con nombres y números ficticios) y lo que agregues se borra al reiniciarla.

## Ponerla en línea

### 1. Base de datos: Supabase

1. Crea un proyecto en https://supabase.com. Para la región, elige **São Paulo**, que es la más cercana al Perú.
2. Entra a **SQL Editor → New query**, pega el contenido de [`supabase/schema.sql`](supabase/schema.sql) y presiona **Run**.
3. En **Project Settings → API**, copia la *Project URL* y la *publishable key* (o *anon key*).
4. Copia el archivo `.env.example` con el nombre `.env.local` y pega ahí esos dos valores.

### 2. Inicio de sesión

- **Por correo** funciona sin configurar nada más.
- **Con Google**: en Supabase, ve a **Authentication → Providers → Google** y sigue los pasos (necesitas crear unas credenciales en Google Cloud).
- En **Authentication → URL Configuration**, pon tu dominio en *Site URL* y agrega
  `https://TU-DOMINIO/auth/callback` en *Redirect URLs*. Para probar en tu computadora, agrega también `http://localhost:3000/auth/callback`.

### 3. Publicar en tu VPS con Docker

Necesitas Docker y Docker Compose en el VPS.

```bash
git clone https://github.com/andreTYS/servicesapp.git
```

```bash
cd servicesapp
```

```bash
cp .env.example .env
```

Edita `.env` y completa las claves de Supabase y tu dominio en `DOMAIN`. Luego elige **una** de estas dos opciones.

**a) Con HTTPS automático (Caddy).** Úsala si los puertos 80 y 443 del VPS están libres y tu dominio ya apunta a la IP del VPS:

```bash
docker compose --profile https up -d --build
```

**b) Solo la app, en el puerto 3000.** Úsala si ya tienes Nginx u otro proxy en el VPS:

```bash
docker compose up -d --build
```

En ese caso, apunta tu proxy a `http://127.0.0.1:3000`. Para que el puerto no quede abierto a internet, cambia la línea de `ports` en `docker-compose.yml` a `"127.0.0.1:3000:3000"`.

Para actualizar después de hacer cambios:

```bash
git pull
```

```bash
docker compose up -d --build
```

Si cambias las claves de Supabase en `.env`, vuelve a compilar con `--build`: las variables `NEXT_PUBLIC_*` quedan grabadas dentro de la imagen al compilar.

## Estructura

```
src/
  app/
    page.tsx               Inicio: buscador, rubros y mejor calificados
    buscar/                Resultados filtrados
    maestro/[id]/          Perfil del maestro, WhatsApp, estrellas y reseñas
    ofrecer/               Formulario "Ofrecer mis servicios"
    necesito/              Pedidos de vecinos y formulario para publicar uno
    ingresar/, auth/       Inicio de sesión con Supabase
    actions.ts             Guardar perfil, reseña y pedido (con validaciones)
  lib/
    config.ts              Nombre, rubros y distritos
    data.ts                Lectura y escritura (Supabase, o memoria en modo demo)
    demo-store.ts          Datos de ejemplo
supabase/schema.sql        Tablas y reglas de seguridad (RLS)
Dockerfile                 Imagen de producción (Next.js standalone)
docker-compose.yml         App + Caddy opcional para HTTPS
```

## Ideas para después

- Foto de perfil y fotos de trabajos realizados (Supabase Storage)
- Insignia de "verificado" (DNI o RUC revisado por el administrador)
- Perfil destacado pagado con Yape o Plin
- Panel de administración para moderar reseñas y pedidos
- Avisar a los maestros por WhatsApp cuando haya un pedido nuevo en su rubro
- Instalarla como app en el celular (PWA)
