-- Ejecuta este archivo en Supabase > SQL Editor.
-- Crea tablas, relaciones y políticas básicas para un sitio personal.
create extension if not exists "pgcrypto";

create table if not exists public.timeline_entries (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  month_number int not null check (month_number between 1 and 12),
  month_name text not null,
  year int not null,
  song_title text,
  artist text,
  spotify_url text,
  youtube_url text,
  created_at timestamptz default now()
);

create table if not exists public.timeline_photos (
  id uuid primary key default gen_random_uuid(),
  timeline_entry_id uuid not null references public.timeline_entries(id) on delete cascade,
  url text not null,
  position int not null default 0
);

create table if not exists public.music_albums (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  cover_url text,
  spotify_url text,
  youtube_url text,
  created_at timestamptz default now()
);

create table if not exists public.gallery_photos (
  id uuid primary key default gen_random_uuid(),
  url text not null,
  caption text,
  created_at timestamptz default now()
);

create table if not exists public.photo_albums (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  created_at timestamptz default now()
);

create table if not exists public.photo_album_items (
  id uuid primary key default gen_random_uuid(),
  photo_album_id uuid not null references public.photo_albums(id) on delete cascade,
  gallery_photo_id uuid not null references public.gallery_photos(id) on delete cascade,
  unique(photo_album_id, gallery_photo_id)
);

alter table public.timeline_entries enable row level security;
alter table public.timeline_photos enable row level security;
alter table public.music_albums enable row level security;
alter table public.gallery_photos enable row level security;
alter table public.photo_albums enable row level security;
alter table public.photo_album_items enable row level security;

-- Lectura pública para que la web pueda mostrar el contenido.
create policy "public read timeline" on public.timeline_entries for select using (true);
create policy "public read timeline photos" on public.timeline_photos for select using (true);
create policy "public read music albums" on public.music_albums for select using (true);
create policy "public read gallery photos" on public.gallery_photos for select using (true);
create policy "public read photo albums" on public.photo_albums for select using (true);
create policy "public read photo album items" on public.photo_album_items for select using (true);

-- Escritura solo para usuarios autenticados. Crea tu usuario en Authentication.
create policy "auth manage timeline" on public.timeline_entries for all to authenticated using (true) with check (true);
create policy "auth manage timeline photos" on public.timeline_photos for all to authenticated using (true) with check (true);
create policy "auth manage music albums" on public.music_albums for all to authenticated using (true) with check (true);
create policy "auth manage gallery photos" on public.gallery_photos for all to authenticated using (true) with check (true);
create policy "auth manage photo albums" on public.photo_albums for all to authenticated using (true) with check (true);
create policy "auth manage photo album items" on public.photo_album_items for all to authenticated using (true) with check (true);

-- Storage: crea un bucket público llamado memory-media desde Storage,
-- y configura políticas de lectura pública + escritura para authenticated.
create policy "public read memory media" on storage.objects for select using (bucket_id = 'memory-media');
create policy "auth upload memory media" on storage.objects for insert to authenticated with check (bucket_id = 'memory-media');
create policy "auth update memory media" on storage.objects for update to authenticated using (bucket_id = 'memory-media') with check (bucket_id = 'memory-media');
