import { expect, test, type Locator } from "@playwright/test";

const locales = {
  en: { book: "Book now", call: "Call now", quickContact: "Quick contact" },
  fr: { book: "Réserver", call: "Appelez-nous", quickContact: "Contact rapide" },
  es: { book: "Reservar", call: "Llámanos", quickContact: "Contacto rápido" },
  ar: { book: "احجزي الآن", call: "اتصلي بنا", quickContact: "تواصل سريع" },
} as const;

function artwork(link: Locator, pseudo = "::before") {
  return link.evaluate(async (el, part) => {
    const style = getComputedStyle(el, part);
    const url = style.backgroundImage.match(/^url\("(.*)"\)$/)?.[1];
    if (!url || style.content !== '\"\"') return "none";

    const image = new Image();
    image.src = url;
    await image.decode();
    return url;
  }, pseudo);
}

const logoLink = (header: Locator) =>
  header.getByRole("link", { name: "Sans Souci Ongles & Spa", exact: true });

test.describe("seasonal accents", () => {
  test.use({ timezoneId: "Asia/Tokyo", contextOptions: { reducedMotion: "reduce" } });

  test.beforeEach(async ({ page }) => {
    await page.route("**/api/popups", route => route.fulfill({ json: { popup: null } }));
  });

  test("selects a different illustration for each month and changes on a full load at Toronto midnight", async ({ page }) => {
    await page.clock.setFixedTime(new Date("2026-12-01T04:59:59.999Z"));
    await page.goto("/en/about");
    const logo = logoLink(page.getByRole("banner"));
    await expect.poll(() => artwork(logo)).not.toBe("none");
    const november = await artwork(logo);

    await page.clock.setFixedTime(new Date("2026-12-01T05:00:00.000Z"));
    expect(await artwork(logo)).toBe(november);
    await page.reload();
    await expect.poll(() => artwork(logo)).toMatch(/\/12\.webp$/);
    const december = await artwork(logo);

    await page.clock.setFixedTime(new Date("2027-01-01T04:59:59.999Z"));
    await page.reload();
    await expect.poll(() => artwork(logo)).toBe(december);
    await page.clock.setFixedTime(new Date("2027-01-01T05:00:00.000Z"));
    await page.reload();
    await expect.poll(() => artwork(logo)).toMatch(/\/1\.webp$/);
    const january = await artwork(logo);

    const months = new Set([november, december, january]);
    for (let month = 2; month <= 10; month += 1) {
      const midnight = new Date(Date.UTC(2027, month - 1, 1, month <= 3 ? 5 : 4));
      await page.clock.setFixedTime(midnight);
      await page.reload();
      await expect.poll(() => artwork(logo)).toMatch(new RegExp(`/${month}\\.webp$`));
      const image = await artwork(logo);
      expect(months.has(image), `month ${month} should have its own illustration`).toBe(false);
      months.add(image);
      if (month === 6) {
        await page.clock.setFixedTime(new Date("2027-07-01T03:59:59.999Z"));
        await page.reload();
        await expect.poll(() => artwork(logo)).toBe(image);
      }
    }
    expect(months.size).toBe(12);
    await page.clock.setFixedTime(new Date("2028-01-01T05:00:00.000Z"));
    await page.reload();
    await expect.poll(() => artwork(logo)).toBe(january);
  });

  test("decorates site-owned booking buttons and leaves the footer phone link plain", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.clock.setFixedTime(new Date("2026-12-15T12:00:00Z"));
    await page.goto("/en");

    const header = page.getByRole("banner");
    await expect.poll(() => artwork(header.getByRole("link", { name: "Book now", exact: true }))).not.toBe("none");
    const main = page.getByRole("main");
    const book = main.getByRole("link", { name: "Book now", exact: true }).first();
    const call = main.getByRole("link", { name: "Call now", exact: true }).first();
    await expect.poll(() => artwork(book)).not.toBe("none");
    await expect.poll(() => artwork(call)).not.toBe("none");
    const footerPhone = page.getByRole("contentinfo").locator('a[href^="tel:"]');
    await expect(footerPhone).toHaveAttribute("href", "tel:+14505056450");
    expect(await artwork(footerPhone)).toBe("none");
  });

  test("keeps the Laval call artwork above the unpadded phone link", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    await page.clock.setFixedTime(new Date("2026-12-15T12:00:00Z"));
    await page.goto("/en/laval");

    const call = page.getByRole("main").locator('a[href^="tel:"]');
    await expect.poll(() => artwork(call)).toMatch(/\/12\.webp$/);
    const artworkBottom = await call.evaluate(el => {
      const mark = getComputedStyle(el, "::before");
      return parseFloat(mark.top) + parseFloat(mark.height);
    });
    expect(artworkBottom).toBeLessThanOrEqual(0);
  });

  for (const [locale, labels] of Object.entries(locales)) {
    test(`keeps ${locale} logo, menu and quick actions usable at 320 px`, async ({ page, context, baseURL }) => {
      await page.setViewportSize({ width: 320, height: 700 });
      await context.addCookies([{ name: "ss_consent", value: "denied", url: baseURL! }]);
      await page.clock.setFixedTime(new Date("2026-12-15T12:00:00Z"));
      await page.goto(`/${locale}/about`);
      await page.evaluate(() => document.fonts.ready);
      const header = page.getByRole("banner");
      const logo = logoLink(header);
      const toggle = header.getByRole("button", { name: "Toggle menu" });
      await toggle.click();
      await expect(toggle).toHaveAttribute("aria-expanded", "true");
      const menuBook = header.getByRole("link", { name: labels.book, exact: true });
      const bar = page.getByRole("navigation", { name: labels.quickContact });
      const book = bar.getByRole("link", { name: labels.book, exact: true });
      const call = bar.getByRole("link", { name: labels.call, exact: true });
      await expect(menuBook).toHaveAttribute("href", `/${locale}/appointments`);
      await expect(book).toHaveAttribute("href", `/${locale}/appointments`);
      await expect(call).toHaveAttribute("href", "tel:+14505056450");
      await expect.poll(() => artwork(logo, "::after")).not.toBe("none");
      for (const link of [logo, menuBook, book, call]) {
        await expect.poll(() => artwork(link)).not.toBe("none");
        await expect(link).toBeVisible();
        const pointerEvents = await link.evaluate(el => getComputedStyle(el, "::before").pointerEvents);
        expect(pointerEvents).toBe("none");
        await link.click({ trial: true });
        const { decorated, original } = await link.evaluate((el) => {
          const root = el.ownerDocument.documentElement;
          function bounds() {
            const { x, y, width, height } = el.getBoundingClientRect();
            return { x, y, width, height };
          }
          const decorated = bounds();
          root.removeAttribute("data-seasonal-accents");
          const original = bounds();
          root.setAttribute("data-seasonal-accents", "");
          return { decorated, original };
        });
        expect(decorated).toEqual(original);
      }
      if (locale === "ar") await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    });
  }
});

test.describe("original controls without JavaScript", () => {
  test.use({ javaScriptEnabled: false, viewport: { width: 1280, height: 800 } });

  test("preserves the logo and desktop booking link", async ({ page }) => {
    await page.goto("/en/about");
    const header = page.getByRole("banner");
    await expect(logoLink(header)).toHaveAttribute("href", "/en");
    const book = header.getByRole("link", { name: "Book now", exact: true });
    await expect(book).toBeVisible();
    await expect(book).toHaveAttribute("href", "/en/appointments");
    expect(await artwork(book)).toBe("none");
  });
});
