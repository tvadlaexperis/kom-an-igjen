export type ProgramPostTid = { navn: string; tidspunkt: Date; sluttTidspunkt: Date | null };

// Delt av opprett- og redigerActions — sluttidspunkt må komme etter start, og hver
// programpost må ligge innenfor hovedarrangementets tidsrom (ikke bare et hint i
// kalender-UI-et via DateTimeField sin minValue/maxValue, som en bruker kan omgå ved
// å taste inn datoen direkte i feltet i stedet for å klikke i kalenderen).
export function validerArrangementTider(
  tidspunkt: Date,
  sluttTidspunkt: Date | null,
  deler: ProgramPostTid[],
): string | null {
  if (sluttTidspunkt && sluttTidspunkt <= tidspunkt) {
    return "Sluttidspunktet må være etter starttidspunktet.";
  }

  for (const del of deler) {
    if (del.tidspunkt < tidspunkt || (sluttTidspunkt && del.tidspunkt > sluttTidspunkt)) {
      return `Programposten «${del.navn}» må ligge innenfor arrangementets tidsrom.`;
    }
    if (del.sluttTidspunkt) {
      if (del.sluttTidspunkt <= del.tidspunkt) {
        return `Programposten «${del.navn}» sitt sluttidspunkt må være etter starttidspunktet.`;
      }
      if (sluttTidspunkt && del.sluttTidspunkt > sluttTidspunkt) {
        return `Programposten «${del.navn}» må ligge innenfor arrangementets tidsrom.`;
      }
    }
  }

  return null;
}
