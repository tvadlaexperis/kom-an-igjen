import { fjernPasskey, fullforRegistrering, hentMinePasskeyer, startRegistrering } from "@/app/internal/passkey/actions";
import { loggUtInternal } from "@/app/internal/actions";
import { IconLogOut } from "@/components/icons";
import { LeggTilPasskeyKnapp } from "@/components/LeggTilPasskeyKnapp";
import { hentInternalEpost } from "@/lib/internalSesjon";
import { initialerFraEpost, visningsnavnFraEpost } from "@/lib/internalBruker";

export default async function ProfilSide() {
  const epost = await hentInternalEpost();
  const minePasskeyer = epost ? await hentMinePasskeyer() : [];

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-4 rounded-2xl bg-surface p-5">
        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-primary text-lg font-semibold text-primary-foreground">
          {epost ? initialerFraEpost(epost) : "?"}
        </div>
        <div className="min-w-0">
          <h1 className="truncate text-lg font-semibold tracking-tight">
            {epost ? visningsnavnFraEpost(epost) : "Ukjent bruker"}
          </h1>
          <p className="truncate text-sm text-foreground/60">{epost}</p>
        </div>
      </div>

      <LeggTilPasskeyKnapp
        enheter={minePasskeyer}
        actions={{ startRegistrering, fullforRegistrering }}
        fjernPasskey={fjernPasskey}
      />

      <form action={loggUtInternal}>
        <button
          type="submit"
          className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-surface text-sm font-medium text-foreground/70 transition-colors hover:text-red-600 active:opacity-80 dark:hover:text-red-400"
        >
          <IconLogOut className="h-4 w-4" />
          Logg ut
        </button>
      </form>
    </div>
  );
}
