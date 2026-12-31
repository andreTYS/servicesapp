# ServiMoquegua

App para servicios del día a día en Moquegua, al estilo **inDrive**: el vecino cuenta qué
necesita (gasfitero, electricista, albañil…) y **cuánto ofrece pagar**; los maestros de la zona
**aceptan ese precio o proponen otro**, y el vecino elige con quién trabajar mirando sus
**estrellas**. Se instala en el celular como app (**PWA**), sin Play Store.

<p align="center">
  <img src="docs/capturas/app/1-inicio.png" width="200" alt="Inicio">
  <img src="docs/capturas/app/2b-ofrece-tu-precio.png" width="200" alt="Ofrece tu precio">
  <img src="docs/capturas/app/3-ofertas.png" width="200" alt="Ofertas de maestros">
  <img src="docs/capturas/app/6-elegido.png" width="200" alt="Maestro elegido">
</p>

<p align="center">
  <img src="docs/capturas/escritorio/1-inicio.png" width="700" alt="Inicio en computadora">
</p>

## Cómo funciona

1. **El vecino pide**: elige el rubro, describe el problema, pone su distrito y **ofrece un precio** (ej. S/ 60).
2. **Los maestros ofertan**: en *Trabajos* ven los pedidos abiertos. Tocan **Aceptar por S/ 60** o proponen otro monto (S/ 70, S/ 80…) con un mensaje.
3. **El vecino elige**: ve las ofertas en vivo, cada una con el precio, la diferencia con lo que ofreció y las estrellas del maestro.
4. **Se conectan**: recién al elegir, cada uno ve el WhatsApp y el teléfono del otro.
5. **Califica**: al marcar *Trabajo terminado*, la app invita a dejar estrellas al maestro.

| Para el vecino | Para el maestro |
|---|---|
| Pide un servicio y ofrece su precio | Crea su perfil gratis: rubros, distritos, precio referencial |
| Recibe ofertas que se actualizan solas | Ve los trabajos disponibles por rubro y distrito |
| Elige por precio y estrellas | Acepta el precio del vecino o contraoferta |
| Si el maestro no llega, elige a otro | Puede cambiar o retirar su oferta mientras el pedido siga abierto |
| También puede buscar maestros y escribirles directo | Sube en los resultados mientras más estrellas tenga |

- **Privacidad**: el celular del vecino solo lo ve el maestro que eligió. Cada maestro ve su propia oferta, no las de la competencia. Lo garantizan las reglas RLS de la base de datos, no solo la interfaz.
- Para pedir, ofertar y calificar hay que ingresar con un **código que llega por WhatsApp**. Sin contraseñas ni correo, y así cada número queda verificado.
- Cada persona deja **una sola reseña por maestro**, y nadie puede calificarse a sí mismo.
- Los pedidos abiertos se ocultan solos a los 30 días.

### App en el celular (PWA)

- En **Android/Chrome** aparece el botón **Instalar** en el inicio. En **iPhone** se explica cómo: *Compartir → Agregar a inicio*.
- Abre a pantalla completa, con barra de pestañas abajo (Inicio, Maestros, **Pedir**, Trabajos, Actividad) y su propio ícono.
- Sin internet muestra un aviso amable en vez del error del navegador.
- Accesos directos al mantener presionado el ícono: *Pedir un servicio*, *Trabajos*, *Mi actividad*.

Los rubros, los distritos y el nombre de la app se cambian en `src/lib/config.ts`.

## Probarla en tu computadora (modo demo)

