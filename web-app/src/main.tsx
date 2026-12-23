import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
// yazı tipleri siteden sunulur (Google Fonts'a istek gitmez); yalnızca sayfada geçen harf aralıkları indirilir
import "@fontsource-variable/atkinson-hyperlegible-next/wght.css";
import "@fontsource-variable/bricolage-grotesque/opsz.css";
import "./rakam.css";
import "./stil.css";

createRoot(document.getElementById("kok")!).render(<StrictMode><App /></StrictMode>);

// çevrimdışı açılış için servis işçisi (yalnızca yayındaki sürümde; geliştirmede eski kod saklanmasın)
if (import.meta.env.PROD && "serviceWorker" in navigator) {
  window.addEventListener("load", () => { navigator.serviceWorker.register("/sw.js").catch(() => { /* desteklenmiyor ya da engelli: uygulama yine çalışır */ }); });
}
