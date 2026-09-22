import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Kom´an",
    short_name: "Kom´an",
    description: "Lag og del invitasjoner på under to minutter.",
    start_url: "/",
    display: "standalone",
    background_color: "#f5f5f7",
    theme_color: "#1b2a5e",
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
