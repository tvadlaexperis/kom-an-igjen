import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

// Generisk (ikke enhets-spesifikk) apple-touch-startup-image, referert fra
// layout.tsx sin appleWebApp.startupImage. iOS strekker/beskjærer dette til å
// dekke skjermen når PWA-en åpnes fra hjemskjermen — uten denne viser iOS en
// helt blank hvit skjerm til JS har rukket å hydrere. Én generisk splash
// (fremfor et helt sett med enhets-spesifikke media query-varianter) er en
// bevisst 80/20-avveining: dekker "blank hvit skjerm"-problemet fullt ut,
// uten å måtte generere/vedlikeholde 10+ bildestørrelser.
export const size = { width: 1284, height: 2778 };
export const contentType = "image/png";

const BAKGRUNN = "#f5f5f7";
const VINBLA = "#1b2a5e";

export async function GET() {
  const fontData = await readFile(
    join(process.cwd(), "node_modules/@fontsource/instrument-sans/files/instrument-sans-latin-700-normal.woff"),
  );
  const fontSize = 96;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: BAKGRUNN,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            fontFamily: "Instrument Sans",
            fontSize,
            fontWeight: 700,
            letterSpacing: -2,
            color: VINBLA,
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
              background: VINBLA,
            }}
          />
          an
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [{ name: "Instrument Sans", data: fontData, weight: 700, style: "normal" }],
    },
  );
}