Necesitas tener instalado [Node.js](https://nodejs.org) 20 o una versión más nueva.

```bash
npm install
```

```bash
npm run dev
```

Abre http://localhost:3000. Sin base de datos, la app arranca en **modo demo**: usa
datos de ejemplo (con nombres y números ficticios) y lo que agregues se borra al reiniciarla.

Para probar con la base de datos real en tu computadora, levanta Postgres con Docker y crea un `.env.local` con
`DATABASE_URL=postgres://...`. En desarrollo, el código de ingreso aparece en pantalla (no hace falta WhatsApp).

## Ponerla en línea (VPS con Docker)

Todo corre en tu VPS, en un solo `docker-compose.yml`:

| Contenedor | Qué hace |
|---|---|
| `servimoquegua-web` | La app (Next.js). Traefik la publica con HTTPS en `servicios.moqueguasoft.com` |
| `servimoquegua-db` | Postgres 17. Solo en una red interna: no se expone a internet |
| `servimoquegua-backup` | Respaldo diario de la base de datos en `./backups` (guarda los últimos 14 días) |

La app crea y actualiza las tablas sola al arrancar ([`db/schema.sql`](db/schema.sql)). Se conecta con un
usuario **sin permisos de superusuario**, así que las reglas de seguridad (RLS) también la controlan a ella.

### 1. Primera vez

```bash
git clone https://github.com/andreTYS/servicesapp.git
```

```bash
cd servicesapp
```

```bash
cp .env.example .env
```

Genera tres contraseñas (corre este comando tres veces) y pégalas en `POSTGRES_PASSWORD`, `APP_DB_PASSWORD` y `AUTH_SECRET` del `.env`:

```bash
openssl rand -hex 32
```

`DOMAIN` ya viene con `servicios.moqueguasoft.com`, que apunta a la IP del VPS.

```bash
docker compose up -d --build
```

En uno o dos minutos queda en `https://servicios.moqueguasoft.com`.

### 2. WhatsApp (códigos de ingreso)

Los códigos se envían con [Evolution API](https://doc.evolution-api.com) desde un número de **WhatsApp Business** dedicado a la app
(un chip aparte, no tu número personal). Completa en `.env`:

```
EVOLUTION_API_URL=https://tu-evolution-api
EVOLUTION_API_KEY=tu-clave
EVOLUTION_INSTANCE=nombre-de-la-instancia
```

y reinicia con `docker compose up -d`. **Mientras no esté configurado, nadie puede ingresar en producción**
(la app se puede mirar, pero no publicar). Para probar sin WhatsApp existe `OTP_DEV_MODE=1`, que muestra el
código en pantalla: no lo uses con la app abierta al público, porque cualquiera podría entrar con cualquier número.

### Actualizar

```bash
git pull
```

```bash
docker compose up -d --build
```

### Respaldos

Cada día queda un archivo en `./backups/servimoquegua-AAAA-MM-DD.sql.gz`. Para restaurar uno:

```bash
gunzip -c backups/servimoquegua-2027-01-15.sql.gz | docker exec -i servimoquegua-db psql -U postgres -d servimoquegua
```

Copia de vez en cuando la carpeta `backups` fuera del VPS (a tu PC o a Google Drive): si el VPS se pierde, se pierden también los respaldos que están adentro.

### Seguridad del ingreso

- El código tiene 6 dígitos, vence en 5 minutos y permite 5 intentos. Después hay que pedir otro.
- Máximo 1 código por minuto y 5 por hora por número, y 20 por hora por IP.
- La base de datos guarda solo huellas cifradas de los códigos y de las sesiones: si alguien la copia, no puede usarlas para entrar.
- La sesión dura 60 días, en una cookie que JavaScript no puede leer.

## Estructura

```
src/
  app/
    page.tsx               Inicio: "¿Qué necesitas hoy?", rubros y mejor calificados
    pedir/                 Pedir un servicio y ofrecer un precio
    pedido/[id]/           Detalle del pedido: ofertas, elegir, contacto, terminar
    necesito/              Trabajos disponibles (para maestros)
    actividad/             Mis pedidos y mis ofertas
    buscar/                Buscar maestros
    maestro/[id]/          Perfil del maestro, WhatsApp, estrellas y reseñas
    ofrecer/               Registrarse o editar perfil de maestro
    ingresar/              Ingreso con código por WhatsApp y nombre
    manifest.ts            Manifiesto de la PWA (nombre, íconos, accesos directos)
    actions.ts             Pedidos, ofertas, perfil y reseñas (con validaciones)
  components/
    bottom-nav.tsx         Barra de pestañas inferior en celular
    install-prompt.tsx     Aviso "Instala la app"
  lib/
    config.ts              Nombre, rubros y distritos
    data.ts                Lectura y escritura (Postgres, o memoria en modo demo)
    auth.ts, otp.ts        Sesiones y códigos de ingreso
    whatsapp.ts            Envío de mensajes con Evolution API
    db/                    Conexión a Postgres y migración al arrancar
    demo-store.ts          Datos de ejemplo
public/
  sw.js, offline.html      Service worker y página sin conexión
  icons/                   Íconos de la app
db/schema.sql              Tablas y reglas de seguridad (RLS)
db/init/                   Crea el usuario de la app en Postgres (primera vez)
Dockerfile                 Imagen de producción (Next.js standalone)
docker-compose.yml         App + Postgres + respaldo diario, detrás de Traefik
```

## Ideas para después

- Avisos por WhatsApp: nueva oferta para el vecino, nuevo trabajo en su zona para el maestro
- Foto de perfil y fotos de trabajos realizados
- Insignia de "verificado" (DNI o RUC revisado por el administrador)
- Perfil destacado pagado con Yape o Plin
- Panel de administración para moderar reseñas y pedidos
- Notificaciones push: avisar al maestro de un pedido nuevo en su rubro y al vecino de cada oferta
- Tiempo límite para ofertar (ej. 15 minutos) en pedidos urgentes
