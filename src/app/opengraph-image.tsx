import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const BORDEAUX = "#6b0000";

export default async function OpengraphImage() {
  const fontDir = join(process.cwd(), "node_modules/geist/dist/fonts/geist-sans");
  const [geistBold, geistRegular] = await Promise.all([
    readFile(join(fontDir, "Geist-Bold.ttf")),
    readFile(join(fontDir, "Geist-Regular.ttf")),
  ]);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          background: BORDEAUX,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            width: 200,
            height: 200,
            borderRadius: 44,
            background: "rgba(255,255,255,0.14)",
            color: "#ffffff",
            fontSize: 108,
            fontWeight: 700,
            letterSpacing: -5,
            marginBottom: 44,
          }}
        >
          eV
        </div>
        <div
          style={{
            display: "flex",
            color: "#ffffff",
            fontSize: 72,
            fontWeight: 700,
            letterSpacing: -2,
          }}
        >
          eVent
        </div>
        <div
          style={{
            display: "flex",
            color: "rgba(255,255,255,0.75)",
            fontSize: 30,
            fontWeight: 400,
            marginTop: 20,
          }}
        >
          Lag og del invitasjoner til arrangementer på sekunder.
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: "Geist", data: geistBold, weight: 700, style: "normal" },
        { name: "Geist", data: geistRegular, weight: 400, style: "normal" },
      ],
    }
  );
}
