-- Esquema de ServiMoquegua para Supabase.
-- Pégalo en Supabase > SQL Editor > New query > Run.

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

-- ========== Pedidos: "Necesito un servicio" ==========
create table if not exists public.requests (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users (id) on delete cascade,
  name        text not null check (char_length(name) between 2 and 60),
  phone       text not null check (phone ~ '^9[0-9]{8}$'),
  category    text not null,
  district    text not null,
  description text not null check (char_length(description) between 10 and 500),
  status      text not null default 'abierto' check (status in ('abierto', 'cerrado')),
  created_at  timestamptz not null default now()
);

create index if not exists requests_open_idx on public.requests (status, created_at desc);

-- ========== Vista con promedio de estrellas ==========
create or replace view public.providers_with_stats
with (security_invoker = true) as
select
  p.*,
  coalesce(round(avg(r.rating)::numeric, 1), 0)::float as rating_avg,
  count(r.id)::int as rating_count
from public.providers p
left join public.reviews r on r.provider_id = p.id
group by p.id;

-- ========== Seguridad (Row Level Security) ==========
alter table public.providers enable row level security;
alter table public.reviews   enable row level security;
alter table public.requests  enable row level security;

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
