import { test, expect, type Locator } from "@playwright/test";

const order = "https://app.squareup.com/gift/MLVSG2TJ8XW6Z/order";
const balance = "https://app.squareup.com/gift/MLVSG2TJ8XW6Z/check-balance";
const reload = "https://app.squareup.com/gift/MLVSG2TJ8XW6Z/reload";

const copy = {
  fr: { buy: "Acheter une carte-cadeau", check: "Vérifier le solde", reload: "Recharger la carte", question: "Vendez-vous des cartes-cadeaux?" },
  en: { buy: "Buy a gift card", check: "Check balance", reload: "Reload card", question: "Do you sell gift cards?" },
  es: { buy: "Comprar tarjeta de regalo", check: "Consultar el saldo", reload: "Recargar la tarjeta", question: "¿Venden tarjetas de regalo?" },
  ar: { buy: "شراء بطاقة هدية", check: "التحقق من الرصيد", reload: "إعادة شحن البطاقة", question: "هل تبيعون بطاقات هدايا؟" },
} as const;

async function expectGiftLinks(region: Locator, labels: (typeof copy)[keyof typeof copy]) {
  const links = region.getByRole("link");
  await expect(links).toHaveText([labels.buy, labels.check, labels.reload]);
  await expect(links.nth(0)).toHaveAttribute("href", order);
  await expect(links.nth(1)).toHaveAttribute("href", balance);
  await expect(links.nth(2)).toHaveAttribute("href", reload);
  return links;
}

test.describe("permanent gift cards", () => {
  test.use({ javaScriptEnabled: false });

  for (const [locale, labels] of Object.entries(copy)) {
    test(`${locale} serves accessible homepage and FAQ links without JavaScript`, async ({ page }, testInfo) => {
      for (const viewport of [{ width: 1280, height: 900 }, { width: 390, height: 844 }, { width: 320, height: 700 }]) {
        await page.setViewportSize(viewport);
        await page.goto(`/${locale}`);
        await expect(page.locator(`header nav a[href="/${locale}#gift-cards"]`)).toHaveCount(1);
        const section = page.locator("#gift-cards");
        const links = await expectGiftLinks(section, labels);
        if (viewport.width <= 390) {
          const actions = await links.evaluateAll(async (anchors) => {
            await document.fonts.ready;
            return anchors.slice(1).map((anchor) => {
              const text = document.createRange();
              text.selectNodeContents(anchor);
              return {
                top: anchor.getBoundingClientRect().top,
                lines: text.getClientRects().length,
              };
            });
          });
          expect(actions[0].top).toBe(actions[1].top);
          expect(actions.map(({ lines }) => lines)).toEqual([1, 1]);
        }
        if (locale === "es" && viewport.width === 320) {
          const lines = await links.nth(0).evaluate(async (link) => {
            await document.fonts.ready;
            const text = document.createRange();
            text.selectNodeContents(link);
            return text.getClientRects().length;
          });
          expect(lines).toBe(1);
        }
        await links.nth(0).focus();
        await page.keyboard.press("Tab");
        await expect(links.nth(1)).toBeFocused();
        await page.keyboard.press("Tab");
        await expect(links.nth(2)).toBeFocused();
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(viewport.width);
        if (viewport.width > 320) {
          await section.screenshot({ path: testInfo.outputPath(`${locale}-homepage-${viewport.width}.png`) });
        }
      }

      await page.goto(`/${locale}/faq`);
      const question = page.locator("summary").filter({ hasText: labels.question });
      const item = page.locator("details").filter({ has: question });
      await question.focus();
      await page.keyboard.press("Enter");
      const links = await expectGiftLinks(item, labels);
      await page.keyboard.press("Tab");
      await expect(links.nth(0)).toBeFocused();
      const answer = (await item.locator("p").textContent())!.trim();
      const schema = await page.locator('script[type="application/ld+json"]').allTextContents();
      const faq = schema.map((json) => JSON.parse(json)).find((entry) => entry["@type"] === "FAQPage");
      expect(faq.mainEntity).toContainEqual({
        "@type": "Question",
        name: labels.question,
        acceptedAnswer: { "@type": "Answer", text: answer },
      });
      const markdown = await page.request.get(`/${locale}/faq.md`);
      expect(await markdown.text()).toContain(answer);
    });
  }
});
