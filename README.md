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
- Para pedir, ofertar y calificar hay que ingresar (con Google o con un enlace al correo).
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

Abre http://localhost:3000. Si no configuraste Supabase, la app arranca en **modo demo**: usa
datos de ejemplo (con nombres y números ficticios) y lo que agregues se borra al reiniciarla.

## Ponerla en línea

### 1. Base de datos: Supabase

1. Crea un proyecto en https://supabase.com. Para la región, elige **São Paulo**, que es la más cercana al Perú.
2. Entra a **SQL Editor → New query**, pega el contenido de [`supabase/schema.sql`](supabase/schema.sql) y presiona **Run**. Se puede volver a correr sin perder datos.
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

Edita `.env` y completa las claves de Supabase. `DOMAIN` ya viene con `servicios.moqueguasoft.com`, que apunta a la IP del VPS.

La app se publica detrás de **Traefik**, igual que los demás sitios del VPS: se une a la red `traefik-network` y Traefik le saca el certificado HTTPS con Let's Encrypt. No abre ningún puerto propio.

```bash
docker compose up -d --build
```

En uno o dos minutos queda en `https://servicios.moqueguasoft.com`.

Para probarla sin Traefik (en tu computadora, por ejemplo):

```bash
docker build -t servimoquegua . && docker run --rm -p 3000:3000 servimoquegua
```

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
    page.tsx               Inicio: "¿Qué necesitas hoy?", rubros y mejor calificados
    pedir/                 Pedir un servicio y ofrecer un precio
    pedido/[id]/           Detalle del pedido: ofertas, elegir, contacto, terminar
    necesito/              Trabajos disponibles (para maestros)
    actividad/             Mis pedidos y mis ofertas
    buscar/                Buscar maestros
    maestro/[id]/          Perfil del maestro, WhatsApp, estrellas y reseñas
    ofrecer/               Registrarse o editar perfil de maestro
    ingresar/, auth/       Inicio de sesión con Supabase
    manifest.ts            Manifiesto de la PWA (nombre, íconos, accesos directos)
    actions.ts             Pedidos, ofertas, perfil y reseñas (con validaciones)
  components/
    bottom-nav.tsx         Barra de pestañas inferior en celular
    install-prompt.tsx     Aviso "Instala la app"
  lib/
    config.ts              Nombre, rubros y distritos
    data.ts                Lectura y escritura (Supabase, o memoria en modo demo)
    demo-store.ts          Datos de ejemplo
public/
  sw.js, offline.html      Service worker y página sin conexión
  icons/                   Íconos de la app
supabase/schema.sql        Tablas y reglas de seguridad (RLS)
Dockerfile                 Imagen de producción (Next.js standalone)
docker-compose.yml         App detrás de Traefik (HTTPS automático)
```

## Ideas para después

- Foto de perfil y fotos de trabajos realizados (Supabase Storage)
- Insignia de "verificado" (DNI o RUC revisado por el administrador)
- Perfil destacado pagado con Yape o Plin
- Panel de administración para moderar reseñas y pedidos
- Notificaciones push: avisar al maestro de un pedido nuevo en su rubro y al vecino de cada oferta
- Tiempo límite para ofertar (ej. 15 minutos) en pedidos urgentes
