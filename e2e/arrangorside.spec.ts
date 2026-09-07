import { test, expect } from "@playwright/test";

// Autentiseringsgate + dashbord for arrangørsiden. Asserter mot Torsteins
// seedede bilkjøring-svar (scripts/seed.mjs) i stedet for data skrevet av
// rsvp.spec.ts, siden Playwright kjører spesifikasjoner parallelt som standard
// og de to testene derfor ikke skal avhenge av hverandre.
test("uinnlogget besøkende møter passordgate, kan logge inn og se dashbordet", async ({ page }) => {
  await page.goto("/a/demo1");

  await expect(page.getByRole("heading", { name: "Experis Bergen" })).toBeVisible();

  // Adminpassordet er nå en tidsforsinket fallback som først dukker opp
  // PASSORD_FALLBACK_MS etter at e-post-seksjonen er åpnet (se OrgLoggInn.tsx
  // / validated-roaming-falcon.md Del 5 + brukerens 2026-09-07-tilbakemelding
  // om å vektlegge e-post-innlogging først).
  await page.getByRole("button", { name: "Logg inn med e-post" }).click();

  const passordFallbackKnapp = page.getByRole("button", {
    name: "Har du ikke fått e-posten? Logg inn med adminpassord",
  });
  await expect(passordFallbackKnapp).toBeVisible({ timeout: 12_000 });
  await passordFallbackKnapp.click();

  const passordFelt = page.getByLabel("Adminpassord");
  await expect(passordFelt).toBeVisible();

  await passordFelt.fill("bergen1234");
  const loginBtn = page.getByRole("button", { name: "Logg inn", exact: true });
  await loginBtn.click();

  // Innlogging re-rendrer server-side på SAMME url (ingen navigasjon) —
  // page.waitForURL ville resolvet umiddelbart siden mønsteret allerede
  // matcher, så vi poller i stedet på at passordskjemaet faktisk forsvinner.
  await page.waitForFunction(() => !document.body.innerText.includes("Adminpassord"), { timeout: 15_000 });

  // Ensure the main dashboard heading is visible (longer timeout for CI/slower runs)
  await page.getByRole("heading", { name: "Skalldyrsfest 2026" }).waitFor({ state: "visible", timeout: 15_000 });

  await expect(page.getByRole("heading", { name: "Bilkjøring" })).toBeVisible();
  const bilkjoringSeksjon = page.locator("section", { has: page.getByRole("heading", { name: "Bilkjøring" }) });
  await expect(bilkjoringSeksjon.getByText("Torstein")).toBeVisible();
  await expect(bilkjoringSeksjon.getByText("4", { exact: true })).toBeVisible();
});
