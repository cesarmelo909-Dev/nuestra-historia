-- Agrega el día del mes a los recuerdos existentes.
-- Los registros actuales conservan su fecha y reciben día 1 como valor inicial.
ALTER TABLE public.timeline_entries
  ADD COLUMN IF NOT EXISTS day_number integer NOT NULL DEFAULT 1;

ALTER TABLE public.timeline_entries
  DROP CONSTRAINT IF EXISTS timeline_entries_day_number_check;

ALTER TABLE public.timeline_entries
  ADD CONSTRAINT timeline_entries_day_number_check
  CHECK (day_number BETWEEN 1 AND 31);

NOTIFY pgrst, 'reload schema';
