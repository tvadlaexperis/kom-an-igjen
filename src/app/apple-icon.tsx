import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

const VINBLA = "#1b2a5e";

export default async function AppleIcon() {
  const fontData = await readFile(
    join(
      process.cwd(),
      "node_modules/@fontsource/instrument-sans/files/instrument-sans-latin-700-normal.woff"
    )
  );
  const fontSize = 38;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "0 22px",
          background: VINBLA,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            fontFamily: "Instrument Sans",
            fontSize,
            fontWeight: 700,
            letterSpacing: -1,
            color: "#ffffff",
          }}
        >
          Kom
          <div
            style={{
              display: "flex",
              position: "relative",
              top: -fontSize * 0.62,
              margin: `0 ${fontSize * 0.04}px`,
              width: fontSize * 0.12,
              height: fontSize * 0.4,
              borderRadius: 999,
              transform: "rotate(45deg)",
              background: "#ffffff",
            }}
          />
          an
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [{ name: "Instrument Sans", data: fontData, weight: 700, style: "normal" }],
    }
  );
}
