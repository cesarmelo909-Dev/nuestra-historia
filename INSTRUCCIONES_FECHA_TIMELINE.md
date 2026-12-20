# Actualización: día en la línea de tiempo

## 1. Migración de Supabase (necesaria antes de abrir la web)
1. Abre Supabase > SQL Editor > New query.
2. Copia y ejecuta `supabase/migration_timeline_day.sql`.
3. La migración agrega `day_number` con valor inicial `1` para los recuerdos existentes. No elimina ni modifica sus demás datos.

## 2. Actualizar el proyecto
1. Haz una copia de seguridad de tu proyecto actual.
2. Reemplaza los archivos por los incluidos en este ZIP.
3. Conserva tu archivo `.env`.
4. Ejecuta `npm run build` y luego `npm run dev -- --host 0.0.0.0`.

## Qué cambia
- Los formularios de creación y edición incluyen Día, Mes y Año.
- El selector de días se adapta al mes y año elegidos (incluye años bisiestos).
- Los recuerdos se ordenan cronológicamente por año, mes y día.
- La tarjeta del timeline muestra el día junto al mes y año.

No vuelvas a ejecutar `schema.sql` ni las migraciones anteriores.
