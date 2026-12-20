-- Ejecutar una sola vez en Supabase > SQL Editor.
-- Añade datos opcionales de canciones a los registros existentes de Nuestro Diario.
alter table public.diary_entries
  add column if not exists song_title text,
  add column if not exists artist text,
  add column if not exists spotify_url text,
  add column if not exists youtube_url text;
