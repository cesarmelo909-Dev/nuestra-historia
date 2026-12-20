# Nuestra Historia

Aplicación web responsive para recopilar recuerdos, fotografías y álbumes musicales. Está preparada para publicarse en GitHub Pages y conectarse a Supabase.

## 1. Requisitos

- Node.js LTS instalado.
- Visual Studio Code.
- Cuenta de GitHub.
- (Para guardar contenido desde la web) Proyecto de Supabase.

## 2. Abrir en VS Code

1. Descomprime `nuestra-historia.zip`.
2. En VS Code selecciona **File > Open Folder**.
3. Abre la carpeta `nuestra-historia`.
4. Abre la terminal integrada: **Terminal > New Terminal**.
5. Ejecuta:

```bash
npm install
npm run dev
```

6. Abre en el navegador la dirección local que muestra Vite (normalmente `http://localhost:5173`).

## 3. Modo de demostración

Sin configurar Supabase, la web muestra contenido de ejemplo para revisar el diseño y las interacciones. El formulario no guardará información de forma permanente hasta conectar Supabase.

Puedes reemplazar los datos iniciales en `src/data/demo.js`. Las imágenes de ejemplo son temporales: reemplázalas por tus fotografías o por URLs públicas.

## 4. Conectar Supabase

1. Crea un proyecto en Supabase.
2. En **SQL Editor**, ejecuta el contenido de `supabase/schema.sql`.
3. En **Storage**, crea un bucket llamado `memory-media` y márcalo como público.
4. En **Authentication > Users**, crea un usuario para administrar los recuerdos.
5. Copia la URL del proyecto y la clave `anon/public` desde **Project Settings > API**.
6. Duplica `.env.example`, renombra la copia a `.env` y completa:

```env
VITE_SUPABASE_URL=https://TU-PROYECTO.supabase.co
VITE_SUPABASE_ANON_KEY=TU_CLAVE_PUBLICA_ANON
```

7. Detén y vuelve a iniciar el servidor (`Ctrl+C`, luego `npm run dev`).

**Importante:** esta versión deja preparado el esquema de autenticación y las políticas de escritura, pero la pantalla de inicio de sesión para administrar contenido todavía debe añadirse antes de usar la subida en producción. No publiques una interfaz de subida sin implementar el acceso de administrador.

## 5. Cambiar el nombre del repositorio para GitHub Pages

Abre `vite.config.js`. Cambia:

```js
base: "/nuestra-historia/"
```

por el nombre exacto de tu repositorio. Si el repositorio se llama `recuerdos`, usa `base: "/recuerdos/"`.

## 6. Publicar en GitHub Pages

1. Crea un repositorio en GitHub con el nombre que hayas elegido.
2. Sube los archivos del proyecto (no subas `node_modules` ni `.env`).
3. En GitHub entra a **Settings > Pages**.
4. En **Build and deployment**, selecciona **GitHub Actions**.
5. Crea `.github/workflows/deploy.yml` (incluido en este proyecto).
6. En GitHub, agrega los valores de Supabase como Actions secrets si vas a conectar Supabase:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
7. Cada push a `main` compilará y publicará la web.

## 7. Estructura principal

- `src/App.jsx`: composición de las secciones.
- `src/components/TimelineCard.jsx`: tarjeta mensual y vista de sus fotos.
- `src/components/PhotoViewer.jsx`: visor superpuesto de fotografías.
- `src/components/UploadModal.jsx`: formulario de recuerdos.
- `src/data/demo.js`: contenido de demostración.
- `src/styles.css`: identidad visual y diseño responsive.
- `src/lib/data.js`: operaciones de lectura y escritura en Supabase.
- `supabase/schema.sql`: estructura de base de datos y políticas.

## 8. Interacción de las galerías

Cada tarjeta de la línea del tiempo abre exclusivamente sus propias fotografías. El visor oscurece el fondo, muestra una imagen ampliada, contador y navegación anterior/siguiente. Cierra con la X, Escape o clic fuera del visor.

## 9. Nota de seguridad y funcionalidad pendiente

