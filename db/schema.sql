-- Esquema de ServiMoquegua para Postgres 17 (en el VPS, junto a la app).
-- La app lo aplica sola al arrancar (src/lib/db/migrate.ts). Se puede ejecutar
-- varias veces: no borra datos.

-- ========== Usuarios, sesiones y códigos de WhatsApp ==========
create schema if not exists auth;

create table if not exists auth.users (
  id            uuid primary key default gen_random_uuid(),
  phone         text not null unique check (phone ~ '^9[0-9]{8}$'),
  name          text check (char_length(name) between 2 and 60),
  created_at    timestamptz not null default now(),
  last_login_at timestamptz
);
-- Cómo usa la app (se elige al entrar la primera vez; se puede cambiar) y qué
-- versión de los términos aceptó. Si los términos cambian, se vuelven a pedir.
alter table auth.users add column if not exists role text check (role in ('cliente', 'maestro'));
alter table auth.users add column if not exists terms_version text;
alter table auth.users add column if not exists terms_accepted_at timestamptz;

-- Se guarda solo el hash del token de la cookie: si alguien copia la base de
-- datos, no puede usar las sesiones.
create table if not exists auth.sessions (
  token_hash text primary key,
  user_id    uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null
);
create index if not exists sessions_user_idx on auth.sessions (user_id);

-- Celulares recordados: al verificar el código, el navegador guarda un token
-- (cookie sm_device, 30 días) para volver a entrar sin código aunque se toque
-- "Salir". Pasados los 30 días se vuelve a pedir el código. También solo el hash.
create table if not exists auth.devices (
  token_hash   text primary key,
  user_id      uuid not null references auth.users (id) on delete cascade,
  created_at   timestamptz not null default now(),
  last_used_at timestamptz,
  expires_at   timestamptz not null
);
create index if not exists devices_user_idx on auth.devices (user_id);

-- Códigos de 6 dígitos enviados por WhatsApp (también solo su hash).
create table if not exists auth.otp_codes (
  id         uuid primary key default gen_random_uuid(),
  phone      text not null,
  code_hash  text not null,
  ip         text,
  attempts   smallint not null default 0,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  used_at    timestamptz
);
create index if not exists otp_phone_idx on auth.otp_codes (phone, created_at desc);
create index if not exists otp_ip_idx on auth.otp_codes (ip, created_at desc);

-- Usuario de la consulta actual. La app lo fija en cada transacción con
-- set_config('app.user_id', ...). Las reglas RLS de abajo lo usan.
create or replace function auth.uid() returns uuid
language sql stable as $$
  select nullif(current_setting('app.user_id', true), '')::uuid
$$;

-- ========== Maestros / proveedores de servicios ==========
create table if not exists public.providers (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null unique references auth.users (id) on delete cascade,
  name        text not null check (char_length(name) between 2 and 80),
  phone       text not null check (phone ~ '^9[0-9]{8}$'),
  description text not null check (char_length(description) between 10 and 600),
  categories  text[] not null check (cardinality(categories) between 1 and 3),
  districts   text[] not null check (cardinality(districts) between 1 and 15),
  price_note  text check (char_length(price_note) <= 80),
  active      boolean not null default true,
  created_at  timestamptz not null default now()
);
-- Ubicación aproximada del maestro (opcional, redondeada a ~100 m) para mostrar
-- "a 1.2 km" a los vecinos. Nunca se muestra el punto exacto.
alter table public.providers add column if not exists lat double precision check (lat between -90 and 90);
alter table public.providers add column if not exists lng double precision check (lng between -180 and 180);

create index if not exists providers_categories_idx on public.providers using gin (categories);
create index if not exists providers_districts_idx on public.providers using gin (districts);

-- ========== Reseñas con estrellas ==========
create table if not exists public.reviews (
  id          uuid primary key default gen_random_uuid(),
  provider_id uuid not null references public.providers (id) on delete cascade,
  user_id     uuid not null references auth.users (id) on delete cascade,
  author_name text not null check (char_length(author_name) between 2 and 60),
  rating      smallint not null check (rating between 1 and 5),
  comment     text not null default '' check (char_length(comment) <= 500),
  created_at  timestamptz not null default now(),
  unique (provider_id, user_id) -- una reseña por persona y maestro
);

create index if not exists reviews_provider_idx on public.reviews (provider_id);

