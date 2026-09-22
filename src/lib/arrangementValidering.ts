// domIndex = posisjonen i det ufiltrerte skjema-arrayet (før ".filter((rad) => rad.navn)"
// i actions.ts/redigerActions.ts), altså samme indeks som ProgramPostRad sine
// `${formId}-del-${index}-navn`-id-er allerede bruker — nødvendig for at delIndex under
// skal kunne peke tilbake til riktig DOM-rad selv når en tom rad er filtrert bort.
export type ProgramPostTid = { navn: string; tidspunkt: Date; sluttTidspunkt: Date | null; domIndex: number };

export type ArrangementTidsfeil = { melding: string; delIndex?: number };

// Delt av opprett- og redigerActions — sluttidspunkt må komme etter start, og hver
// programpost må ligge innenfor hovedarrangementets tidsrom (ikke bare et hint i
// kalender-UI-et via DateTimeField sin minValue/maxValue, som en bruker kan omgå ved
// å taste inn datoen direkte i feltet i stedet for å klikke i kalenderen).
export function validerArrangementTider(
  tidspunkt: Date,
  sluttTidspunkt: Date | null,
  deler: ProgramPostTid[],
): ArrangementTidsfeil | null {
  if (sluttTidspunkt && sluttTidspunkt <= tidspunkt) {
    return { melding: "Sluttidspunktet må være etter starttidspunktet." };
  }

  for (const del of deler) {
    if (del.tidspunkt < tidspunkt || (sluttTidspunkt && del.tidspunkt > sluttTidspunkt)) {
      return {
        melding: `Programposten «${del.navn}» må ligge innenfor arrangementets tidsrom.`,
        delIndex: del.domIndex,
      };
    }
    if (del.sluttTidspunkt) {
      if (del.sluttTidspunkt <= del.tidspunkt) {
        return {
          melding: `Programposten «${del.navn}» sitt sluttidspunkt må være etter starttidspunktet.`,
          delIndex: del.domIndex,
        };
      }
      if (sluttTidspunkt && del.sluttTidspunkt > sluttTidspunkt) {
        return {
          melding: `Programposten «${del.navn}» må ligge innenfor arrangementets tidsrom.`,
          delIndex: del.domIndex,
        };
      }
    }
  }

  return null;
}
