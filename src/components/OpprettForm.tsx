"use client";

import {
  getLocalTimeZone,
  toCalendarDateTime,
  today,
  type CalendarDateTime,
} from "@internationalized/date";
import { useActionState, useId, useState } from "react";
import {
  opprettArrangement,
  type OpprettArrangementState,
} from "@/app/(app)/[orgSlug]/opprett/actions";
import type { UtkastData } from "@/app/(app)/[orgSlug]/opprett/chatActions";
import { DateTimeField, tilDatoVerdi } from "@/components/DateTimeField";
import { IconAlertTriangle, IconChevronDown } from "@/components/icons";
import { InfoTooltip } from "@/components/InfoTooltip";
import { StedAutocomplete } from "@/components/StedAutocomplete";
import { SubmitButton } from "@/components/SubmitButton";
import { tilSetningsformat } from "@/lib/tekstFormat";

function tilNorskListe(deler: string[]): string {
  if (deler.length <= 1) return deler.join("");
  return `${deler.slice(0, -1).join(", ")} og ${deler.at(-1)}`;
}

function normaliserOnBlur(
  e: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement>,
) {
  const normalisert = tilSetningsformat(e.target.value);
  if (normalisert !== e.target.value) e.target.value = normalisert;
}

const inputClass =
  "w-full rounded-xl bg-background px-4 py-3 text-base text-foreground placeholder:text-foreground/40";
const labelClass = "text-sm font-medium text-foreground/80";
const cardClass = "rounded-2xl bg-surface p-5";

type DelRad = { key: string };
type SporsmalRad = { key: string; tekst?: string };
type ProgramUtkast = NonNullable<UtkastData["program"]>[number];

const initialState: OpprettArrangementState = {};

function ProgramPostRad({
  formId,
  index,
  onFjern,
  defaultValues,
  minValue,
  maxValue,
}: {
  formId: string;
  index: number;
  onFjern: () => void;
  defaultValues?: ProgramUtkast;
  minValue?: CalendarDateTime | null;
  maxValue?: CalendarDateTime | null;
}) {
  const [matservering, setMatservering] = useState(
    defaultValues?.matservering ?? false,
  );
  const [start, setStart] = useState<CalendarDateTime | null>(() =>
    tilDatoVerdi(defaultValues?.tidspunkt),
  );
  const [slutt, setSlutt] = useState<CalendarDateTime | null>(() =>
    tilDatoVerdi(defaultValues?.sluttTidspunkt),
  );

  function handleStartChange(v: CalendarDateTime | null) {
    setStart(v);
    if (!v) return;
    if (slutt === null) {
      // Så man slipper å klikke seg fram til samme dato på nytt for sluttfeltet.
      setSlutt(v.add({ hours: 5 }));
    } else {
      // Sluttdatoen følger startdatoens dag automatisk (nesten alltid samme dag),
      // men beholder sitt eget klokkeslett hvis det allerede var satt.
      setSlutt(slutt.set({ year: v.year, month: v.month, day: v.day }));
    }
  }

  return (
    <li className="rounded-xl bg-background p-4">
      <div className="flex flex-col gap-3">
        <div className="flex items-start justify-between gap-3">
          <label htmlFor={`${formId}-del-${index}-navn`} className="sr-only">
            Navn på programpost {index + 1}
          </label>
          <input
            id={`${formId}-del-${index}-navn`}
            name="delarrangementNavn"
            type="text"
            required
            defaultValue={defaultValues?.navn}
            onBlur={normaliserOnBlur}
            placeholder="Navn, f.eks. Minigolf"
            className={`${inputClass} bg-surface`}
          />
          <button
            type="button"
            onClick={onFjern}
            aria-label={`Fjern programpost ${index + 1}`}
            className="mt-1 shrink-0 rounded-md text-sm font-medium text-foreground/40 transition-colors active:text-foreground/70"
          >
            Fjern
          </button>
        </div>

        <div className="flex flex-col gap-3">
          <DateTimeField
            name="delarrangementTidspunkt"
            label="Starter"
            required
            bg="bg-surface"
            value={start}
            onChange={handleStartChange}
            minValue={minValue ?? undefined}
            maxValue={maxValue ?? undefined}
          />
          <DateTimeField
            name="delarrangementSluttTidspunkt"
            label="Slutter (valgfritt)"
            bg="bg-surface"
            value={slutt}
            onChange={setSlutt}
            minValue={start ?? minValue ?? undefined}
            maxValue={maxValue ?? undefined}
          />
        </div>

        <label htmlFor={`${formId}-del-${index}-sted`} className="sr-only">
          Sted for programpost {index + 1}
        </label>
        <StedAutocomplete
          id={`${formId}-del-${index}-sted`}
          name="delarrangementSted"
          latName="delarrangementStedLat"
          lngName="delarrangementStedLng"
          defaultValue={defaultValues?.stedNavn}
          placeholder="Sted (valgfritt — arver hovedarrangementets hvis tomt)"
          className={`${inputClass} bg-surface`}
        />

        <label className="flex items-center gap-2.5 text-sm font-medium text-foreground/80">
          <input
            type="checkbox"
            name={`delarrangementMatservering-${index}`}
            checked={matservering}
            onChange={(e) => setMatservering(e.target.checked)}
            className="h-5 w-5 rounded-md accent-primary"
          />
          Blir det matservering?
        </label>

        {matservering && (
          <>
            <label
              htmlFor={`${formId}-del-${index}-mattype`}
              className="sr-only"
            >
              Hva slags mat blir det på programpost {index + 1}?
            </label>
            <input
              id={`${formId}-del-${index}-mattype`}
              name={`delarrangementMatType-${index}`}
              type="text"
              defaultValue={defaultValues?.matType}
              placeholder="Type mat (valgfritt), f.eks. Pizza"
              className={`${inputClass} bg-surface`}
            />
          </>
        )}
      </div>
    </li>
  );
}

