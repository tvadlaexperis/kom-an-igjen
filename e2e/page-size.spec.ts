import { test, expect } from "@playwright/test";

const PAGES = ["/", "/i/demo1", "/i/demo2", "/a/demo1"];
const SIZES = [
  { width: 375, height: 812 }, // mobile
  { width: 768, height: 1024 }, // tablet
  { width: 1366, height: 768 }, // desktop
];

function normalizeText(s: string) {
  // Remove common dynamic fragments (map attributions, controls) then
  // collapse whitespace so small layout differences don't fail tests.
  return s
    .replace(/\+\s*−\s*©.*$/gm, "")
    .replace(/©.*OpenStreetMap.*$/gim, "")
    .replace(/CARTO/gi, "")
    .replace(/\s+/g, " ")
    .replace(/\s+\n\s+/g, "\n")
    .trim();
}

test.describe("Page size stability", () => {
  for (const pagePath of PAGES) {
    test(`main content stable across viewports: ${pagePath}`, async ({ page }) => {
      let baseline: string | null = null;

      for (const size of SIZES) {
        // set viewport for the current size
        await page.setViewportSize(size);
        await page.goto(pagePath, { waitUntil: "networkidle" });

        const main = page.locator('#main');
        await expect(main).toBeVisible({ timeout: 5000 });
        const text = await main.innerText();
        const norm = normalizeText(text);

        if (baseline === null) baseline = norm;
        else expect(norm).toBe(baseline);
      }
    });
  }
});
