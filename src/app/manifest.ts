import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Koman",
    short_name: "Koman",
    description: "Lag og del invitasjoner til arrangementer på sekunder.",
    start_url: "/",
    display: "standalone",
    background_color: "#f5f5f7",
    theme_color: "#6b0000",
    icons: [
      {
        src: "/icon",
        sizes: "64x64",
        type: "image/png",
      },
      {
        src: "/apple-icon",
        sizes: "180x180",
        type: "image/png",
      },
    ],
  };
}
