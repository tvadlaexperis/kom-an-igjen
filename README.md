# eVent

Apple-inspirert, mobile-first webapp for å opprette og dele digitale
invitasjoner til bedriftsarrangementer med flere delarrangementer, RSVP,
allergiregistrering og et passordbeskyttet adminpanel — uten innlogging
for gjestene.

Ett arrangement = én kort delbar lenke, f.eks. `/i/nm2f3`.

![Forsiden til eVent](docs/screenshots/forside.png)

## Kom i gang

```bash
npm install
npm run dev
```

Åpne [http://localhost:3000](http://localhost:3000). Uten Turso-oppsett
faller databasen automatisk tilbake til en lokal SQLite-fil (`local.db`),
så appen kjører uten ekstern konto. Kjør migrasjonen mot den lokale
filen med:

```bash
npm run db:push
```

Når du er klar til å koble på ekte Turso: kopier `.env.local.example`
til `.env.local` og fyll inn `TURSO_DATABASE_URL` / `TURSO_AUTH_TOKEN`.

## Tech stack

| Del             | Løsning                          |
| ---------------- | --------------------------------- |
| Frontend/backend | Next.js 16 (App Router), TypeScript |
| Styling          | Tailwind CSS 4                    |
| Database         | Turso (SQLite) + Drizzle ORM      |
| Kart             | Leaflet + OpenStreetMap (kommer)  |
| Hosting          | Vercel                            |
| Admin-auth       | Delt passord (scrypt-hashet) → http-only cookie |

## Status

- [x] Multi-tenant organisasjonsmodell (`/{orgSlug}`) med delt team-roster og ekte passord-auth
- [x] Opprett arrangement (tittel, tid, sted, program med matservering, infotekst, allergivarsler)
- [x] Offentlig invitasjonsside med kart (Leaflet/Nominatim) og infoboks
- [x] Kortbasert "ett spørsmål om gangen"-RSVP-spørreskjema for gjester
- [x] Invitasjonstekst-generator (e-post/SMS, kopier-knapp)
- [x] Arrangørside (passordbeskyttet): svaroversikt, opptelling per programpost, allergioversikt, godkjenningskø
- [ ] Chatbot-drevet arrangement-opprettelse (i arbeid)

Se [claude.md](claude.md) for full prosjektbrief, datamodell og
designbeslutninger.
