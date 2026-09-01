import { HoverLabel } from "@/components/HoverLabel";
import { IconCloud, IconCloudRain, IconSun } from "@/components/icons";
import type { Vaermelding } from "@/lib/vaermelding";

const IKON = { sol: IconSun, sky: IconCloud, regn: IconCloudRain };
const TEKST = { sol: "Sol", sky: "Skyet", regn: "Regn" };

export function VaerBadge({ vaer }: { vaer: Vaermelding }) {
  const Ikon = IKON[vaer.ikon];
  return (
    <HoverLabel tekst={`Værmelding for dagen: ${TEKST[vaer.ikon]}, ${vaer.minGrader}°–${vaer.maxGrader}°`}>
      <span className="inline-flex items-center gap-1 text-primary">
        <Ikon className="h-4 w-4" />
        {vaer.maxGrader}°
      </span>
    </HoverLabel>
  );
}
