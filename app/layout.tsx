import Script from "next/script";
import type { ReactNode } from "react";
import "./site.css";
export default function Layout({children}:{children:ReactNode}) {
  return <html lang="es"><body>{children}
    <Script src="https://games.nexodistrito.lat/nexo-common.js?v=3" strategy="afterInteractive" />
    <Script src="/kofi-widget.js" strategy="afterInteractive" />
  </body></html>;
}
