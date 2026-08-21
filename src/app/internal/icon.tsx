import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

export const size = { width: 64, height: 64 };
export const contentType = "image/png";

const CHARCOAL = "#111318";

export default async function InternalIcon() {
  const geistMonoBold = await readFile(
    join(process.cwd(), "node_modules/geist/dist/fonts/geist-mono/GeistMono-Bold.ttf")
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
          background: CHARCOAL,
          color: "#ffffff",
          fontSize: 30,
          fontWeight: 700,
          letterSpacing: -1,
        }}
      >
        eV_
      </div>
    ),
    {
      ...size,
      fonts: [{ name: "Geist Mono", data: geistMonoBold, weight: 700, style: "normal" }],
    }
  );
}
