// Vitest kjører ikke gjennom Next.js sin webpack-boundary-sjekk (som aliaserer
// "server-only" til en no-op i server-kompilering) — uten dette stub-et kaster
// enhver import av en server-only-gatet modul (src/db/index.ts, src/lib/helsesjekk.ts)
// under test, selv om selve modulen er mocket bort av testen.
export {};
