# eVent

Apple-inspirert, mobile-first webapp for å opprette og dele digitale
invitasjoner til bedriftsarrangementer med flere delarrangementer, RSVP,
allergiregistrering og et passordbeskyttet adminpanel — uten innlogging
for gjestene.

Ett arrangement = én kort delbar lenke, f.eks. `/i/nm2f3`.

<table>
<tr>
<td><img src="docs/screenshots/forside.png" alt="Forsiden til eVent" width="400"></td>
<td><img src="docs/screenshots/chatbot-opprett.png" alt="KI-assistenten på opprett-siden" width="400"></td>
</tr>
</table>

## Kom i gang

```bash
npm install
npm run dev
```

Åpne [http://localhost:3000](http://localhost:3000). Uten noen `.env.local`
i det hele tatt faller databasen automatisk tilbake til en lokal SQLite-fil
(`local.db`, gitignored, opprettes automatisk), så appen kjører helt uten
ekstern konto — resten av env-variablene under er også alle valgfrie i dev,
se tabellen for hva du mister uten dem.

Skjemaet må inn i `local.db` før noe fungerer:

```bash
npm run db:push
```

Vil du seede noen test-data (organisasjon + demo-arrangementer)?

```bash
node --env-file=.env.local scripts/seed.mjs
```

### Miljøvariabler

Kopier `.env.local.example` til `.env.local` og fyll inn det du trenger.
Alt er valgfritt i dev — appen degraderer til en tydelig feilmelding eller
et fallback i stedet for å krasje (jf. `.env.local.example` sine egne
kommentarer for detaljer per variabel):

| Variabel | Trengs for | Uten den |
| --- | --- | --- |
| `TURSO_DATABASE_URL` / `TURSO_AUTH_TOKEN` | Ekte Turso-database i stedet for `local.db` | Bruker lokal SQLite-fil automatisk |
| `SESSION_SECRET` | Signering av org-/internal-sesjonscookies | Dev-fallback (usikker, kun lokalt) — **kaster i produksjon** hvis den mangler |
| `CF_ACCOUNT_ID` / `CF_API_TOKEN` / `CF_MODEL` | KI-assistenten på opprett-siden (se under) | Chat-boksen viser en norsk feilmelding, resten av skjemaet fungerer som vanlig |
| `RESEND_API_KEY` / `RESEND_EMAIL_DOMAIN` | Ekte utsending av invitasjoner/magic-link-mail | Forsøket logges, ingenting sendes — appen krasjer ikke |
| `INTERNAL_ALLOWLIST_EPOSTER` | Ekstra enkeltpersoner utenfor `@no.experis.com` med tilgang til `/internal` | Kun `@no.experis.com`-adresser slipper inn |
| `INTERNAL_ADMIN_EPOST` | Mottaker for "be om tilgang"-varsler fra `/internal` | Ingen varsel sendes ved tilgangsforespørsler |

Når du er klar til å koble på ekte Turso: fyll inn `TURSO_DATABASE_URL` /
`TURSO_AUTH_TOKEN` og kjør `npm run db:push` på nytt mot den.

**Til lokal utvikling** bruker du `npm run db:push` (rask, direkte skjema-sync).
**Mot produksjon** går skjemaendringer via committede migrasjoner
(`npm run db:generate` → sjekk inn filene i `drizzle/`) som kjøres automatisk
av `vercel-build`-scriptet ved deploy — se `claude.md` (2026-08-19-beslutningen)
for hvorfor `db:push` alene mot prod tidligere forårsaket nedetid.

### Feilsøking: "Vi opplever for tiden litt problemer med tjenesten"

Denne banneren (`StatusBanner.tsx`) vises når `sjekkDatabaseLive()` eller
`hentChatbotStatus()` (`src/lib/helsesjekk.ts`) rapporterer en tjeneste som
nede. Chatbot-statusen caches i 5 minutter (`tjenestestatus`-tabellen) — en
forbigående Cloudflare-feil kan derfor vise banneret i inntil 5 minutter
selv etter at tjenesten er tilbake. Sjekk `/internal/stack` for live status,
eller vent ut cache-vinduet, før du antar noe faktisk er galt.

## Tech stack

| Del             | Løsning                          |
| ---------------- | --------------------------------- |
| Frontend/backend | Next.js 16 (App Router), TypeScript |
| Styling          | Tailwind CSS 4                    |
| Database         | Turso (SQLite) + Drizzle ORM      |
| Kart             | Leaflet + OpenStreetMap (kommer)  |
| KI-assistent     | Cloudflare Workers AI (gratis, `@cf/meta/llama-3.1-8b-instruct`) |
| Hosting          | Vercel                            |
| Admin-auth       | Delt passord (scrypt-hashet) → http-only cookie |

## KI-assistent for arrangement-opprettelse

På `/{orgSlug}/opprett` kan en arrangør beskrive arrangementet i fritekst
("Vi skal ha skalldyrsfest på lørdag kl 18") i stedet for å fylle ut hele
skjemaet manuelt — en chatbot tolker meldingen og fyller ut det eksisterende
skjemaet under, som arrangøren fortsatt kontrollerer, redigerer og selv
sender inn med adminpassordet sitt.

**Hvorfor Cloudflare Workers AI, ikke Anthropic/OpenAI eller egen Ollama-server:**
Vi vurderte både et betalt LLM-API (Anthropic) og ekte selvhosting (Ollama på
egen server), men landet på Cloudflare Workers AI — samme mønster som ble
brukt i et tidligere Fjord Line-prosjekt. Den er gratis (ingen kostnad å
godkjenne), krever ingen server å drifte (serverless HTTP-API), og modellen
støtter JSON-mode som passer godt til "strukturert utkast ut"-behovet vårt.

**Hvordan boten er begrenset (bevisst, ikke en tilfeldighet):**
- Skriver **aldri** til databasen selv — den returnerer kun et utkast som
  forhåndsutfyller det uendrede skjemaet/valideringen/innsendingsflyten.
- Ser **aldri** adminpassordet — det er ikke en del av dens skjema.
- Får kun navnene i organisasjonens team-roster som kontekst (ikke
  e-post/telefon/allergier), samme minimeringsprinsipp som resten av appen.
- Feiler den (manglende nøkkel, nettverk, rate limit) faller UI-en tilbake
  til en norsk feilmelding, og admin kan fortsatt fylle ut skjemaet manuelt.

**Oppsett (gratis Cloudflare-konto):**
1. Opprett konto på [dash.cloudflare.com](https://dash.cloudflare.com)
2. Account ID finner du i URL-en på dashboardet (`dash.cloudflare.com/<account-id>/...`)
3. Lag en API-token: profilikon → **My Profile** → **API Tokens** → **Create Token**
   → Custom token med permission **Account → Workers AI → Read**
4. Kopier `.env.local.example` til `.env.local` og fyll inn:
   ```
   CF_ACCOUNT_ID=<din account id>
   CF_API_TOKEN=<din token>
   ```
5. Restart `npm run dev` — chatten på opprett-siden fungerer nå

Uten disse variablene fungerer resten av appen som normalt, kun chatboten
viser en feilmelding.

## Status

- [x] Multi-tenant organisasjonsmodell (`/{orgSlug}`) med delt team-roster og ekte passord-auth
- [x] Opprett arrangement (tittel, tid, sted, program med matservering, infotekst, allergivarsler)
- [x] Offentlig invitasjonsside med kart (Leaflet/Nominatim) og infoboks
- [x] Kortbasert "ett spørsmål om gangen"-RSVP-spørreskjema for gjester
- [x] Invitasjonstekst-generator (e-post/SMS, kopier-knapp)
- [x] Arrangørside (passordbeskyttet): svaroversikt, opptelling per programpost, allergioversikt, godkjenningskø
- [x] Chatbot-drevet arrangement-opprettelse (Cloudflare Workers AI)

Se [claude.md](claude.md) for full prosjektbrief, datamodell og
designbeslutninger.
