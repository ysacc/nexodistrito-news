# nexodistrito-news

Ejecuta `npm ci` y `npm run dev` para desarrollo en `http://localhost:3002`. Ejecuta `npm run build` para producción. El contenido inicial se edita en `app/records.ts`.

En desarrollo, `/identity/*` se reenvía al backend local de Arcade Nexus en `localhost:3000`. La cuenta y las preferencias de privacidad se integran mediante el script compartido de Home y Neon Auth existente; no se crea otra autenticación. Para probar autenticación real, configura `DATABASE_URL`, `NEON_AUTH_URL` y `APP_ORIGIN` con servicios de desarrollo en `../core-defense/backend/.env`; no uses credenciales de producción. Las pruebas E2E de cuenta y consentimiento registran respuestas sintéticas y no prueban Neon.

Configura news.nexodistrito.lat en el proyecto de Vercel. El contenido inicial reúne guías editoriales con fuentes enlazadas.

Pendientes: administración editorial propia y monetización. La base de identidad existente es Neon Auth mediante Arcade Nexus; no hay una integración Supabase en esta app.

## Publicidad OnClick (Noticias)

La portada y los artículos mantienen enlaces nativos y no incluyen avisos repetidos en sus tarjetas. El proveedor oficial Monetag OnClick (zona 12550755) puede abrir una oferta publicitaria en otra pestaña al interactuar con una página cuando existe consentimiento publicitario afirmativo, sin señal GPC y solo si la sesión central confirma explícitamente que el visitante no ha iniciado sesión. Las sesiones autenticadas o indeterminadas quedan excluidas.

La preferencia existente `nexo_consent_v1` y el evento `nexo:consent-change` del ecosistema controlan la habilitación; no se añade otro consentimiento. El porcentaje de visitas elegibles para Monetag y la activación proceden de `https://games.nexodistrito.lat/api/ads/direct-selection-config`. La frecuencia real la decide el proveedor oficial; ya no se usan redirecciones ni marcas de clic manuales. La fracción reservada a Adsterra no carga ningún Popunder hasta recibir un código oficial autorizado para Noticias.

Pruebas de política con DOM simulado (no solicitan publicidad): `npm test`.
