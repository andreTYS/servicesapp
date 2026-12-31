import type { MetadataRoute } from "next";
import { APP_NAME, APP_TAGLINE } from "@/lib/config";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: `${APP_NAME} · Maestros en Moquegua`,
    short_name: APP_NAME,
    description: APP_TAGLINE,
    lang: "es-PE",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#f8fafc",
    theme_color: "#ea580c",
    categories: ["lifestyle", "business", "utilities"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Pedir un servicio", url: "/pedir", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "Trabajos disponibles", url: "/necesito", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "Mi actividad", url: "/actividad", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
    ],
  };
}
