import { test, expect } from "@playwright/test";

// Autentiseringsgate + dashbord for arrangørsiden. Asserter mot Torsteins
// seedede bilkjøring-svar (scripts/seed.mjs) i stedet for data skrevet av
// rsvp.spec.ts, siden Playwright kjører spesifikasjoner parallelt som standard
// og de to testene derfor ikke skal avhenge av hverandre.
test("uinnlogget besøkende møter passordgate, kan logge inn og se dashbordet", async ({ page }) => {
  await page.goto("/a/demo1");

  await expect(page.getByRole("heading", { name: "Experis Bergen" })).toBeVisible();
  const passordFelt = page.getByLabel("Adminpassord");
  await expect(passordFelt).toBeVisible();

  await passordFelt.fill("bergen1234");
  const loginBtn = page.getByRole("button", { name: /logg inn/i });

  // Click and wait for navigation + dashboard heading in parallel to avoid races
  await Promise.all([
    page.waitForURL(/\/a\/demo1$/, { timeout: 15_000 }),
    loginBtn.click(),
  ]);

  // Ensure the main dashboard heading is visible (longer timeout for CI/slower runs)
  await page.getByRole("heading", { name: "Skalldyrsfest 2026" }).waitFor({ state: "visible", timeout: 15_000 });

  await expect(page.getByRole("heading", { name: "Bilkjøring" })).toBeVisible();
  const bilkjoringSeksjon = page.locator("section", { has: page.getByRole("heading", { name: "Bilkjøring" }) });
  await expect(bilkjoringSeksjon.getByText("Torstein")).toBeVisible();
  await expect(bilkjoringSeksjon.getByText("4", { exact: true })).toBeVisible();
});
