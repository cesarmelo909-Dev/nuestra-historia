-- Biblioteca central privada. Ejecutar después de migration_private_storage.sql.
-- Los objetos de Storage existentes se conservan; se crean referencias a sus rutas actuales.
alter table public.timeline_photos add column if not exists gallery_photo_id uuid references public.gallery_photos(id) on delete restrict;
alter table public.photo_album_items add column if not exists position integer not null default 0;
alter table public.music_albums add column if not exists cover_gallery_photo_id uuid references public.gallery_photos(id) on delete restrict;
alter table public.timeline_photos alter column url drop not null;
alter table public.gallery_photos alter column url drop not null;
insert into public.gallery_photos(storage_path,url,caption)
select distinct tp.storage_path,null,'Fotografía migrada: '||coalesce(te.title,'Recuerdo') from public.timeline_photos tp join public.timeline_entries te on te.id=tp.timeline_entry_id
where tp.storage_path is not null and not exists(select 1 from public.gallery_photos gp where gp.storage_path=tp.storage_path);
update public.timeline_photos tp set gallery_photo_id=gp.id from public.gallery_photos gp where tp.storage_path=gp.storage_path and tp.gallery_photo_id is null and tp.storage_path is not null;
create table if not exists public.site_images(section_key text primary key,label text not null,gallery_photo_id uuid not null references public.gallery_photos(id) on delete restrict,updated_at timestamptz not null default now());
alter table public.site_images enable row level security;
drop policy if exists "site images authenticated read" on public.site_images;
drop policy if exists "site images admin write" on public.site_images;
create policy "site images authenticated read" on public.site_images for select to authenticated using(true);
create policy "site images admin write" on public.site_images for all to authenticated using(auth.uid()='2357d434-cdc2-471a-b56e-3e5ebd4fbc66'::uuid) with check(auth.uid()='2357d434-cdc2-471a-b56e-3e5ebd4fbc66'::uuid);
-- Reemplazar permisos generales de galería por lectura autenticada y escritura exclusiva del administrador.
drop policy if exists "public read gallery photos" on public.gallery_photos;
drop policy if exists "auth manage gallery photos" on public.gallery_photos;
drop policy if exists "gallery authenticated read" on public.gallery_photos;
drop policy if exists "gallery admin write" on public.gallery_photos;
create policy "gallery authenticated read" on public.gallery_photos for select to authenticated using(true);
create policy "gallery admin write" on public.gallery_photos for all to authenticated using(auth.uid()='2357d434-cdc2-471a-b56e-3e5ebd4fbc66'::uuid) with check(auth.uid()='2357d434-cdc2-471a-b56e-3e5ebd4fbc66'::uuid);
-- Escritura de las tablas de contenido solo para admin.
drop policy if exists "auth manage timeline" on public.timeline_entries;
drop policy if exists "auth manage timeline photos" on public.timeline_photos;
drop policy if exists "auth manage music albums" on public.music_albums;
drop policy if exists "auth manage photo albums" on public.photo_albums;
drop policy if exists "auth manage photo album items" on public.photo_album_items;
do $$ declare t text; begin foreach t in array array['timeline_entries','timeline_photos','music_albums','photo_albums','photo_album_items'] loop
 execute format('drop policy if exists %I on public.%I',t||' admin write',t);
 execute format('create policy %I on public.%I for all to authenticated using(auth.uid()=''2357d434-cdc2-471a-b56e-3e5ebd4fbc66''::uuid) with check(auth.uid()=''2357d434-cdc2-471a-b56e-3e5ebd4fbc66''::uuid)',t||' admin write',t);
 end loop; end $$;
grant usage on schema public to authenticated;
grant select,insert,update,delete on public.timeline_entries,public.timeline_photos,public.music_albums,public.gallery_photos,public.photo_albums,public.photo_album_items,public.site_images to authenticated;
grant usage,select on all sequences in schema public to authenticated;
-- La información del sitio también queda restringida a sesiones válidas.
drop policy if exists "public read timeline" on public.timeline_entries;
drop policy if exists "public read timeline photos" on public.timeline_photos;
drop policy if exists "public read music albums" on public.music_albums;
drop policy if exists "public read photo albums" on public.photo_albums;
drop policy if exists "public read photo album items" on public.photo_album_items;
create policy "timeline authenticated read" on public.timeline_entries for select to authenticated using(true);
create policy "timeline photos authenticated read" on public.timeline_photos for select to authenticated using(true);
create policy "music authenticated read" on public.music_albums for select to authenticated using(true);
create policy "photo albums authenticated read" on public.photo_albums for select to authenticated using(true);
create policy "photo album items authenticated read" on public.photo_album_items for select to authenticated using(true);
-- Centraliza también las portadas musicales existentes sin duplicar los objetos de Storage.
insert into public.gallery_photos(storage_path,url,caption)
select distinct ma.cover_path,null,'Portada musical: '||coalesce(ma.title,'Álbum')
from public.music_albums ma where ma.cover_path is not null
and not exists(select 1 from public.gallery_photos gp where gp.storage_path=ma.cover_path);
update public.music_albums ma set cover_gallery_photo_id=gp.id
from public.gallery_photos gp where ma.cover_path is not null and gp.storage_path=ma.cover_path and ma.cover_gallery_photo_id is null;
-- Normaliza todas las políticas de tablas del sitio para evitar permisos permisivos heredados.
do $$ declare r record; begin
 for r in select schemaname,tablename,policyname from pg_policies where schemaname='public' and tablename in ('timeline_entries','timeline_photos','music_albums','gallery_photos','photo_albums','photo_album_items','site_images') loop
  execute format('drop policy %I on %I.%I',r.policyname,r.schemaname,r.tablename);
 end loop;
end $$;
create policy "timeline authenticated read" on public.timeline_entries for select to authenticated using(true);
create policy "timeline photos authenticated read" on public.timeline_photos for select to authenticated using(true);
create policy "music authenticated read" on public.music_albums for select to authenticated using(true);
create policy "gallery authenticated read" on public.gallery_photos for select to authenticated using(true);
create policy "photo albums authenticated read" on public.photo_albums for select to authenticated using(true);
create policy "photo album items authenticated read" on public.photo_album_items for select to authenticated using(true);
create policy "site images authenticated read" on public.site_images for select to authenticated using(true);
do $$ declare t text; begin foreach t in array array['timeline_entries','timeline_photos','music_albums','gallery_photos','photo_albums','photo_album_items','site_images'] loop
 execute format('create policy %I on public.%I for all to authenticated using(auth.uid()=''2357d434-cdc2-471a-b56e-3e5ebd4fbc66''::uuid) with check(auth.uid()=''2357d434-cdc2-471a-b56e-3e5ebd4fbc66''::uuid)',t||' admin write',t);
 end loop; end $$;
