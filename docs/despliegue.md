# Despliegue

Esta guía pone Sumo en producción: Supabase para cuentas y datos, Railway para la API en Go, Vercel para la web y EAS para publicar la app. Cada paso indica dónde se configura y qué valor va en cada lugar. Ningún secreto va al repositorio.

## 1. Supabase

1. Creá un proyecto en la región São Paulo (sa-east-1). Guardá la contraseña de la base en tu gestor de contraseñas.
2. Aplicá la migración `supabase/migrations/20261216000000_diaries.sql`. Podés pegarla en el editor SQL del panel o correr `supabase db push` con la CLI vinculada al proyecto.
3. En Authentication → Sign In / Providers:
   - Email: activado. En Authentication → Emails → Magic Link, cambiá la plantilla para que muestre el código con `{{ .Token }}`. La app pide el código de 6 dígitos, no un enlace.
   - Apple: activado. En Client IDs poné `com.tomymaritano.sumo`. Para iniciar sesión desde la app nativa no hace falta la clave secreta de Apple.
4. En Project Settings → JWT Keys, confirmá que la clave de firma activa sea ECC (P-256), que es la opción por defecto. El servidor solo acepta tokens ES256.
5. En Project Settings → API Keys, anotá:
   - la URL del proyecto, `https://<ref>.supabase.co`;
   - la clave publicable (`sb_publishable_…`), que va en la app;
   - la clave secreta (`sb_secret_…`), que va solo en Railway.
6. En Connect, copiá la cadena del pooler de transacciones (puerto 6543). Es el `DATABASE_URL` de Railway.

## 2. API en Railway

1. En Railway, creá un proyecto nuevo con **New Project → Deploy from GitHub repo** y elegí `tomymaritano/sumo`.
2. En el servicio, en **Settings**:
   - **Root Directory:** `/server`
   - **Config file path:** `/server/railway.json`. Railway no busca el archivo dentro de Root Directory, por eso va la ruta completa.
   - **Branch:** `main`, con **Wait for CI** activado, así no despliega un commit con checks en rojo.
3. En **Variables**, cargá los secretos. No cargues `PORT`: Railway lo pone solo y el servidor lo usa.

       SUPABASE_URL=https://<ref>.supabase.co
       SUPABASE_SECRET_KEY=sb_secret_...
       DATABASE_URL=postgresql://...:6543/postgres
       OPENAI_API_KEY=sk-...

4. En **Networking**, generá un dominio público. Verificá con `curl https://<tu-servicio>.up.railway.app/health`.
5. Cada merge a main que toque `server/` despliega solo (`watchPatterns` en `server/railway.json`). Railway espera que `/health` responda antes de pasar el tráfico a la versión nueva.

| Variable | Uso |
| --- | --- |
| SUPABASE_URL | Activa el login. El servidor valida los tokens con las claves públicas del proyecto |
| SUPABASE_SECRET_KEY | Borra la cuenta en Supabase cuando el usuario elige «Eliminar mi cuenta» |
| DATABASE_URL | Postgres de Supabase. Sin esta variable se usa el archivo local |
| OPENAI_API_KEY | Fotos y chat con IA |
| AI_DAILY_LIMIT | Análisis con IA por usuario y día. Por defecto, 40. 0 lo desactiva |

## 3. Web en Vercel

1. Importá el repositorio en Vercel y configurá Root Directory en `apps/web`.
2. Cuando tengas dominio, cargá `SITE_URL` en las variables del proyecto.
3. Completá `contactEmail` en `apps/web/src/site.ts` antes de enviar la app a revisión.

## 4. App con EAS

1. Instalá la CLI e iniciá sesión: `npm i -g eas-cli` y `eas login`. Desde `apps/mobile`, vinculá el proyecto con `eas init`.
2. Cargá las variables públicas en los entornos `preview` y `production`:

       eas env:create --environment production --visibility plaintext --name EXPO_PUBLIC_API_URL --value https://<tu-servicio>.up.railway.app
       eas env:create --environment production --visibility plaintext --name EXPO_PUBLIC_SUPABASE_URL --value https://<ref>.supabase.co
       eas env:create --environment production --visibility plaintext --name EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY --value sb_publishable_...
       eas env:create --environment production --visibility plaintext --name EXPO_PUBLIC_WEB_URL --value https://<tu-web>.vercel.app

   Estas variables quedan dentro de la app y cualquiera puede leerlas, por eso solo van las públicas.
3. Beta para iOS: `eas build -p ios --profile production` y después `eas submit -p ios`. La build llega a TestFlight. Hace falta una cuenta de Apple Developer (USD 99 por año).
4. Android: `eas build -p android --profile production` y `eas submit -p android`. Hace falta una cuenta de Google Play Console (USD 25, pago único).

## Antes de enviar a revisión

- Reemplazá `com.tomymaritano.sumo` si vas a usar tu dominio. Cambialo también en Supabase → Apple.
- Completá el formulario de privacidad de App Store Connect y el de Seguridad de los datos de Google Play. Tienen que coincidir con `apps/web/src/pages/privacidad.astro`.
- Cargá en las tiendas las URLs de privacidad y soporte de la web.
- Probá «Eliminar mi cuenta» con una cuenta de prueba. Apple lo revisa.
