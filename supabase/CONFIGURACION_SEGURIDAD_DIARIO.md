# Configuración de seguridad de Nuestro Diario

1. Ejecuta `MIGRACION_SEGURIDAD_NUESTRO_DIARIO.sql` en Supabase → SQL Editor.
2. En Supabase → Edge Functions, despliega la función `diary-access` incluida en `supabase/functions/diary-access/`.
3. Configura el secreto de la función:
   - `DIARY_PASSWORD` = contraseña actual del diario.
4. Mantén los secretos estándar `SUPABASE_URL`, `SUPABASE_ANON_KEY` y `SUPABASE_SERVICE_ROLE_KEY` proporcionados por Supabase. No los incluyas en el frontend ni en el repositorio.
5. La función debe exigir JWT válido (verificación JWT activada).

El permiso se registra para el usuario autenticado y vence a los 15 minutos. Las políticas RLS exigen ese permiso para leer y, para la cuenta administradora, también para insertar, editar y eliminar.

No se modifican otras tablas ni políticas de Storage.
