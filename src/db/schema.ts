import { sql } from "drizzle-orm";
import { sqliteTable, text, real, integer, uniqueIndex } from "drizzle-orm/sqlite-core";

export const svarStatus = ["ja", "nei", "kanskje"] as const;
export type SvarStatus = (typeof svarStatus)[number];

export const kjoringStatus = ["kjorer_ikke", "kjorer_uten_plass", "kjorer_med_plass", "trenger_skyss"] as const;
export type KjoringStatus = (typeof kjoringStatus)[number];

export const organisasjoner = sqliteTable("organisasjoner", {
  id: text("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  navn: text("navn").notNull(),
  adminPassordHash: text("admin_passord_hash").notNull(),
  opprettet: integer("opprettet", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`),
});

export const arrangementer = sqliteTable("arrangementer", {
  id: text("id").primaryKey(),
  organisasjonId: text("organisasjon_id")
    .notNull()
    .references(() => organisasjoner.id, { onDelete: "cascade" }),
  kortkode: text("kortkode").notNull().unique(),
  tittel: text("tittel").notNull(),
  tidspunkt: integer("tidspunkt", { mode: "timestamp" }).notNull(),
  sluttTidspunkt: integer("slutt_tidspunkt", { mode: "timestamp" }),
  stedNavn: text("sted_navn").notNull(),
  stedLat: real("sted_lat"),
  stedLng: real("sted_lng"),
  infotekst: text("infotekst"),
  allergener: text("allergener", { mode: "json" }).$type<string[]>(),
  sporOmKjoring: integer("spor_om_kjoring", { mode: "boolean" }).notNull().default(false),
  svarfrist: integer("svarfrist", { mode: "timestamp" }),
  purremailSendt: integer("purremail_sendt", { mode: "timestamp" }),
  paminnelseSendt: integer("paminnelse_sendt", { mode: "timestamp" }),
  opprettet: integer("opprettet", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`),
});

export const delarrangementer = sqliteTable("delarrangementer", {
  id: text("id").primaryKey(),
  arrangementId: text("arrangement_id")
    .notNull()
    .references(() => arrangementer.id, { onDelete: "cascade" }),
  navn: text("navn").notNull(),
  tidspunkt: integer("tidspunkt", { mode: "timestamp" }).notNull(),
  sluttTidspunkt: integer("slutt_tidspunkt", { mode: "timestamp" }),
  stedNavn: text("sted_navn"),
  stedLat: real("sted_lat"),
  stedLng: real("sted_lng"),
  matservering: integer("matservering", { mode: "boolean" }).notNull().default(false),
  matType: text("mat_type"),
});

export const personer = sqliteTable(
  "personer",
  {
    id: text("id").primaryKey(),
    organisasjonId: text("organisasjon_id")
      .notNull()
      .references(() => organisasjoner.id, { onDelete: "cascade" }),
    navn: text("navn").notNull(),
    epost: text("epost"),
    telefon: text("telefon"),
    allergier: text("allergier", { mode: "json" }).$type<string[]>().notNull().default([]),
    verified: integer("verified", { mode: "boolean" }).notNull().default(true),
    // Håndhever INGENTING ennå — kun lagret/vist (badge på profilsiden, markør i
    // MedlemsListe). Send/slett virker fortsatt for enhver innlogget økt uansett
    // dette flagget. Se validated-roaming-falcon.md Del 6.
    erAdmin: integer("er_admin", { mode: "boolean" }).notNull().default(false),
    opprettet: integer("opprettet", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
    sistOppdatert: integer("sist_oppdatert", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
  },
  (table) => [uniqueIndex("personer_organisasjon_epost_idx").on(table.organisasjonId, table.epost)],
);

// Grupper innenfor en organisasjons delte personroster (f.eks. "Senior Konsulenter",
// "Academy", "Administrasjon") — brukes til å avgrense hvem som er invitert til et
// gitt arrangement, se `arrangementGrupper`. En person kan tilhøre flere grupper.
export const grupper = sqliteTable("grupper", {
  id: text("id").primaryKey(),
  organisasjonId: text("organisasjon_id")
    .notNull()
    .references(() => organisasjoner.id, { onDelete: "cascade" }),
  navn: text("navn").notNull(),
  opprettet: integer("opprettet", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`),
});

export const personGrupper = sqliteTable(
  "person_grupper",
  {
    id: text("id").primaryKey(),
    personId: text("person_id")
      .notNull()
      .references(() => personer.id, { onDelete: "cascade" }),
    gruppeId: text("gruppe_id")
      .notNull()
      .references(() => grupper.id, { onDelete: "cascade" }),
  },
  (table) => [uniqueIndex("person_grupper_idx").on(table.personId, table.gruppeId)],
);

export const svar = sqliteTable(
  "svar",
  {
    id: text("id").primaryKey(),
    personId: text("person_id")
      .notNull()
      .references(() => personer.id, { onDelete: "cascade" }),
    delarrangementId: text("delarrangement_id")
      .notNull()
      .references(() => delarrangementer.id, { onDelete: "cascade" }),
    status: text("status", { enum: svarStatus }).notNull(),
  },
  (table) => [uniqueIndex("svar_person_delarrangement_idx").on(table.personId, table.delarrangementId)],
);

// Anonyme aktivitetsforslag sendt inn av ansatte via /[orgSlug]/forslag (f.eks. via QR-kode
// i fellesarealer). `ip` brukes kun til rate-limiting, aldri vist i UI. `brukt` settes til
// true når arrangøren faktisk oppretter et arrangement basert på forslaget via chatboten.
export const aktivitetsforslag = sqliteTable("aktivitetsforslag", {
  id: text("id").primaryKey(),
  organisasjonId: text("organisasjon_id")
    .notNull()
    .references(() => organisasjoner.id, { onDelete: "cascade" }),
  tekst: text("tekst").notNull(),
  ip: text("ip"),
  brukt: integer("brukt", { mode: "boolean" }).notNull().default(false),
  opprettet: integer("opprettet", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`),
});

// Feillogg for eksterne tjenester (chatbot, geokoding, værmelding) — skrevet til fra
// eksisterende catch-blokker der feilen allerede fanges. Vises i Koman Internal (/internal/logger).
export const hendelseslogg = sqliteTable("hendelseslogg", {
  id: text("id").primaryKey(),
  tjeneste: text("tjeneste").notNull(), // "chatbot" | "geokoding" | "epost" | "vaermelding"
  melding: text("melding").notNull(),
  detaljer: text("detaljer", { mode: "json" }).$type<Record<string, unknown>>(),
  opprettet: integer("opprettet", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`),
});

// Cachet status for tjenester som er for dyre/trege å sjekke live på hver sidevisning.
// Kun "chatbot" caches her — databasen sjekkes alltid live (se src/lib/helsesjekk.ts).
export const tjenestestatus = sqliteTable("tjenestestatus", {
  tjeneste: text("tjeneste").primaryKey(),
  oppe: integer("oppe", { mode: "boolean" }).notNull(),
  sjekketTid: integer("sjekket_tid", { mode: "timestamp" }).notNull(),
  detaljer: text("detaljer"),
});

export const forbedringsforslagStatus = ["ny", "shortlistet", "pagar", "ferdig", "forkastet"] as const;
export type ForbedringsforslagStatus = (typeof forbedringsforslagStatus)[number];

// Tilbakemelding om selve Koman-appen (ikke org-scopet, i motsetning til
// aktivitetsforslag som gjelder sosiale aktiviteter for én organisasjon). Sendes inn
// anonymt via /tilbakemelding, forvaltes som en enkel oppgavetavle i Koman Internal.
export const forbedringsforslag = sqliteTable("forbedringsforslag", {
  id: text("id").primaryKey(),
  tekst: text("tekst").notNull(),
  status: text("status", { enum: forbedringsforslagStatus }).notNull().default("ny"),
  ip: text("ip"),
  eier: text("eier"), // e-post fra INTERNAL_ALLOWLIST_EPOSTER, nullable — "Ikke tildelt" i UI
  opprettet: integer("opprettet", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`),
  oppdatert: integer("oppdatert", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`),
});

// Insert-only historikk — nyeste rad er gjeldende "månedens ansatt". Bevisst
// fritekst (ikke koblet til en organisasjons gjesteroster), siden /internal
// er cross-org.
export const manedensAnsatt = sqliteTable("manedens_ansatt", {
  id: text("id").primaryKey(),
  navn: text("navn").notNull(),
  begrunnelse: text("begrunnelse"),
  opprettet: integer("opprettet", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`),
});

// Liten, team-intern oppslagstavle — kun synlig i /internal, ingen offentlig side.
export const internNyheter = sqliteTable("intern_nyheter", {
  id: text("id").primaryKey(),
  tittel: text("tittel").notNull(),
  tekst: text("tekst").notNull(),
  opprettet: integer("opprettet", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`),
});

// Singleton-rad (id er alltid "hoved") med hele /om-oss-sidens innhold som ett
// fritekstfelt, redigerbart fra /internal/om-oss. Fysisk tabellnavn "presse_innhold"
// er bevisst uendret (opprinnelig navn før /presse og /om-oss ble slått sammen) for
// å slippe en rename-migrasjon på en tabell som allerede har live redigert innhold.
// src/lib/presseInnhold.ts har en hardkodet fallback-tekst for tilfellet raden ikke
// finnes ennå eller DB feiler, jf. global regel om try/catch + brukersynlig fallback
// for eksterne data.
export const presseInnhold = sqliteTable("presse_innhold", {
  id: text("id").primaryKey(),
  tekst: text("tekst").notNull(),
  oppdatert: integer("oppdatert", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`),
});

// Overordnet "kommer du?"-svar for hele arrangementet, uavhengig av programposter.
// Adskilt fra `svar` (som er per programpost) siden et arrangement kan ha null
// programposter og likevel trenge et sted å lagre om gjesten kommer eller ikke.
export const arrangementSvar = sqliteTable(
  "arrangement_svar",
  {
    id: text("id").primaryKey(),
    personId: text("person_id")
      .notNull()
      .references(() => personer.id, { onDelete: "cascade" }),
    arrangementId: text("arrangement_id")
      .notNull()
      .references(() => arrangementer.id, { onDelete: "cascade" }),
    status: text("status", { enum: svarStatus }).notNull(),
    kjoring: text("kjoring", { enum: kjoringStatus }),
    kjoringPlasser: integer("kjoring_plasser"),
    kommentar: text("kommentar"),
    // Brukes av notifikasjonsbjellen (OrgVarselBjelle) til å sortere/utløpe "X kommer på Y"-
    // varsler — settes eksplisitt i app-koden ved både insert og status-endring (sendSvar),
    // ikke via DB-default: SQLite tillater ikke et ikke-konstant ALTER TABLE ADD COLUMN-
    // default (f.eks. unixepoch()) på en eksisterende tabell, kun ved CREATE TABLE. Nullable
    // for å garantere en additiv ALTER TABLE-push (rader fra før migrasjonen har null her,
    // som naturlig faller ut av notifikasjonsbjellens 24-timers utløpsfilter).
    sistOppdatert: integer("sist_oppdatert", { mode: "timestamp" }),
  },
  (table) => [uniqueIndex("arrangement_svar_person_arrangement_idx").on(table.personId, table.arrangementId)],
);

// Avgrenser hvem som er invitert til et arrangement til bestemte grupper (se `grupper`).
// Ingen rader for et arrangement = ingen avgrensning = hele organisasjonens roster er
// invitert (dagens/eksisterende oppførsel, bevisst bakoverkompatibelt).
export const arrangementGrupper = sqliteTable(
  "arrangement_grupper",
  {
    id: text("id").primaryKey(),
    arrangementId: text("arrangement_id")
      .notNull()
      .references(() => arrangementer.id, { onDelete: "cascade" }),
    gruppeId: text("gruppe_id")
      .notNull()
      .references(() => grupper.id, { onDelete: "cascade" }),
  },
  (table) => [uniqueIndex("arrangement_grupper_idx").on(table.arrangementId, table.gruppeId)],
);

// Enkeltpersoner arrangøren eksplisitt har fjernet fra et arrangements gjesteliste
// (krysset bort i "Hvem er invitert"), selv om gruppen deres er invitert.
// hentInvitertRoster filtrerer disse bort, så de får verken invitasjon eller påminnelser.
export const arrangementUnntak = sqliteTable(
  "arrangement_unntak",
  {
    id: text("id").primaryKey(),
    arrangementId: text("arrangement_id")
      .notNull()
      .references(() => arrangementer.id, { onDelete: "cascade" }),
    personId: text("person_id")
      .notNull()
      .references(() => personer.id, { onDelete: "cascade" }),
  },
  (table) => [uniqueIndex("arrangement_unntak_idx").on(table.arrangementId, table.personId)],
);

// Arrangørens egendefinerte ja/nei-spørsmål til gjestene (f.eks. "Vil du delta i
// aktivitetskonkurransen?"), uavhengig av programposter. Flere spørsmål per
// arrangement støttes, i motsetning til arrangementSvar/svar som har faste felt.
export const arrangementSporsmal = sqliteTable("arrangement_sporsmal", {
  id: text("id").primaryKey(),
  arrangementId: text("arrangement_id")
    .notNull()
    .references(() => arrangementer.id, { onDelete: "cascade" }),
  tekst: text("tekst").notNull(),
  rekkefolge: integer("rekkefolge").notNull().default(0),
});

export const sporsmalSvar = sqliteTable(
  "sporsmal_svar",
  {
    id: text("id").primaryKey(),
    personId: text("person_id")
      .notNull()
      .references(() => personer.id, { onDelete: "cascade" }),
    sporsmalId: text("sporsmal_id")
      .notNull()
      .references(() => arrangementSporsmal.id, { onDelete: "cascade" }),
    svar: integer("svar", { mode: "boolean" }).notNull(),
  },
  (table) => [uniqueIndex("sporsmal_svar_person_sporsmal_idx").on(table.personId, table.sporsmalId)],
);

// Anmeldelser av selve Koman-appen — stjerner + fritekst + anbefaler-spørsmål,
// vist i en marquee på forsiden. Ikke org-scopet, samme mønster som
// forbedringsforslag/aktivitetsforslag (global tilbakemelding). Vises med én
// gang, ingen godkjenningskø.
export const anmeldelser = sqliteTable("anmeldelser", {
  id: text("id").primaryKey(),
  stjerner: integer("stjerner").notNull(),
  avsender: text("avsender"),
  tekst: text("tekst").notNull(),
  anbefaler: integer("anbefaler", { mode: "boolean" }).notNull(),
  ip: text("ip"),
  opprettet: integer("opprettet", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`),
});

// Passkeys (biometrisk pålogging) for /internal-innlogging, ved siden av magic-link.
// epost er identiteten — ingen egen brukertabell, se src/lib/internalBruker.ts.
// Tilgang re-sjekkes mot erTillattEpost() ved HVER innlogging, ikke bare ved
// registrering, så en credential alene gir aldri tilgang uavhengig av allowlisten.
export const internalPasskey = sqliteTable("internal_passkey", {
  id: text("id").primaryKey(),
  epost: text("epost").notNull(),
  credentialId: text("credential_id").notNull().unique(),
  publicKey: text("public_key").notNull(),
  counter: integer("counter").notNull().default(0),
  enhetNavn: text("enhet_navn"),
  opprettet: integer("opprettet", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`),
  sistBrukt: integer("sist_brukt", { mode: "timestamp" }),
});

// Passkeys for navngitt org-admin-innlogging (magic-link + passkey), speiler
// internalPasskey felt-for-felt. Nøklet på personId (ikke epost) — FK-cascade
// rydder credentials automatisk når noen fjernes fra rosteret, og e-post er
// mutabel (rettet i prod før, se CLAUDE.md 2026-08-31 no.expris.com-skrivefeilen).
// organisasjonId er denormalisert: login-flyten starter fra credentialId alene
// uten org-kontekst, så feltet gir org uten en join og lar innlogging verifisere
// at lagret org fortsatt matcher personens nåværende organisasjonId. Tilgang
// re-sjekkes mot harNavngittInnloggingsTilgang() ved HVER innlogging, ikke bare
// ved registrering. Se validated-roaming-falcon.md Del 2.
export const orgPersonPasskey = sqliteTable("org_person_passkey", {
  id: text("id").primaryKey(),
  personId: text("person_id")
    .notNull()
    .references(() => personer.id, { onDelete: "cascade" }),
  organisasjonId: text("organisasjon_id")
    .notNull()
    .references(() => organisasjoner.id, { onDelete: "cascade" }),
  credentialId: text("credential_id").notNull().unique(),
  publicKey: text("public_key").notNull(),
  counter: integer("counter").notNull().default(0),
  enhetNavn: text("enhet_navn"),
  opprettet: integer("opprettet", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`),
  sistBrukt: integer("sist_brukt", { mode: "timestamp" }),
});
