# nexodistrito-news

Ejecuta `npm ci` y `npm run dev` para desarrollo en `http://localhost:3002`. Ejecuta `npm run build` para producción. El contenido inicial se edita en `app/records.ts`.

En desarrollo, `/identity/*` se reenvía al backend local de Arcade Nexus en `localhost:3000`. Para probar autenticación, configura `DATABASE_URL`, `NEON_AUTH_URL` y `APP_ORIGIN` con servicios de desarrollo en `../core-defense/backend/.env`; no uses credenciales de producción.

Configura news.nexodistrito.lat en el proyecto de Vercel. El contenido inicial reúne guías editoriales con fuentes enlazadas.

Pendientes de esta primera entrega: Supabase, administración editorial y monetización.
