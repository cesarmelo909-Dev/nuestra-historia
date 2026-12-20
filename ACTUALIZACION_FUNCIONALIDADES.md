# Actualización de Nuestra Historia

## Incluye
- Pantalla de carga después de iniciar sesión, con frases rotativas; no muestra contenido de demostración ni imágenes de muestra antes de cargar los datos reales.
- Caché local de URLs firmadas durante 29 días y URLs firmadas con vigencia de 30 días para reutilizar las mismas direcciones de imagen entre visitas y evitar regenerarlas en cada carga.
- Seguimiento de la sección visible para actualizar el icono activo de la navegación inferior al desplazarse.
- Acción para eliminar álbumes musicales (solo administrador), con confirmación.
- Encabezado y pie con el texto “AMÁNDONOS DESDE EL 2026” y corazón.
- Textura de fondo acuarelada muy sutil.
- La imagen principal ya no muestra una foto externa de demostración cuando no hay una imagen propia configurada.

## Instalación
1. Haz una copia de seguridad de tu carpeta actual.
2. Descomprime el ZIP y copia/reemplaza los archivos sobre el proyecto existente.
3. Conserva tu `.env`.
4. No ejecutes SQL: esta actualización no requiere migraciones.
5. En la terminal, dentro de la carpeta con `package.json`, ejecuta `npm run build` y después `npm run dev -- --host 0.0.0.0`.

## Nota de caché
Las URLs firmadas se guardan en `localStorage` por ruta de archivo. Cuando se vuelvan a subir fotografías, la biblioteca tendrá rutas nuevas y no reutilizará las URLs anteriores. La vigencia de la URL firmada es de 30 días; el cliente renueva el enlace cuando queda menos de una hora.