-- ========== Pedidos estilo inDrive ==========
-- El vecino propone un precio (budget); los maestros ofertan; el vecino elige.
create table if not exists public.requests (
  id                uuid primary key default gen_random_uuid(),
  user_id           uuid not null references auth.users (id) on delete cascade,
  name              text not null check (char_length(name) between 2 and 60),
  category          text not null,
  district          text not null,
  description       text not null check (char_length(description) between 10 and 500),
  budget            integer not null check (budget between 5 and 50000),
  status            text not null default 'abierto' check (status in ('abierto', 'asignado', 'cerrado')),
  accepted_offer_id uuid,
  created_at        timestamptz not null default now()
);

create index if not exists requests_open_idx on public.requests (status, created_at desc);
create index if not exists requests_user_idx on public.requests (user_id, created_at desc);

-- Celular del vecino, aparte: solo lo ven él y el maestro que eligió.
create table if not exists public.request_contacts (
  request_id uuid primary key references public.requests (id) on delete cascade,
  phone      text not null check (phone ~ '^9[0-9]{8}$')
);

-- Ofertas de los maestros (una por maestro y pedido; se puede actualizar).
create table if not exists public.offers (
  id          uuid primary key default gen_random_uuid(),
  request_id  uuid not null references public.requests (id) on delete cascade,
  provider_id uuid not null references public.providers (id) on delete cascade,
  user_id     uuid not null references auth.users (id) on delete cascade,
  price       integer not null check (price between 5 and 50000),
  message     text not null default '' check (char_length(message) <= 200),
  created_at  timestamptz not null default now(),
  unique (request_id, provider_id)
);

create index if not exists offers_request_idx on public.offers (request_id);
create index if not exists offers_user_idx on public.offers (user_id, created_at desc);

do $$ begin
  alter table public.requests
    add constraint requests_accepted_offer_fk
    foreign key (accepted_offer_id) references public.offers (id) on delete set null;
exception when duplicate_object then null; end $$;

-- ========== Datos para las insignias de los maestros ==========
-- Rapidez: cuántas ofertas hizo el maestro y cuántos minutos sumó entre que se
-- publicó cada pedido y su oferta (tope 24 h por oferta). Lo llena un trigger al
-- ofertar; corre con el usuario del maestro, que puede editar su propio perfil.
alter table public.providers add column if not exists offers_count integer not null default 0;
alter table public.providers add column if not exists response_minutes_total bigint not null default 0;

create or replace function public.count_offer_response() returns trigger
language plpgsql as $$
begin
  update public.providers p
  set offers_count = p.offers_count + 1,
      response_minutes_total = p.response_minutes_total + least(1440, greatest(0,
        (extract(epoch from (new.created_at - r.created_at)) / 60)::int))
  from public.requests r
  where p.id = new.provider_id and r.id = new.request_id;
  return new;
end $$;

-- Solo ofertas nuevas: actualizar el precio de una oferta no vuelve a contar.
drop trigger if exists offers_count_response on public.offers;
create trigger offers_count_response after insert on public.offers
for each row execute function public.count_offer_response();

-- Veces contratado: qué maestro eligió el vecino, a la vista en el pedido (las
-- ofertas son privadas). Lo fija un trigger al aceptar y lo borra al reabrir.
alter table public.requests add column if not exists accepted_provider_id uuid
  references public.providers (id) on delete set null;
create index if not exists requests_accepted_provider_idx on public.requests (accepted_provider_id);

create or replace function public.set_accepted_provider() returns trigger
language plpgsql as $$
begin
  new.accepted_provider_id := case when new.accepted_offer_id is null then null
    else (select o.provider_id from public.offers o where o.id = new.accepted_offer_id) end;
  return new;
end $$;

drop trigger if exists requests_accepted_provider on public.requests;
create trigger requests_accepted_provider before insert or update of accepted_offer_id on public.requests
for each row execute function public.set_accepted_provider();

-- ========== Vista con promedio de estrellas ==========
-- Se vuelve a crear en cada arranque: así incluye las columnas nuevas de providers.
drop view if exists public.providers_with_stats;
create view public.providers_with_stats
with (security_invoker = true) as
select
  p.*,
  coalesce(round(avg(r.rating)::numeric, 1), 0)::float as rating_avg,
  count(r.id)::int as rating_count,
  (select count(*) from public.requests q
   where q.accepted_provider_id = p.id and q.status in ('asignado', 'cerrado'))::int as jobs_count
