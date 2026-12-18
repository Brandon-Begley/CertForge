import type { MetadataRoute } from "next";

/** Lets CertForge be installed as an app (needed for push notifications on iPhone and iPad). */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "CertForge",
    short_name: "CertForge",
    description: "Self-hosted certification study",
    start_url: "/dashboard",
    scope: "/",
    display: "standalone",
    background_color: "#0d0d10",
    theme_color: "#0d0d10",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
