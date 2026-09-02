"use client";

import { getLocalTimeZone, toCalendarDateTime, today, type CalendarDateTime } from "@internationalized/date";
import { useActionState, useId, useState } from "react";
import { oppdaterArrangement, type OppdaterArrangementState } from "@/app/(app)/a/[kortkode]/redigerActions";
import { DateTimeField, tilDatoVerdi } from "@/components/DateTimeField";
import { InfoTooltip } from "@/components/InfoTooltip";
import { StedAutocomplete } from "@/components/StedAutocomplete";
import { SubmitButton } from "@/components/SubmitButton";
import { tilSetningsformat } from "@/lib/tekstFormat";
import { tilOsloIso } from "@/lib/tidssone";

function normaliserOnBlur(e: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement>) {
  const normalisert = tilSetningsformat(e.target.value);
  if (normalisert !== e.target.value) e.target.value = normalisert;
}

const inputClass = "w-full rounded-xl bg-background px-4 py-3 text-base text-foreground placeholder:text-foreground/40";
const labelClass = "text-sm font-medium text-foreground/80";
const cardClass = "rounded-2xl bg-surface p-5";

type DelVerdier = {
  id: string;
  navn: string;
  tidspunkt: Date;
  sluttTidspunkt: Date | null;
  stedNavn: string | null;
  stedLat: number | null;
  stedLng: number | null;
  matservering: boolean;
  matType: string | null;
};

type DelRad = { key: string; eksisterendeId?: string };
type SporsmalVerdier = { id: string; tekst: string };
type SporsmalRad = { key: string; eksisterendeId?: string };

function ProgramPostRad({
  formId,
  index,
  eksisterendeId,
  onFjern,
  defaultValues,
  minValue,
  maxValue,
}: {
  formId: string;
  index: number;
  eksisterendeId?: string;
  onFjern: () => void;
  defaultValues?: DelVerdier;
  minValue?: CalendarDateTime | null;
  maxValue?: CalendarDateTime | null;
}) {
  const [matservering, setMatservering] = useState(defaultValues?.matservering ?? false);
  const [start, setStart] = useState<CalendarDateTime | null>(
    // Autoselect: en ny programpost arver hovedarrangementets dato/klokkeslett
    // i stedet for å starte tomt (samme mønster som OpprettForm.tsx).
    () => tilDatoVerdi(defaultValues && tilOsloIso(defaultValues.tidspunkt)) ?? minValue ?? null,
  );
  const [slutt, setSlutt] = useState<CalendarDateTime | null>(() =>
    tilDatoVerdi(defaultValues?.sluttTidspunkt ? tilOsloIso(defaultValues.sluttTidspunkt) : null),
  );

  function handleStartChange(v: CalendarDateTime | null) {
    setStart(v);
    if (!v) return;
    if (slutt === null) {
      setSlutt(v.add({ hours: 5 }));
    } else {
      setSlutt(slutt.set({ year: v.year, month: v.month, day: v.day }));
    }
  }

  return (
    <li className="rounded-xl bg-background p-4">
      {eksisterendeId && <input type="hidden" name="delarrangementId" value={eksisterendeId} />}
      {!eksisterendeId && <input type="hidden" name="delarrangementId" value="" />}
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
          defaultValue={defaultValues?.stedNavn ?? undefined}
          defaultLat={defaultValues?.stedLat ?? null}
          defaultLng={defaultValues?.stedLng ?? null}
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
            <label htmlFor={`${formId}-del-${index}-mattype`} className="sr-only">
              Hva slags mat blir det på programpost {index + 1}?
            </label>
            <input
              id={`${formId}-del-${index}-mattype`}
              name={`delarrangementMatType-${index}`}
              type="text"
              defaultValue={defaultValues?.matType ?? undefined}
              placeholder="Type mat (valgfritt), f.eks. Pizza"
              className={`${inputClass} bg-surface`}
            />
          </>
        )}
      </div>
    </li>
  );
}

