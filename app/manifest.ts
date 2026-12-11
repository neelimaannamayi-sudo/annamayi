import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Annamayi · Home-made food",
    short_name: "Annamayi",
    description: "Pickles, podis, sweets, snacks and fresh meals from verified home kitchens.",
    start_url: "/",
    display: "standalone",
    background_color: "#fbf7f0",
    theme_color: "#5a2410",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
