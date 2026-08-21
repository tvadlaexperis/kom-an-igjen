import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const CHARCOAL = "#111318";

export default async function InternalOpengraphImage() {
  const fontDir = join(process.cwd(), "node_modules/geist/dist/fonts/geist-mono");
  const [geistMonoBold, geistMonoRegular] = await Promise.all([
    readFile(join(fontDir, "GeistMono-Bold.ttf")),
    readFile(join(fontDir, "GeistMono-Regular.ttf")),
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
          background: CHARCOAL,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            width: 200,
            height: 200,
            background: "rgba(255,255,255,0.08)",
            color: "#ffffff",
            fontSize: 92,
            fontWeight: 700,
            letterSpacing: -3,
            marginBottom: 44,
          }}
        >
          eV_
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
          eVent Internal
        </div>
        <div
          style={{
            display: "flex",
            color: "rgba(255,255,255,0.6)",
            fontSize: 28,
            fontWeight: 400,
            marginTop: 20,
          }}
        >
          Utviklerdashbord — status, logg og organisasjoner.
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: "Geist Mono", data: geistMonoBold, weight: 700, style: "normal" },
        { name: "Geist Mono", data: geistMonoRegular, weight: 400, style: "normal" },
      ],
    }
  );
}
