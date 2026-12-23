import Script from "next/script";
import type { ReactNode } from "react";
import "./site.css";
import { NewsPopunder } from "./news-sponsored";
export default function Layout({children}:{children:ReactNode}) {
  return <html lang="es"><body><NewsPopunder/>{children}
    <Script src="https://games.nexodistrito.lat/nexo-common.js?v=8" strategy="afterInteractive" />
    <Script src="/kofi-widget.js" strategy="afterInteractive" />
  </body></html>;
}
