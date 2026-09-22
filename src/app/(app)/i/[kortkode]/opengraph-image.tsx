import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { eq } from "drizzle-orm";
import { ImageResponse } from "next/og";
import { db } from "@/db";
import { arrangementer } from "@/db/schema";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const VINBLA = "#1b2a5e";

async function hentTittel(kortkode: string): Promise<string> {
  try {
    const rader = await db
      .select({ tittel: arrangementer.tittel })
      .from(arrangementer)
      .where(eq(arrangementer.kortkode, kortkode))
      .limit(1);
    return rader[0]?.tittel ?? "Kom´an";
  } catch (err) {
    console.error("opengraph-image hentTittel failed", err);
    return "Kom´an";
  }
}

export default async function InvitasjonOpengraphImage({ params }: { params: Promise<{ kortkode: string }> }) {
  const { kortkode } = await params;
  const [tittel, fontDir] = await Promise.all([
    hentTittel(kortkode),
    Promise.resolve(join(process.cwd(), "node_modules/geist/dist/fonts/geist-sans")),
  ]);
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
          background: VINBLA,
          padding: "0 80px",
        }}
      >
        <div
          style={{
            display: "flex",
            color: "rgba(255,255,255,0.65)",
            fontSize: 28,
            fontWeight: 400,
            letterSpacing: -0.5,
            marginBottom: 24,
          }}
        >
          Du er invitert til
        </div>
        <div
          style={{
            display: "flex",
            color: "#ffffff",
            fontSize: 66,
            fontWeight: 700,
            letterSpacing: -2,
            textAlign: "center",
            lineHeight: 1.15,
          }}
        >
          {tittel}
        </div>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            color: "rgba(255,255,255,0.75)",
            fontSize: 26,
            fontWeight: 400,
            marginTop: 40,
          }}
        >
          Svar på invitasjonen i Kom´an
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