export function OpprettForm({
  organisasjonId,
  defaultVerdier,
  forslagId,
  grupper,
  medlemmer,
  className,
}: {
  organisasjonId: string;
  defaultVerdier?: UtkastData;
  forslagId?: string;
  grupper?: { id: string; navn: string }[];
  medlemmer?: { id: string; navn: string; harEpost: boolean; gruppeId: string | null }[];
  className?: string;
}) {
  const [state, formAction] = useActionState(
    opprettArrangement.bind(null, organisasjonId),
    initialState,
  );
  const [valgteGrupper, setValgteGrupper] = useState<Set<string>>(
    () => new Set((grupper ?? []).filter((g) => /konsulent|administrasjon/i.test(g.navn)).map((g) => g.id)),
  );
  function toggleGruppe(id: string) {
    setValgteGrupper((forrige) => {
      const neste = new Set(forrige);
      if (neste.has(id)) neste.delete(id);
      else neste.add(id);
      return neste;
    });
  }
  // Ingen grupper valgt = hele teamet inviteres (samme regel som hentInvitertRoster
  // bruker server-side) — så "mangler e-post"-scopet må følge akkurat den regelen.
  const inviterte =
    valgteGrupper.size > 0 ? (medlemmer ?? []).filter((m) => m.gruppeId && valgteGrupper.has(m.gruppeId)) : (medlemmer ?? []);
  const manglerEpost = inviterte.filter((m) => !m.harEpost);
  const [delrader, setDelrader] = useState<DelRad[]>(() =>
    (defaultVerdier?.program ?? []).map((_, i) => ({ key: `utkast-${i}` })),
  );
  const [sporsmalRader, setSporsmalRader] = useState<SporsmalRad[]>(() =>
    (defaultVerdier?.sporsmal ?? []).map((s, i) => ({ key: `utkast-${i}`, tekst: s.tekst })),
  );
  const formId = useId();

  const [start, setStart] = useState<CalendarDateTime | null>(() =>
    tilDatoVerdi(defaultVerdier?.tidspunkt),
  );
  const [slutt, setSlutt] = useState<CalendarDateTime | null>(() =>
    tilDatoVerdi(defaultVerdier?.sluttTidspunkt),
  );

  function handleStartChange(v: CalendarDateTime | null) {
    setStart(v);
    if (!v) return;
    if (slutt === null) {
      // Så man slipper å klikke seg fram til samme dato på nytt for sluttfeltet.
      setSlutt(v.add({ hours: 5 }));
    } else {
      // Sluttdatoen følger startdatoens dag automatisk (nesten alltid samme dag),
      // men beholder sitt eget klokkeslett hvis det allerede var satt.
      setSlutt(slutt.set({ year: v.year, month: v.month, day: v.day }));
    }
  }

  function leggTilDelarrangement() {
    setDelrader((rader) => [
      ...rader,
      { key: `${Date.now()}-${rader.length}` },
    ]);
  }

  function fjernDelarrangement(key: string) {
    setDelrader((rader) => rader.filter((r) => r.key !== key));
  }

  function leggTilSporsmal() {
    setSporsmalRader((rader) => [...rader, { key: `${Date.now()}-${rader.length}` }]);
  }

  function fjernSporsmal(key: string) {
    setSporsmalRader((rader) => rader.filter((r) => r.key !== key));
  }

  return (
    <form
      action={formAction}
      className={`flex flex-col gap-6 ${className ?? ""}`}
    >
      {forslagId && <input type="hidden" name="forslagId" value={forslagId} />}
      <div className={cardClass}>
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label htmlFor={`${formId}-tittel`} className={labelClass}>
              Tittel
            </label>
            <input
              id={`${formId}-tittel`}
              name="tittel"
              type="text"
              required
              defaultValue={defaultVerdier?.tittel}
              onBlur={normaliserOnBlur}
              placeholder="F.eks. Innedag + minigolf"
              className={inputClass}
            />
          </div>

          <div className="flex flex-col gap-4">
            <DateTimeField
              name="tidspunkt"
              label="Starter"
              required
              value={start}
              onChange={handleStartChange}
              minValue={today(getLocalTimeZone())}
            />
            <DateTimeField
              name="sluttTidspunkt"
              label="Slutter (valgfritt)"
              value={slutt}
              onChange={setSlutt}
              minValue={start ?? today(getLocalTimeZone())}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor={`${formId}-sted`} className={labelClass}>
              Sted
            </label>
            <StedAutocomplete
              id={`${formId}-sted`}
              name="stedNavn"
              latName="stedLat"
              lngName="stedLng"
              required
              defaultValue={defaultVerdier?.stedNavn}
              placeholder="Adresse eller stedsnavn"
              className={inputClass}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor={`${formId}-infotekst`} className={labelClass}>
              Infotekst (valgfritt)
            </label>
            <textarea
              id={`${formId}-infotekst`}
              name="infotekst"
              rows={4}
              defaultValue={defaultVerdier?.infotekst}
              onBlur={normaliserOnBlur}
              placeholder="Velkomsthilsen og praktisk info gjestene bør vite før de kommer"
              className={`${inputClass} resize-y`}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor={`${formId}-allergener`} className={labelClass}>
              Allergivarsler (valgfritt)
            </label>
            <input
              id={`${formId}-allergener`}
              name="allergener"
              type="text"
              defaultValue={defaultVerdier?.allergener?.join(", ")}
              placeholder="Kommaseparert, f.eks. Skalldyr, Peanøtter"
              className={inputClass}
            />
            <p className="text-xs text-foreground/50">
              Vises som tags nederst i infoboksen på invitasjonssiden.
            </p>
          </div>

          <label className="flex items-center gap-2.5 text-sm font-medium text-foreground/80">
            <input
              type="checkbox"
              name="sporOmKjoring"
              defaultChecked={defaultVerdier?.sporOmKjoring}
              className="h-5 w-5 rounded-md accent-primary"
            />
            Jeg må vite om noen kan kjøre
          </label>
        </div>
      </div>

      <div className={cardClass}>
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold">Program</h2>
          <button
            type="button"
            onClick={leggTilDelarrangement}
            className="rounded-full bg-primary/10 px-4 py-2 text-sm font-medium text-primary transition-colors active:bg-primary/20"
          >
            + Legg til
          </button>
        </div>

        {delrader.length === 0 ? (
          <p className="mt-3 text-sm text-foreground/50">
            Valgfritt — legg til programposter gjestene kan svare ja/nei/kanskje
            på, f.eks. &quot;Innedag&quot; eller &quot;Minigolf&quot;. Blir det
            servert mat på en post, kan du hake av og skrive hva slags mat.
          </p>
        ) : (
          <ul className="mt-4 flex flex-col gap-4">
            {delrader.map((rad, i) => (
              <ProgramPostRad
                key={rad.key}
                formId={formId}
                index={i}
                onFjern={() => fjernDelarrangement(rad.key)}
                defaultValues={defaultVerdier?.program?.[i]}
                minValue={start ?? toCalendarDateTime(today(getLocalTimeZone()))}
                maxValue={slutt}
              />
            ))}
          </ul>
        )}
      </div>

      <div className={cardClass}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <h2 className="text-base font-semibold">Generelle spørsmål</h2>
            <InfoTooltip
              label="Om generelle spørsmål"
              tekst="Gjestene svarer ja eller nei på hvert spørsmål når de melder seg på. Du kan også be chatboten over om å legge til slike spørsmål for deg."
            />
          </div>
          <button
            type="button"
            onClick={leggTilSporsmal}
            className="rounded-full bg-primary/10 px-4 py-2 text-sm font-medium text-primary transition-colors active:bg-primary/20"
          >
            + Legg til
          </button>
        </div>

        {sporsmalRader.length === 0 ? (
          <p className="mt-3 text-sm text-foreground/50">
            Valgfritt — still egne ja/nei-spørsmål til gjestene, f.eks. &quot;Vil du
            sitte på med felles taxi?&quot;
          </p>
        ) : (
          <ul className="mt-4 flex flex-col gap-3">
            {sporsmalRader.map((rad, i) => (
              <li key={rad.key} className="flex items-center gap-2">
                <input
                  name="sporsmalTekst"
                  type="text"
                  defaultValue={rad.tekst}
                  placeholder="F.eks. Vil du sitte på med felles taxi?"
                  className={`${inputClass} flex-1`}
                />
                <button
                  type="button"
                  onClick={() => fjernSporsmal(rad.key)}
                  aria-label={`Fjern spørsmål ${i + 1}`}
                  title="Fjern spørsmål"
                  className="shrink-0 rounded-md text-sm font-medium text-foreground/40 transition-colors active:text-foreground/70"
                >
                  Fjern
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {grupper && grupper.length > 0 && (
        <div className={cardClass}>
          <h2 className="text-base font-semibold">Hvem er invitert</h2>
          <p className="mt-1 text-xs text-foreground/60">
            {valgteGrupper.size > 0
              ? `E-post sendes automatisk til ${tilNorskListe(
                  grupper.filter((g) => valgteGrupper.has(g.id)).map((g) => g.navn),
                )}.`
              : "Ingen valgt = hele teamet inviteres automatisk på e-post."}
          </p>
          <details className="group mt-1">
            <summary className="inline-flex cursor-pointer list-none items-center gap-1 text-xs font-medium text-primary outline-none [&::-webkit-details-marker]:hidden">
              Vis hvem ({inviterte.length})
              <IconChevronDown className="h-3.5 w-3.5 transition-transform group-open:rotate-180" />
            </summary>
            <ul className="mt-2 flex flex-wrap gap-1.5">
              {inviterte.map((m) => (
                <li
                  key={m.id}
                  className="rounded-full bg-background px-2.5 py-1 text-xs text-foreground/70"
                >
                  {m.navn}
                </li>
              ))}
            </ul>
          </details>
          <ul className="mt-3 flex flex-wrap gap-2">
            {grupper.map((g) => (
              <li key={g.id}>
                <label className="flex cursor-pointer items-center gap-1.5 rounded-full bg-background px-3 py-1.5 text-sm font-medium text-foreground/70 has-checked:bg-primary has-checked:text-primary-foreground hover:text-foreground">
                  <input
                    type="checkbox"
                    name="gruppeId"
                    value={g.id}
                    checked={valgteGrupper.has(g.id)}
                    onChange={() => toggleGruppe(g.id)}
                    className="sr-only"
                  />
                  {g.navn}
                </label>
              </li>
            ))}
          </ul>
          {manglerEpost.length > 0 && (
            <div className="mt-3 flex items-start gap-2 rounded-xl bg-amber-500/10 px-4 py-3">
              <IconAlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
              <p className="text-sm text-amber-700 dark:text-amber-400">
                {manglerEpost.length === 1 ? "1 person" : `${manglerEpost.length} personer`} mangler registrert
                e-post og får ikke invitasjonen på mail: {manglerEpost.map((m) => m.navn).join(", ")}. Legg til
                e-post på Medlemmer-siden, eller send dem SMS-teksten fra arrangørsiden i etterkant.
              </p>
            </div>
          )}
        </div>
      )}

      <div aria-live="polite">
        {state.error && (
          <p className="rounded-xl bg-red-500/10 px-4 py-3 text-sm font-medium text-red-600 dark:text-red-400">
            {state.error}
          </p>
        )}
      </div>

      <SubmitButton>Opprett arrangement</SubmitButton>
    </form>
  );
}
