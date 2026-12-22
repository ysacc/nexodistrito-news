# nexodistrito-news

Ejecuta `npm ci` y `npm run dev` para desarrollo en `http://localhost:3002`. Ejecuta `npm run build` para producción. El contenido inicial se edita en `app/records.ts`.

En desarrollo, `/identity/*` se reenvía al backend local de Arcade Nexus en `localhost:3000`. La cuenta y las preferencias de privacidad se integran mediante el script compartido de Home y Neon Auth existente; no se crea otra autenticación. Para probar autenticación real, configura `DATABASE_URL`, `NEON_AUTH_URL` y `APP_ORIGIN` con servicios de desarrollo en `../core-defense/backend/.env`; no uses credenciales de producción. Las pruebas E2E de cuenta y consentimiento registran respuestas sintéticas y no prueban Neon.

Configura news.nexodistrito.lat en el proyecto de Vercel. El contenido inicial reúne guías editoriales con fuentes enlazadas.

Pendientes: administración editorial propia y monetización. La base de identidad existente es Neon Auth mediante Arcade Nexus; no hay una integración Supabase en esta app.

## Publicidad de selección (Noticias)

Los enlaces internos de una guía/artículo mantienen su navegación nativa en la misma pestaña. La portada y las guías relacionadas pueden mostrar el aviso de una pestaña de oferta patrocinada si existe consentimiento publicitario afirmativo, sin señal GPC y si la sesión central confirma explícitamente que el visitante no ha iniciado sesión. Las sesiones autenticadas o indeterminadas quedan excluidas (protege los pases sin anuncios; esta app no consulta información privada).

La preferencia existente `nexo_consent_v1` y el evento `nexo:consent-change` del ecosistema controlan la habilitación; no se añade otro consentimiento. Los porcentajes de rotación y la frecuencia proceden únicamente de `https://games.nexodistrito.lat/api/ads/direct-selection-config`. Un error, valor no válido o configuración antigua desactiva las ofertas. Se usa una marca de fecha sin identificadores en la cookie de alcance Nexo `nexo_sponsored_last_click_v1` y la clave local `nexo-sponsored-last-click-v1`, únicamente tras un clic elegible, sin duplicar la acción si el navegador bloquea una pestaña.

Pruebas de política (simulan las aperturas, no solicitan ningún destino de publicidad): `npm test`.
