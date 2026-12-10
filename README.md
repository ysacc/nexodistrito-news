# nexodistrito-news

Ejecuta `npm ci` y `npm run dev` para desarrollo en `http://localhost:3002`. Ejecuta `npm run build` para producción. El contenido inicial se edita en `app/records.ts`.

En desarrollo, `/identity/*` se reenvía al backend local de Arcade Nexus en `localhost:3000`. La cuenta y las preferencias de privacidad se integran mediante el script compartido de Home y Neon Auth existente; no se crea otra autenticación. Para probar autenticación real, configura `DATABASE_URL`, `NEON_AUTH_URL` y `APP_ORIGIN` con servicios de desarrollo en `../core-defense/backend/.env`; no uses credenciales de producción. Las pruebas E2E de cuenta y consentimiento registran respuestas sintéticas y no prueban Neon.

Configura news.nexodistrito.lat en el proyecto de Vercel. El contenido inicial reúne guías editoriales con fuentes enlazadas.

Pendientes: administración editorial propia y monetización. La base de identidad existente es Neon Auth mediante Arcade Nexus; no hay una integración Supabase en esta app.

## Script común de NexoDistrito

El sitio sirve `nexo-common-27433e28647e.js` desde su propio dominio. La fuente canónica es `backend/portal/nexo-common.js` de `ysacc/core-defense`, en el commit `0ccbffc`. Para actualizar, copia el archivo, usa los primeros 12 caracteres de su SHA-256 en el nombre y actualiza `app/layout.tsx`.
