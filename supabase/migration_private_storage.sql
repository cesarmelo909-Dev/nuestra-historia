-- Ejecuta este archivo UNA SOLA VEZ en Supabase > SQL Editor.
-- Prepara las tablas existentes para guardar rutas de objetos en un bucket privado.
-- No modifica ni elimina las políticas RLS que ya configuraste.

ALTER TABLE public.timeline_photos
  ADD COLUMN IF NOT EXISTS storage_path text;

ALTER TABLE public.timeline_photos
  ALTER COLUMN url DROP NOT NULL;

ALTER TABLE public.gallery_photos
  ADD COLUMN IF NOT EXISTS storage_path text;

ALTER TABLE public.gallery_photos
  ALTER COLUMN url DROP NOT NULL;

ALTER TABLE public.music_albums
  ADD COLUMN IF NOT EXISTS cover_path text;

-- El bucket memory-media debe permanecer PRIVADO.
