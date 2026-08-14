# eVent

Apple-inspirert, mobile-first webapp for å opprette og dele digitale
invitasjoner til bedriftsarrangementer med flere delarrangementer, RSVP,
allergiregistrering og et passordbeskyttet adminpanel — uten innlogging
for gjestene.

Ett arrangement = én kort delbar lenke, f.eks. `/i/nm2f3`.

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

- [x] Forside
- [x] Opprett arrangement (tittel, tid, sted, delarrangementer, gjesteliste)
- [x] Offentlig invitasjonsside (grunnleggende visning)
- [ ] Kortbasert RSVP-spørreskjema for gjester
- [ ] Kart (Leaflet/Nominatim)
- [ ] Invitasjonstekst-generator
- [ ] Arrangørside (passordbeskyttet): svaroversikt, opptelling, allergier, godkjenningskø

Se [claude.md](claude.md) for full prosjektbrief, datamodell og
designbeslutninger.
