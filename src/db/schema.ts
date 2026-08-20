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
  adminPassordHash: text("admin_passord_hash").notNull(),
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
    kommentar: text("kommentar"),
    opprettet: integer("opprettet", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
    sistOppdatert: integer("sist_oppdatert", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
  },
  (table) => [uniqueIndex("personer_organisasjon_epost_idx").on(table.organisasjonId, table.epost)],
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

// Feillogg for eksterne tjenester (chatbot, geokoding) — skrevet til fra eksisterende
// catch-blokker der feilen allerede fanges. Vises i eVent Internal (/internal/logger).
export const hendelseslogg = sqliteTable("hendelseslogg", {
  id: text("id").primaryKey(),
  tjeneste: text("tjeneste").notNull(), // "chatbot" | "geokoding"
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

// Tilbakemelding om selve eVent-appen (ikke org-scopet, i motsetning til
// aktivitetsforslag som gjelder sosiale aktiviteter for én organisasjon). Sendes inn
// anonymt via /tilbakemelding, forvaltes som en enkel oppgavetavle i eVent Internal.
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

// Singleton-rad (id er alltid "hoved") med hele /presse-sidens innhold som ett
// fritekstfelt, redigerbart fra /internal/presse. src/lib/presseInnhold.ts har
// en hardkodet fallback-tekst for tilfellet raden ikke finnes ennå eller DB
// feiler, jf. global regel om try/catch + brukersynlig fallback for eksterne data.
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
  },
  (table) => [uniqueIndex("arrangement_svar_person_arrangement_idx").on(table.personId, table.arrangementId)],
);
