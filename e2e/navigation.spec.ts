import { test, expect } from "@playwright/test";

const localeCases = [
  {
    code: "fr",
    book: "Réserver",
    giftCards: "Cartes-cadeaux",
    about: "Pourquoi nous",
    appointments: "Rendez-vous",
    pages: [
      { link: "Services", heading: /nos services/i, path: "/fr/services" },
      {
        link: "Pourquoi nous",
        heading: /pourquoi nous choisir/i,
        path: "/fr/about",
      },
      { link: "Contact", heading: /nous contacter/i, path: "/fr/contact" },
    ],
  },
  {
    code: "en",
    book: "Book now",
    giftCards: "Gift Cards",
    about: "About",
    appointments: "Appointments",
    pages: [
      { link: "Services", heading: /our services/i, path: "/en/services" },
      { link: "About", heading: /why choose us/i, path: "/en/about" },
      { link: "Contact", heading: /contact us/i, path: "/en/contact" },
    ],
  },
];

// "/" redirect behavior is covered deterministically in i18n.spec.ts.

for (const loc of localeCases) {
  test.describe(`navigation (${loc.code})`, () => {
    test("homepage loads with branding", async ({ page }) => {
      await page.goto(`/${loc.code}`);
      await expect(page).toHaveTitle(/Sans Souci/i);
      await expect(
        page
          .locator("header")
          .getByRole("link", { name: "Sans Souci Ongles & Spa" }),
      ).toBeVisible();
    });

    for (const { link, heading, path } of loc.pages) {
      test(`header nav → ${link}`, async ({ page }) => {
        await page.goto(`/${loc.code}`);
        await page
          .locator("header")
          .getByRole("link", { name: link, exact: true })
          .click();
        await expect(page).toHaveURL(new RegExp(`${path}$`));
        await expect(
          page.getByRole("heading", { name: heading }).first(),
        ).toBeVisible();
      });
    }

    for (const mobile of [false, true]) {
      test(`${mobile ? "mobile" : "desktop"} header links to Gift Cards after Services`, async ({ page }) => {
        if (mobile) await page.setViewportSize({ width: 390, height: 844 });
        await page.route("**/api/popups*", (route) =>
          route.fulfill({ json: { popup: null } }),
        );
        await page.goto(`/${loc.code}/contact`);
        const header = page.locator("header");
        const menuToggle = header.getByRole("button", { name: "Toggle menu" });
        if (mobile) await menuToggle.click();

        const nav = header.getByRole("navigation");
        const links = nav.getByRole("link");
        await expect(links.nth(1)).toHaveText("Services");
        await expect(links.nth(2)).toHaveText(loc.giftCards);
        await expect(links.nth(3)).toHaveText(loc.about);
        await expect(nav.getByRole("link", { name: loc.appointments, exact: true })).toHaveCount(0);

        await links.nth(2).click();
        await expect(page).toHaveURL(new RegExp(`/${loc.code}#gift-cards$`));
        if (mobile) await expect(menuToggle).toHaveAttribute("aria-expanded", "false");
        await expect(page.locator("#gift-cards-title")).toBeInViewport();
      });
    }

    test("Book now points to the appointments page (with the embedded widget)", async ({
      page,
    }) => {
      await page.goto(`/${loc.code}`);
      const book = page.locator("header").getByRole("link", { name: loc.book });
      await expect(book).toHaveAttribute("href", `/${loc.code}/appointments`);
    });
  });
}
