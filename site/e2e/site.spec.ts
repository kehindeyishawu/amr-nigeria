import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

const pages = ["/", "/resistance", "/trends", "/comparison", "/gaps", "/methods", "/no-such-page"];

/** Collects console errors and crashes, which should never happen. */
function watchErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    // The browser logs the 404 status of the missing page itself; that is expected.
    if (m.type() === "error" && !m.text().includes("status of 404")) errors.push(m.text());
  });
  return errors;
}

for (const path of pages) {
  for (const colorScheme of ["light", "dark"] as const) {
    test(`${path} has no accessibility problems (${colorScheme})`, async ({ page }) => {
      const errors = watchErrors(page);
      await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
      await page.goto(path);
      await expect(page.locator("html")).toHaveAttribute("data-theme", colorScheme);
      // Open the tables, so their content is checked too.
      for (const summary of await page.locator("summary").all()) await summary.click();
      const { violations } = await new AxeBuilder({ page }).analyze();
      expect(violations.map((v) => `${v.id}: ${v.nodes[0]?.html}`)).toEqual([]);
      expect(errors).toEqual([]);
    });
  }

  test(`${path} fits a 320px wide phone`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    await page.goto(path);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBe(0);
  });
}

test("unknown addresses return a real 404", async ({ request }) => {
  expect((await request.get("/no-such-page")).status()).toBe(404);
});

test("pages are readable without JavaScript", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto("/resistance");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.locator("summary").first().click();
  await expect(page.getByRole("table").first()).toBeVisible();
  await context.close();
});

test("choosing a pair updates the chart and the address, and survives a reload", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/resistance");
  await page.getByRole("radio", { name: "Pseudomonas aeruginosa" }).check();
  await expect(page).toHaveURL(/pair=paeru-carb/);
  await expect(page.getByRole("figure", { name: /P. aeruginosa/ })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("radio", { name: "Pseudomonas aeruginosa" })).toBeChecked();
  expect(errors).toEqual([]);
});

test("the intermediate switch changes the numbers", async ({ page }) => {
  await page.goto("/resistance?pair=ecoli-fq");
  const chart = page.getByRole("figure", { name: /E. coli · Fluoroquinolones/ });
  const before = await chart.getByRole("listitem").last().innerText();
  await page.getByRole("checkbox", { name: /intermediate/ }).check();
  await expect(chart.getByRole("listitem").last()).not.toHaveText(before);
});

test("chart rows can be read with the arrow keys", async ({ page }) => {
  await page.goto("/trends");
  const rows = page.getByRole("figure").first().getByRole("listitem");
  const dataRows = rows.filter({ hasText: "against 2016" });
  await dataRows.first().focus();
  await page.keyboard.press("ArrowDown");
  await expect(dataRows.nth(1)).toBeFocused();
});

test("the theme toggle is remembered", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/");
  await page.getByRole("button", { name: /^Dark/ }).click();
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
});
