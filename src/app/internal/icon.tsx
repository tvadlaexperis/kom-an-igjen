import { ImageResponse } from "next/og";

export const size = { width: 64, height: 64 };
export const contentType = "image/png";

const GRA = "#8e8e93";
const VINBLA = "#1b2a5e";

export default function InternalIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: GRA,
          borderRadius: 16,
        }}
      >
        <div
          style={{
            display: "flex",
            width: 10,
            height: 34,
            borderRadius: 999,
            transform: "rotate(45deg)",
            background: VINBLA,
          }}
        />
      </div>
    ),
    size
  );
}
