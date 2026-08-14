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

Arrangement: id, kortkode, tittel, tidspunkt, sluttTidspunkt (valgfritt), sted, adminpassord
Delarrangement: id, arrangementId, navn, tidspunkt, sluttTidspunkt (valgfritt), sted (valgfritt, arver arrangementets). Middag er IKKE et eget felt — den legges til som et vanlig delarrangement (samme UX som f.eks. "Minigolf").
Person: id, navn, epost (valgfritt ved admin-registrering — gjesten fyller inn selv når de svarer, da blir de verified), telefon (valgfritt), allergier[], verified (bool), svar[] (per delarrangement: status ja/nei/kanskje), kommentar, opprettet, sistOppdatert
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
Skygger/borders: INGEN. Flate kort — kontrast mellom nøstede flater lages med bakgrunnsfarge (--background vs --surface), ikke border eller shadow. Unntak: flytende overlays (kalender-popover) kan ha shadow-lg siden de må lese som løsrevet fra siden. Eksplisitt valgt bort fra glassmorphism/blur — "Apple er veldig glass nå, det er ikke så fint" (bruker, 2026-08-14).
Signature-detalj: primærhandling er alltid én stor, tommel-vennlig pill-knapp nederst/i fokus — aldri flere konkurrerende CTA-er på samme skjerm
Ikoner: ALDRI emoji i UI eller generert tekst — egne linje-SVG-er i src/components/icons.tsx (stroke, currentColor, SF Symbols-aktig stil). "aldri emojis, hallo! skal være en proff app" (bruker, 2026-08-14).

Decisions
2026-08-14: Next.js 16 (ikke 14 som opprinnelig brief sa) — nyeste stable major, jf. global "alltid nyeste stable major"-regel. React 19.2.8.
2026-08-14: create-next-app sin --agents-md-funksjon overskrev claude.md med en AGENTS.md-stub ved scaffolding. Gjenopprettet fra kontekst. Husk å sjekke/committe claude.md FØR create-next-app kjøres i fremtidige prosjekter.
2026-08-14: Middag modelleres som et vanlig delarrangement, ikke en tilbyrMiddag/vilHaMiddag-avkrysning. Fjernet fra skjema.
2026-08-14: Native <input type="datetime-local"> byttet ut med egen DateTimeField (react-aria-components + I18nProvider locale="nb-NO") — native input kan ikke restyles og viser dato i OS/nettleser-locale, ikke norsk. Lagt til sluttTidspunkt på både arrangement og delarrangement.
2026-08-14: Flatt design — borders/shadows fjernet til fordel for bakgrunnsfarge-kontrast. Se design-brief over.
2026-08-14: 3-delt tema-bryter (system/lys/mørk) lagt til, ikke bare automatisk OS-følging.
2026-08-14: E-post er valgfritt når admin legger inn gjesteliste. Gjesten fyller inn resten (e-post, telefon, allergier) selv når de svarer på invitasjonen første gang → blir verified. Mangler admin en gjest i lista kan de melde seg på selv (unverified) til admin godkjenner/purrer.
2026-08-14: Delarrangement har eget valgfritt stedNavn-felt (arver arrangementets sted hvis tomt). Nominatim-autocomplete på adressefelt vurdert lav innsats, men ikke bygget ennå — kart-rute mellom arrangement/delarrangement krever egen routing-engine, utsatt.
2026-08-14: Blåfarge/logo trenger videre arbeid — eksplisitt utsatt av bruker ("det kan vi ta på sikt").
2026-08-14: Arrangørside (/a/[kortkode]) bygget med SIMULERT admintilgang — ingen passordsjekk/cookie-gate ennå, per eksplisitt brukerønske om å bygge ut UI-en først. Ekte auth (passord → http-only cookie, jf. tech stack over) er ikke fjernet fra planen, bare utsatt. Inneholder invitasjonstekst-generator (e-post/SMS, kopier-knapp), godkjenningskø for uverifiserte gjester, gjesteliste, opptelling per delarrangement (tom inntil RSVP-spørreskjemaet finnes) og allergioversikt.
2026-08-14: Hamburgermeny (NavMenu) lagt til øverst til venstre for navigasjon (Forside/Lag arrangement), speiler ThemeToggle øverst til høyre.
2026-08-14: Logo lagt til, sentrert fast øverst mellom hamburgermeny og temabryter (src/components/Logo.tsx). Første forsøk var en hånd-tegnet krusedull-strek under wordmarket; bruker ba om noe mer "moderne — offentlig selskap har brukt 300 millioner på ny logo"-vibb. Endte på et abstrakt merke: rundet kvadrat i primærfarge med et sirkel-hakk klippet ut i bakgrunnsfarge (fill-background, så det følger tema automatisk), pluss wordmark "eVent" ved siden av. Flat, enfarget, ingen emoji. Overstyrer forrige "blåfarge/logo utsatt"-notat. Full merkevare (favicon, app-ikon osv.) kan tas videre senere.
2026-08-14 (foreslått, IKKE startet): "Gruppe"-entitet foreslått av bruker — man oppretter først en gruppe (f.eks. "Experis Bergen") med egne admins, admins blir automatisk event-admin for arrangementer i gruppen, og gruppen får sin egen adminside. Dette bryter med v1-scopet under ("ikke en stor flerbrukerplattform i v1") og er en arkitekturendring (auth/roller over Arrangement). Anbefaling: ferdigstill nåværende bruker-synlige flyt (RSVP-spørreskjema + arrangørside) først, ta Gruppe som egen bevisst greenfield-beslutning etterpå — ikke bygg det underveis i annet arbeid.

Oppstart — foreslått rekkefølge
npx create-next-app@latest med TypeScript + Tailwind + App Router
Sett opp Turso-database + Drizzle-skjema for de tre modellene over
Bygg "Opprett arrangement"-flyten først (admin-siden er kjernen)
Bygg offentlig invitasjonsside + spørreskjema
Legg til kart (Leaflet/OSM) og invitasjonstekst-generator
Adminpanel: svaroversikt, opptelling, godkjenningskø
