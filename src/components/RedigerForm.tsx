"use client";

import { getLocalTimeZone, toCalendarDateTime, today, type CalendarDateTime } from "@internationalized/date";
import { useActionState, useId, useState } from "react";
import { oppdaterArrangement, type OppdaterArrangementState } from "@/app/(app)/a/[kortkode]/rediger/actions";
import { DateTimeField, tilDatoVerdi } from "@/components/DateTimeField";
import { SubmitButton } from "@/components/SubmitButton";
import { tilSetningsformat } from "@/lib/tekstFormat";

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
  matservering: boolean;
  matType: string | null;
};

type DelRad = { key: string; eksisterendeId?: string };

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
  const [start, setStart] = useState<CalendarDateTime | null>(() =>
    tilDatoVerdi(defaultValues?.tidspunkt.toISOString()),
  );
  const [slutt, setSlutt] = useState<CalendarDateTime | null>(() =>
    tilDatoVerdi(defaultValues?.sluttTidspunkt?.toISOString() ?? null),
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
        <input
          id={`${formId}-del-${index}-sted`}
          name="delarrangementSted"
          type="text"
          defaultValue={defaultValues?.stedNavn ?? undefined}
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
  infotekst,
  allergener,
  sporOmKjoring,
  deler,
}: {
  arrangementId: string;
  kortkode: string;
  tittel: string;
  tidspunkt: Date;
  sluttTidspunkt: Date | null;
  stedNavn: string;
  infotekst: string | null;
  allergener: string[] | null;
  sporOmKjoring: boolean;
  deler: DelVerdier[];
}) {
  const initialState: OppdaterArrangementState = {};
  const [state, formAction] = useActionState(
    oppdaterArrangement.bind(null, arrangementId, kortkode),
    initialState,
  );
  const [delrader, setDelrader] = useState<DelRad[]>(() =>
    deler.map((d) => ({ key: d.id, eksisterendeId: d.id })),
  );
  const formId = useId();

  const [start, setStart] = useState<CalendarDateTime | null>(() => tilDatoVerdi(tidspunkt.toISOString()));
  const [slutt, setSlutt] = useState<CalendarDateTime | null>(() =>
    tilDatoVerdi(sluttTidspunkt?.toISOString() ?? null),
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
            <input
              id={`${formId}-sted`}
              name="stedNavn"
              type="text"
              required
              defaultValue={stedNavn}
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
