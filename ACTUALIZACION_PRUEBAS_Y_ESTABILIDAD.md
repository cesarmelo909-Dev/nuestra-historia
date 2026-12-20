# Actualización: estabilidad, administración y borradores

## Cambios
- Ajustes de ancho y desbordamiento para móvil y escritorio; se conserva el viewport responsive existente.
- Álbumes musicales: edición de título, descripción y enlaces, además del cambio de portada y eliminación.
- Álbumes fotográficos: edición de nombre/descripción, administración de fotografías y eliminación del álbum. Eliminar un álbum no elimina las fotografías de la biblioteca.
- Borradores locales para formularios de álbum musical nuevo/edición, datos de álbum fotográfico y selección de fotos del álbum.
- Notificaciones que se cierran automáticamente a los 5 segundos y se desvanecen.
- Navegación inferior calculada por la posición real de las secciones durante el scroll.
- Estado de navegación, scroll y formularios abiertos recuperable durante una ventana de 5 minutos si el navegador descarta y vuelve a crear la pestaña.

## Instalación
1. Haz una copia de seguridad del proyecto.
2. Descomprime el ZIP y reemplaza los archivos incluidos, conservando `.env`.
3. Ejecuta `npm install` y `npm run build`.
4. Inicia con `npm run dev -- --host 0.0.0.0`.

No requiere migración SQL.

## Nota sobre pestañas móviles
Una web no puede impedir que iOS, Android o el navegador suspendan o descarten una pestaña para administrar memoria. Esta actualización no promete bloquear ese comportamiento: guarda los borradores en almacenamiento local y restaura la navegación durante 5 minutos cuando la página vuelve a abrirse. Los archivos binarios seleccionados desde el dispositivo no se pueden garantizar tras un descarte; en Nuestra Historia las fotos seleccionadas en formularios son referencias de la biblioteca (IDs), que sí se conservan.
