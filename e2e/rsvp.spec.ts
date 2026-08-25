import { test, expect } from "@playwright/test";

// Gullstien for en gjest som svarer på invitasjonen: velg seg selv fra rosteret,
// svar ja, oppgi bilkjøring, allergi, kontaktinfo og kommentar, send inn.
// "Steinar" er bevisst valgt fordi han ikke opptrer i seedede dummy-svar
// (scripts/seed.mjs) — testen er derfor trygg å kjøre om igjen uten å
// kollidere med data andre spesifikasjoner forventer.
test("gjest kan svare ja, oppgi bilkjøring og sende inn RSVP", async ({ page }) => {
  await page.goto("/i/demo1");

  await page.getByRole("button", { name: "Steinar", exact: true }).click();

  await expect(page.getByRole("heading", { name: "Kommer du til Skalldyrsfest 2026?" })).toBeVisible();
  await page.getByRole("button", { name: "Ja, jeg kommer" }).click();

  await expect(page.getByRole("heading", { name: "Kjører du?" })).toBeVisible();
  await page.getByRole("button", { name: "Ja, har plass til noen" }).click();
  await page.getByRole("button", { name: "2", exact: true }).click();

  await expect(page.getByRole("heading", { name: "Noen allergier?" })).toBeVisible();
  await page.getByPlaceholder("F.eks. nøtter, gluten…").fill("Nøtter");
  await page.getByRole("button", { name: "Legg til" }).click();
  await expect(page.getByRole("button", { name: "Fjern Nøtter" })).toBeVisible();
  await page.getByLabel("Jeg samtykker til at allergiene lagres og deles med arrangøren.").check();
  await page.getByRole("button", { name: "Neste" }).click();

  await expect(page.getByRole("heading", { name: "Kontaktinfo" })).toBeVisible();
  await page.getByLabel("E-post").fill("e2e-test@example.invalid");
  await page.getByLabel("Telefon").fill("40000000");
  await page.getByRole("button", { name: "Neste" }).click();

  await expect(page.getByRole("heading", { name: "Noe du vil si til arrangøren?" })).toBeVisible();
  await page.getByRole("button", { name: "Neste" }).click();

  await expect(page.getByRole("heading", { name: "Stemmer dette?" })).toBeVisible();
  await page.getByRole("button", { name: "Send svar" }).click();

  await expect(page.getByRole("heading", { name: "Takk for svaret!" })).toBeVisible();
  await expect(page.getByText("Svaret ditt er registrert.")).toBeVisible();
});
