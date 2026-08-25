# Argumenter: hvorfor ingen egen tilbake-knapp på desktop

Bakgrunn: en tester ønsket en tilbake-knapp i arrangørsidene (f.eks. `/a/[kortkode]`)
fordi det "må fungere mer som en app" — testet på desktop. Under er argumentene for
å ikke legge til en, samlet 2026-08-25.

- **Browseren har allerede en synlig tilbake-knapp** — den sitter i toolbaren på
  hver eneste desktop-nettleser (Chrome, Firefox, Edge, Safari), alltid synlig,
  alltid på samme sted. En egen knapp i appen dupliserer en kontroll brukeren
  allerede ser på skjermen.
- **Desktop har flere native veier tilbake enn man trenger**: museknapp (mange
  mus/trackpad-oppsett har dedikert "back"-knapp), tastatursnarvei
  (Alt+venstre / Cmd+[), og trackpad-swipe på Mac.
- **URL-en er synlig** — brukeren ser adresselinjen og vet hvor de er/kom fra.
  Samme orienteringsverdi som en breadcrumb eller tilbake-knapp skal gi, uten at
  appen trenger å bygge det selv.
- **Bransjestandard for admin/dashboard-verktøy på desktop** (Gmail, Notion,
  Linear, GitHub, Vercel) har ingen dedikert tilbake-knapp — de stoler på
  nettleserens navigasjon + kontekstuelle lenker (sidebar/meny) for å bevege seg
  *fremover*, ikke en egen "tilbake"-affordance.
- **Nielsen sitt heuristikk-prinsipp om minimalistisk design** ("less is more",
  unngå redundant UI) taler direkte imot å legge til en kontroll som dupliserer
  noe som allerede finnes i grensesnittet rundt appen.
- **Egne tilbake-knapper er kun berettiget når appen selv bryter den native
  navigasjonsmodellen** — f.eks. en wizard med steg som lever i klient-state uten
  egen URL (som RSVP-skjemaet i `src/components/RsvpSkjema.tsx`, som *har* en
  egen Tilbake-knapp av nettopp denne grunnen). `/a/[kortkode]` er derimot en
  ekte, routet side med egen URL — det er ingenting å "reparere" der.

**Konklusjon**: ønsket om en tilbake-knapp på desktop handler om subjektiv
"app-følelse", ikke et faktisk navigasjonsproblem. Å løse en smak-preferanse med
redundant UI går imot etablert desktop-praksis.