- La clave `anon/public` puede estar en el frontend; nunca incluyas una `service_role` key.
- La subida desde formularios requiere un usuario autenticado de Supabase. La autenticación de administrador y la asignación de fotografías a álbumes fotográficos son siguientes tareas de implementación.
- El modo demo usa imágenes de URLs externas y textos de ejemplo. Sustituye ese contenido por el material real.

## Activar la versión privada (actualización)

Esta versión incluye inicio de sesión con Supabase Auth, sesión persistente, permisos de administrador por UID y lectura de imágenes desde el bucket privado mediante URLs firmadas de una hora.

### 1. Ejecutar la migración de almacenamiento

En Supabase abre **SQL Editor**, crea una consulta nueva y ejecuta el contenido de `supabase/migration_private_storage.sql` (sin copiar las líneas de Markdown). Esta migración agrega las columnas `storage_path` y permite que las imágenes nuevas se guarden como rutas privadas, no como URLs públicas. No borra recuerdos existentes ni cambia las políticas RLS.

### 2. Confirmar las cuentas

En **Authentication → Users** deben existir las dos cuentas que ya creaste. Ambas entran con su correo y contraseña:

- Cuenta de lectura: `b0d179cb-5a37-4c65-85f5-ecf3e7bce10b`.
- Cuenta administradora: `2357d434-cdc2-471a-b56e-3e5ebd4fbc66`.

La aplicación identifica al administrador por el segundo UID. No escribas contraseñas en el código ni en este repositorio.

### 3. Variables locales

Conserva tu archivo `.env` en la raíz del proyecto con estas variables (usa tus valores actuales, no los publiques):

```env
VITE_SUPABASE_URL=https://TU-PROYECTO.supabase.co
VITE_SUPABASE_ANON_KEY=TU_PUBLISHABLE_O_ANON_KEY
```

La clave Publishable/anon es la adecuada para el navegador. Nunca uses `service_role` ni la contraseña de la base de datos en el frontend.

### 4. Bucket

En **Storage**, confirma que `memory-media` siga marcado como **Private**. No habilites lectura pública.

### 5. Probar localmente

```bash
npm install
npm run dev
```

Inicia sesión con la cuenta administradora y prueba crear un recuerdo con una fotografía. Después cierra sesión e ingresa con la cuenta de lectura: debe poder ver el contenido, pero no deben aparecer controles para agregar o modificarlo.

### 6. Publicar en GitHub Pages

En el repositorio de GitHub abre **Settings → Secrets and variables → Actions** y crea estos repository secrets:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`

Después sube los cambios a la rama `main`. El workflow de GitHub Actions usa esos secretos durante la compilación.

**Importante:** las URLs firmadas de las fotografías duran una hora. La aplicación las vuelve a generar al cargar o actualizar los datos. Los enlaces de imágenes que ya existían como URLs externas continúan funcionando.


## Administración de recuerdos

La línea del tiempo incluye controles exclusivos para la cuenta administradora: editar título, descripción, fecha y datos musicales; añadir fotografías adicionales sin reemplazar las existentes; y eliminar un recuerdo con confirmación. Al eliminarlo, PostgreSQL elimina en cascada sus registros de fotografías y la aplicación retira del bucket privado los archivos asociados. La cuenta de lectura no recibe estos controles.

## Actualización: fotografías de alta resolución (40 MB)

1. Ejecuta una sola vez `supabase/migration_upload_quality.sql` en Supabase SQL Editor.
2. Sustituye los archivos locales por los de esta actualización y conserva `.env`.
3. Ejecuta `npm install` para instalar `tus-js-client` (carga reanudable).
4. Ejecuta `npm run build` y luego `npm run dev -- --host 0.0.0.0`.

La biblioteca acepta archivos de hasta 40 MB por fotografía. El bucket privado queda configurado con un máximo de 50 MB por objeto. Se conserva una copia original y se genera una versión JPEG optimizada (máximo 2200 px, calidad 84 %) para mostrarla en la web. Las cargas utilizan el protocolo TUS con reintentos para mejorar la tolerancia a interrupciones de conexión.
