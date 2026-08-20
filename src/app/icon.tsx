import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

export const size = { width: 64, height: 64 };
export const contentType = "image/png";

const BORDEAUX = "#6b0000";

export default async function Icon() {
  const geistBold = await readFile(
    join(process.cwd(), "node_modules/geist/dist/fonts/geist-sans/Geist-Bold.ttf")
  );

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: BORDEAUX,
          borderRadius: 16,
          color: "#ffffff",
          fontSize: 34,
          fontWeight: 700,
          letterSpacing: -2,
        }}
      >
        eV
      </div>
    ),
    {
      ...size,
      fonts: [{ name: "Geist", data: geistBold, weight: 700, style: "normal" }],
    }
  );
}