// Speiler OpprettForm.tsx sitt felt-oppsett, men mot oppdaterArrangement i stedet for
// opprettArrangement, og med et skjult delarrangementId-felt per programpost slik at
// server-actionen kan diffe innsendingen mot databasen (update/insert/delete).
export function RedigerForm({
  arrangementId,
  kortkode,
  tittel,
  tidspunkt,
  sluttTidspunkt,
  stedNavn,
  stedLat,
  stedLng,
  infotekst,
  allergener,
  sporOmKjoring,
  svarfrist,
  deler,
  sporsmal,
  grupper,
  valgteGruppeIder,
}: {
  arrangementId: string;
  kortkode: string;
  tittel: string;
  tidspunkt: Date;
  sluttTidspunkt: Date | null;
  stedNavn: string;
  stedLat: number | null;
  stedLng: number | null;
  infotekst: string | null;
  allergener: string[] | null;
  sporOmKjoring: boolean;
  svarfrist: Date | null;
  deler: DelVerdier[];
  sporsmal: SporsmalVerdier[];
  grupper: { id: string; navn: string }[];
  valgteGruppeIder: string[];
}) {
  const initialState: OppdaterArrangementState = {};
  const [state, formAction] = useActionState(
    oppdaterArrangement.bind(null, arrangementId, kortkode),
    initialState,
  );
  const [valgteGrupper, setValgteGrupper] = useState<Set<string>>(() => new Set(valgteGruppeIder));

  function toggleGruppe(id: string) {
    setValgteGrupper((s) => {
      const neste = new Set(s);
      if (neste.has(id)) neste.delete(id);
      else neste.add(id);
      return neste;
    });
  }

  // Roving piltastnavigasjon — samme mønster som OpprettForm.tsx sine gruppepiller.
  function handleGruppeKeydown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    const piller = Array.from(
      e.currentTarget.closest("[data-btngruppe]")?.querySelectorAll<HTMLInputElement>('input[type="checkbox"]') ?? [],
    );
    const indeks = piller.indexOf(e.currentTarget);
    if (indeks === -1) return;
    const neste = e.key === "ArrowRight" ? (indeks + 1) % piller.length : (indeks - 1 + piller.length) % piller.length;
    piller[neste]?.focus();
  }
  const [delrader, setDelrader] = useState<DelRad[]>(() =>
    deler.map((d) => ({ key: d.id, eksisterendeId: d.id })),
  );
  const [sporsmalRader, setSporsmalRader] = useState<SporsmalRad[]>(() =>
    sporsmal.map((s) => ({ key: s.id, eksisterendeId: s.id })),
  );
  const formId = useId();

  const [start, setStart] = useState<CalendarDateTime | null>(() => tilDatoVerdi(tilOsloIso(tidspunkt)));
  const [slutt, setSlutt] = useState<CalendarDateTime | null>(() =>
    tilDatoVerdi(sluttTidspunkt ? tilOsloIso(sluttTidspunkt) : null),
  );
  const [svarfristVerdi, setSvarfristVerdi] = useState<CalendarDateTime | null>(() =>
    tilDatoVerdi(svarfrist ? tilOsloIso(svarfrist) : null),
  );

  function handleStartChange(v: CalendarDateTime | null) {
    setStart(v);
    if (!v) return;
    if (slutt === null) {
      setSlutt(v.add({ hours: 5 }));
    } else {
      setSlutt(slutt.set({ year: v.year, month: v.month, day: v.day }));
    }
  }

  function leggTilDelarrangement() {
    setDelrader((rader) => [...rader, { key: `ny-${Date.now()}-${rader.length}` }]);
  }

  function fjernDelarrangement(key: string) {
    setDelrader((rader) => rader.filter((r) => r.key !== key));
  }

  function leggTilSporsmal() {
    setSporsmalRader((rader) => [...rader, { key: `ny-${Date.now()}-${rader.length}` }]);
  }

  function fjernSporsmal(key: string) {
    setSporsmalRader((rader) => rader.filter((r) => r.key !== key));
  }

  return (
    <form action={formAction} className="flex flex-col gap-6">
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
              defaultValue={tittel}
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
              defaultValue={stedNavn}
              defaultLat={stedLat}
              defaultLng={stedLng}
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
              defaultValue={infotekst ?? undefined}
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
              defaultValue={allergener?.join(", ")}
              placeholder="Kommaseparert, f.eks. Skalldyr, Peanøtter"
              className={inputClass}
            />
            <p className="text-xs text-foreground/50">Vises som tags nederst i infoboksen på invitasjonssiden.</p>
          </div>

          <label className="flex items-center gap-2.5 text-sm font-medium text-foreground/80">
            <input
              type="checkbox"
              name="sporOmKjoring"
              defaultChecked={sporOmKjoring}
              className="h-5 w-5 rounded-md accent-primary"
            />
            Jeg må vite om noen kan kjøre
          </label>

          <div className="flex flex-col gap-1.5">
            <DateTimeField
              name="svarfrist"
              label="Svarfrist (valgfritt)"
              value={svarfristVerdi}
              onChange={setSvarfristVerdi}
              minValue={today(getLocalTimeZone())}
              maxValue={start ?? undefined}
            />
            <p className="text-xs text-foreground/50">
              Stenger påmeldingen når fristen er passert. Vi sender automatisk en purremail dagen før til de som
              ikke har svart ennå.
            </p>
          </div>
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
            Ingen programposter. Legg til poster gjestene kan svare ja/nei/kanskje på, f.eks. &quot;Innedag&quot;
            eller &quot;Minigolf&quot;.
          </p>
        ) : (
          <ul className="mt-4 flex flex-col gap-4">
            {delrader.map((rad, i) => (
              <ProgramPostRad
                key={rad.key}
                formId={formId}
                index={i}
                eksisterendeId={rad.eksisterendeId}
                onFjern={() => fjernDelarrangement(rad.key)}
                defaultValues={deler.find((d) => d.id === rad.eksisterendeId)}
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
              tekst="Gjestene svarer ja eller nei på hvert spørsmål når de melder seg på. Du kan også be chatboten på Opprett-siden om å legge til slike spørsmål for deg."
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
            Ingen spørsmål. Legg til egne ja/nei-spørsmål til gjestene, f.eks. &quot;Vil du sitte på med felles
            taxi?&quot;
          </p>
        ) : (
          <ul className="mt-4 flex flex-col gap-3">
            {sporsmalRader.map((rad, i) => (
              <li key={rad.key} className="flex items-center gap-2">
                {rad.eksisterendeId && <input type="hidden" name="sporsmalId" value={rad.eksisterendeId} />}
                {!rad.eksisterendeId && <input type="hidden" name="sporsmalId" value="" />}
                <input
                  name="sporsmalTekst"
                  type="text"
                  defaultValue={sporsmal.find((s) => s.id === rad.eksisterendeId)?.tekst}
                  onBlur={normaliserOnBlur}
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

      {grupper.length > 0 && (
        <div className={cardClass}>
          <h2 className="text-base font-semibold">Hvem er invitert</h2>
          <p className="mt-1 text-xs text-foreground/60">
            {valgteGrupper.size > 0
              ? "Grupper du legger til nå får invitasjonen på e-post automatisk når du lagrer."
              : "Ingen valgt = hele teamet er invitert."}
          </p>
          <ul className="mt-3 flex flex-wrap gap-2" data-btngruppe>
            {grupper.map((g) => {
              const valgt = valgteGrupper.has(g.id);
              return (
                <li key={g.id}>
                  {/* Ekte checkbox, ikke button/aria-pressed-pille — samme begrunnelse
                      som OpprettForm.tsx sine gruppepiller (Safaris "kun tekstfelt"-
                      tastaturnavigering hopper over button/a, men ikke checkbox). */}
                  <label className="inline-flex cursor-pointer items-center rounded-full bg-background px-3 py-1.5 text-sm font-medium text-foreground/70 outline-none transition-colors has-checked:bg-primary has-checked:text-primary-foreground hover:text-foreground has-focus-visible:outline-2 has-focus-visible:outline-primary has-focus-visible:outline-offset-2">
                    <input
                      type="checkbox"
                      checked={valgt}
                      onChange={() => toggleGruppe(g.id)}
                      onKeyDown={handleGruppeKeydown}
                      className="sr-only"
                    />
                    {g.navn}
                  </label>
                  {valgt && <input type="hidden" name="gruppeId" value={g.id} />}
                </li>
              );
            })}
          </ul>
        </div>
      )}

      <div aria-live="polite">
        {state.error && (
          <p className="rounded-xl bg-red-500/10 px-4 py-3 text-sm font-medium text-red-600 dark:text-red-400">
            {state.error}
          </p>
        )}
      </div>

      <SubmitButton pendingText="Lagrer…">Lagre endringer</SubmitButton>
    </form>
  );
}
