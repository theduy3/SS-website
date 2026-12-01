import { expect, test, type Page } from "@playwright/test";
import bundledPopups from "../src/data/popups.json";
import { pickActiveSorted, PopupSchema } from "../src/lib/popup";

const mapsHref = "https://www.google.com/maps/dir/?api=1&destination=Sans+Souci+Ongles+%26+Spa+-+CF+Carrefour+Laval%2C+3035+Boulevard+le+Carrefour%2C+Laval%2C+QC";
const campaign = PopupSchema.parse({
  id: "cyber-monday-gift-cards-2026",
  version: 1,
  type: "rich",
  presentation: "cyber-monday",
  priority: 11,
  startsAt: "2026-12-01T20:00:00.000Z",
  endsAt: "2026-12-07T04:59:59.999Z",
  frequency: "session",
  title: { fr: "Cyberlundi", en: "Cyber Monday" },
  body: { fr: "Sur les cartes-cadeaux, en salon seulement.", en: "On gift cards, in store only." },
});
const subscription = PopupSchema.parse(bundledPopups.find((popup) => popup.id === "subscribe-ss"));
const lastIncluded = "2026-12-07T04:59:59.999Z";
const firstExcluded = "2026-12-07T05:00:00.000Z";

async function servePopups(page: Page, now = lastIncluded, beforeRespond?: Promise<void>) {
  await page.route("**/widgets/subscribe-widget.js", (route) => route.fulfill({ body: "" }));
  await page.route("**/api/popups", async (route) => {
    await beforeRespond;
    const popups = pickActiveSorted([subscription, campaign], new Date(now));
    await route.fulfill({ json: { popups, popup: popups[0] ?? null } });
  });
}

const locales = {
  fr: {
    name: "Cyberlundi 20 % de rabais",
    detail: "Sur les cartes-cadeaux, en salon seulement.",
    date: "Offre prolongée jusqu’au 6 décembre 2026.",
    directions: "Obtenir l’itinéraire",
  },
  en: {
    name: "Cyber Monday 20% off",
    detail: "On gift cards, in store only.",
    date: "Offer extended through December 6, 2026.",
    directions: "Get directions",
  },
};
const viewports = {
  desktop: { width: 1280, height: 900 },
  tablet: { width: 768, height: 900 },
  phone: { width: 390, height: 844 },
};

for (const [locale, copy] of Object.entries(locales)) {
  for (const [device, viewport] of Object.entries(viewports)) {
    test(`${locale} ${device} matches the approved layout and directions CTA`, async ({ page }, testInfo) => {
      await page.setViewportSize(viewport);
      await page.emulateMedia({ reducedMotion: "reduce" });
      await servePopups(page);
      await page.goto(`/${locale}`);

      const dialog = page.getByRole("dialog", { name: copy.name });
      const directions = dialog.getByRole("link", { name: copy.directions });
      await expect(dialog).toBeVisible();
      await expect(dialog).toHaveAccessibleDescription(`${copy.detail} ${copy.date}`);
      await expect(dialog.getByRole("link")).toHaveCount(1);
      await expect(directions).toHaveAttribute("href", mapsHref);
      await expect(directions).toHaveAttribute("target", "_blank");
      await expect(dialog).toHaveCSS("animation-name", "none");
      const art = dialog.locator("img");
      await expect.poll(() => art.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0);

      const imagePosition = (await art.boundingBox())!;
      const ctaPosition = (await directions.boundingBox())!;
      if (device === "desktop") {
        expect(ctaPosition.x).toBeGreaterThan(imagePosition.x + imagePosition.width);
      } else {
        expect(ctaPosition.y).toBeGreaterThan(imagePosition.y + imagePosition.height);
      }
      await page.screenshot({ path: testInfo.outputPath(`cyber-monday-${locale}-${device}.png`) });
    });
  }
}

for (const dismissal of ["close button", "Escape"] as const) {
  test(`${dismissal} restores focus after containing Tab and recording a single session impression`, async ({ page }) => {
    const feed = Promise.withResolvers<void>();
    await servePopups(page, lastIncluded, feed.promise);
    await page.goto("/en");
    const logo = page.locator("header a").first();
    await logo.focus();
    await expect(logo).toBeFocused();
    feed.resolve();

    const dialog = page.getByRole("dialog", { name: locales.en.name });
    const close = dialog.getByRole("button", { name: "Close promotion" });
    const directions = dialog.getByRole("link", { name: locales.en.directions });
    await expect(close).toBeFocused();
    await page.keyboard.press("Shift+Tab");
    await expect(directions).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(close).toBeFocused();
    if (dismissal === "Escape") await page.keyboard.press("Escape");
    else await close.click();
    await expect(dialog).toHaveCount(0);
    await expect(logo).toBeFocused();
    expect(await page.evaluate(() => sessionStorage.getItem("popup:cyber-monday-gift-cards-2026:1"))).toBe("1");

    await page.reload();
    await expect(page.locator('iframe[title="promotion"]')).toBeVisible();
    await expect(dialog).toHaveCount(0);
  });
}

for (const locale of ["es", "ar"]) {
  test(`Subscription remains eligible in ${locale} without marking Cyber Monday seen`, async ({ page }) => {
    await servePopups(page);
    await page.goto(`/${locale}`);
    await expect(page.locator('iframe[title="promotion"]')).toBeVisible();
    expect(await page.evaluate(() => sessionStorage.getItem("popup:cyber-monday-gift-cards-2026:1"))).toBeNull();
  });
}

test("Subscription wins at the first timestamp after the exact campaign expiry", async ({ page }) => {
  await servePopups(page, firstExcluded);
  await page.goto("/en");
  await expect(page.locator('iframe[title="promotion"]')).toBeVisible();
  await expect(page.getByRole("dialog", { name: locales.en.name })).toHaveCount(0);
});

test("the directions link is reachable on a short screen", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 300 });
  await servePopups(page);
  await page.goto("/fr");
  const dialog = page.getByRole("dialog", { name: locales.fr.name });
  const directions = dialog.getByRole("link", { name: locales.fr.directions });
  await directions.scrollIntoViewIfNeeded();
  await expect(directions).toBeInViewport({ ratio: 1 });
  await directions.focus();
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
});
