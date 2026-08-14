eVent — prosjektbrief for Claude Code

Full plan finnes i eInvitt-plan.md (v4) i samme mappe — les den ved oppstart. Dette er en kortversjon for rask kontekst.

Hva vi bygger

En Apple-inspirert, mobile-first webapp for å opprette og dele digitale invitasjoner til bedriftsarrangementer med flere delarrangementer (f.eks. "Innedag" + "Minigolf"), RSVP per delarrangement, allergiregistrering, og et passordbeskyttet adminpanel.

Ingen innlogging for gjester. Ett arrangement = én kort delbar lenke, f.eks. /i34rj.

Tech stack (bestemt, ikke diskuter på nytt)
Next.js 14 (App Router), TypeScript
Tailwind CSS, mobile-first, Apple/iOS-inspirert (systemfont, store tiles, store knapper, myke skygger, runde hjørner, mørk modus)
Framer Motion for myke overganger i det kortbaserte spørreskjemaet
Turso (SQLite) + Drizzle ORM som database — bevisst lettvekts, ikke Postgres
Leaflet.js + OpenStreetMap-fliser for kart, Nominatim for geokoding av adresse (gratis, ingen API-nøkkel)
Hosting: Vercel
Admin-auth: enkelt delt passord sjekket serverside → sikker http-only cookie. Ingen auth-bibliotek, ingen brukerdatabase.
Ingen faktisk SMS/e-post-utsending — appen genererer ferdig tekst (to varianter: e-post og SMS) som arrangøren kopierer og sender selv
Datamodell

Se eInvitt-plan.md for full modell. Kort:

Arrangement: id, kortkode, tittel, tidspunkt, sted, adminpassord
Delarrangement: id, arrangementId, navn, tidspunkt, sted (valgfritt, arver arrangementets), tilbyrMiddag
Person: id, navn, epost (nøkkel), telefon (valgfritt), allergier[], verified (bool), svar[] (per delarrangement: status ja/nei/kanskje + vilHaMiddag), kommentar, opprettet, sistOppdatert
Sider
Forside — "Lag arrangement"
Opprett arrangement (admin) — tittel/tid/sted, delarrangementer, gjesteliste
Arrangørside (passordbeskyttet) — invitasjonstekst-generator, svaroversikt, opptelling per delarrangement/middag, allergioversikt, godkjenningskø for selvregistrerte gjester
Offentlig invitasjonsside — kart/info + kortbasert "ett spørsmål om gangen"-spørreskjema. Gjest velger navn fra liste eller melder seg på selv (→ verified: false til admin godkjenner)
Designprinsipper
Store, enkle tiles og knapper — én tydelig handling per skjerm
Systemfont (-apple-system/San Francisco-ekvivalent), ikke last inn eksterne fonter
Desktop: behold app-følelsen — sentrert, telefon-bred kolonne, ikke full bredde
Tommel-vennlige trykkflater, min. ca. 44px høyde
Eksplisitt utenfor scope i v1
Automatisk SMS/e-post-utsending
CSV/Excel-import av gjesteliste
Individuelle unike lenker per gjest
Avkrysningsbokser for allergener (kun fritekst-liste i v1)
Brukerkontoer/innlogging for gjester
Navn

Prosjektet heter eVent. Domenevalg er ikke avklart ennå (sjekk tilgjengelighet før dere registrerer noe) — bruk eventapp som midlertidig prosjekt-/mappenavn.

Design-brief (v1)
Primærfarge: iOS system blue #007AFF (lys), #0A84FF (mørk modus) — én tydelig aksent, resten er lys/mørk gråskala
Font: systemfont-stack (-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif) — ingen eksterne fonter lastes inn
Hjørneradius: alt rundet — rounded-2xl på kort/tiles, rounded-full på primærknapper (iOS-pill-stil)
Skygger: myke, lave (shadow-sm/shadow-md, aldri harde/skarpe skygger)
Signature-detalj: primærhandling er alltid én stor, tommel-vennlig pill-knapp nederst/i fokus — aldri flere konkurrerende CTA-er på samme skjerm

Decisions
2026-08-14: Next.js 16 (ikke 14 som opprinnelig brief sa) — nyeste stable major, jf. global "alltid nyeste stable major"-regel. React 19.2.8.
2026-08-14: create-next-app sin --agents-md-funksjon overskrev claude.md med en AGENTS.md-stub ved scaffolding. Gjenopprettet fra kontekst. Husk å sjekke/committe claude.md FØR create-next-app kjøres i fremtidige prosjekter.

Oppstart — foreslått rekkefølge
npx create-next-app@latest med TypeScript + Tailwind + App Router
Sett opp Turso-database + Drizzle-skjema for de tre modellene over
Bygg "Opprett arrangement"-flyten først (admin-siden er kjernen)
Bygg offentlig invitasjonsside + spørreskjema
Legg til kart (Leaflet/OSM) og invitasjonstekst-generator
Adminpanel: svaroversikt, opptelling, godkjenningskø
