-- Ejecutar una sola vez en Supabase > SQL Editor.
-- Conserva los originales y añade una ruta separada para la versión optimizada de visualización.

ALTER TABLE public.gallery_photos
  ADD COLUMN IF NOT EXISTS optimized_storage_path text;

-- El bucket permanece privado. El límite por objeto se establece en 50 MB.
UPDATE storage.buckets
SET file_size_limit = 52428800,
    allowed_mime_types = ARRAY['image/jpeg','image/png','image/webp','image/gif','image/avif']::text[]
WHERE id = 'memory-media';

-- El cliente convierte HEIC/HEIF a JPEG antes de subirlo.
-- Las imágenes originales y las versiones optimizadas se guardan en el mismo bucket privado.
