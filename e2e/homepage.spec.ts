import { test, expect } from "@playwright/test";
import reviewsData from "../src/data/google-reviews.json";
import frDict from "../src/dictionaries/fr.json";
import type { Review } from "../src/lib/reviews";

test.describe("homepage enhancements (/fr)", () => {
  test("hero has a Call Now tel link", async ({ page }) => {
    await page.goto("/fr");
    const call = page.getByRole("link", { name: /appelez-nous/i }).first();
    await expect(call).toHaveAttribute("href", "tel:+14505056450");
  });

  test("testimonials track the committed review data", async ({ page }) => {
    await page.goto("/fr");
    // There is no marquee: Testimonials.tsx renders a grid of at most 4
    // ReviewCards (testimonials.ts caps the data at 6). With zero fetched
    // bodies the band shows the empty label instead. Both states derive from
    // the committed JSON, so a future review fetch needs no test edit.
    const reviews: readonly Pick<Review, "author">[] = reviewsData.reviews;
    const expected = reviews.slice(0, 4);
    const band = page.locator("section", {
      has: page.getByText(/nos avis/i),
    });
    if (expected.length === 0) {
      await expect(band.getByText(frDict.reviewsPage.empty)).toBeVisible();
      await expect(band.locator("figure")).toHaveCount(0);
    } else {
      await expect(band.locator("figure")).toHaveCount(expected.length);
      await expect(
        band.getByText(expected[0].author, { exact: true }).first(),
      ).toBeVisible();
    }
  });

  test("service cards render real images (not placeholder)", async ({
    page,
  }) => {
    await page.goto("/fr");
    await expect(
      page.locator('img[srcset*="images%2Fservices"]').first(),
    ).toBeVisible();
  });

  test("header shows the logo with brand alt text", async ({ page }) => {
    await page.goto("/fr");
    await expect(
      page
        .locator("header")
        .getByRole("img", { name: "Sans Souci Ongles & Spa" }),
    ).toBeVisible();
  });
});
