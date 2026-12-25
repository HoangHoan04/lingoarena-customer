import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "LingoArena",
    short_name: "LingoArena",
    description: "Học tiếng Anh và tiếng Trung cho người Việt",
    lang: "vi",
    start_url: "/learn",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#2B417E",
    icons: [
      {
        src: "/images/android-chrome-192x192.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: "/images/android-chrome-512x512.png",
        sizes: "512x512",
        type: "image/png",
      },
      {
        src: "/images/maskable-512x512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