from public.providers p
left join public.reviews r on r.provider_id = p.id
group by p.id;

-- ========== Seguridad (Row Level Security) ==========
alter table public.providers enable row level security;
alter table public.reviews   enable row level security;
alter table public.requests  enable row level security;
alter table public.request_contacts enable row level security;
alter table public.offers    enable row level security;

-- FORCE: las reglas valen también para el dueño de las tablas (el usuario con
-- el que se conecta la app). Así la base de datos protege los datos aunque el
-- código tenga un error.
alter table public.providers force row level security;
alter table public.reviews   force row level security;
alter table public.requests  force row level security;
alter table public.request_contacts force row level security;
alter table public.offers    force row level security;

-- Cualquiera puede ver; solo el dueño crea/edita lo suyo.
drop policy if exists "providers_select" on public.providers;
create policy "providers_select" on public.providers for select using (true);
drop policy if exists "providers_insert" on public.providers;
create policy "providers_insert" on public.providers for insert with check (auth.uid() = user_id);
drop policy if exists "providers_update" on public.providers;
create policy "providers_update" on public.providers for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "reviews_select" on public.reviews;
create policy "reviews_select" on public.reviews for select using (true);
-- Nadie puede calificarse a sí mismo.
drop policy if exists "reviews_insert" on public.reviews;
create policy "reviews_insert" on public.reviews for insert with check (
  auth.uid() = user_id
  and not exists (select 1 from public.providers p where p.id = provider_id and p.user_id = auth.uid())
);
drop policy if exists "reviews_update" on public.reviews;
create policy "reviews_update" on public.reviews for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "reviews_delete" on public.reviews;
create policy "reviews_delete" on public.reviews for delete using (auth.uid() = user_id);

drop policy if exists "requests_select" on public.requests;
create policy "requests_select" on public.requests for select using (true);
drop policy if exists "requests_insert" on public.requests;
create policy "requests_insert" on public.requests for insert with check (auth.uid() = user_id);
drop policy if exists "requests_update" on public.requests;
create policy "requests_update" on public.requests for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Celular del pedido: el dueño, y el maestro cuya oferta fue aceptada.
drop policy if exists "contacts_select" on public.request_contacts;
create policy "contacts_select" on public.request_contacts for select using (
  exists (
    select 1 from public.requests r
    where r.id = request_id
      and (
        r.user_id = auth.uid()
        or exists (select 1 from public.offers o where o.id = r.accepted_offer_id and o.user_id = auth.uid())
      )
  )
);
drop policy if exists "contacts_insert" on public.request_contacts;
create policy "contacts_insert" on public.request_contacts for insert with check (
  exists (select 1 from public.requests r where r.id = request_id and r.user_id = auth.uid())
);
drop policy if exists "contacts_update" on public.request_contacts;
create policy "contacts_update" on public.request_contacts for update using (
  exists (select 1 from public.requests r where r.id = request_id and r.user_id = auth.uid())
);

-- Ofertas: las ve el maestro que la hizo y el dueño del pedido (no la competencia).
drop policy if exists "offers_select" on public.offers;
create policy "offers_select" on public.offers for select using (
  auth.uid() = user_id
  or exists (select 1 from public.requests r where r.id = request_id and r.user_id = auth.uid())
);
-- Solo un maestro registrado, con su propio perfil, en un pedido abierto que no es suyo.
drop policy if exists "offers_insert" on public.offers;
create policy "offers_insert" on public.offers for insert with check (
  auth.uid() = user_id
  and exists (select 1 from public.providers p where p.id = provider_id and p.user_id = auth.uid())
  and exists (
    select 1 from public.requests r
    where r.id = request_id and r.status = 'abierto' and r.user_id <> auth.uid()
  )
);
drop policy if exists "offers_update" on public.offers;
create policy "offers_update" on public.offers for update using (auth.uid() = user_id) with check (
  auth.uid() = user_id
  and exists (select 1 from public.providers p where p.id = provider_id and p.user_id = auth.uid())
  and exists (
    select 1 from public.requests r
    where r.id = request_id and r.status = 'abierto' and r.user_id <> auth.uid()
  )
);
-- Se puede retirar mientras no haya sido aceptada.
drop policy if exists "offers_delete" on public.offers;
create policy "offers_delete" on public.offers for delete using (
  auth.uid() = user_id
  and not exists (select 1 from public.requests r where r.accepted_offer_id = offers.id)
);
