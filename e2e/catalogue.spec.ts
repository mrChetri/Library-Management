import { test, expect } from "@playwright/test";

test.describe("Public Catalogue Discovery & Book Detail", () => {
  test("displays Available Now & Newest Arrivals on homepage and supports search, filter, sort, and book detail prompt", async ({
    page,
  }) => {
    await page.goto("/");

    await expect(
      page.getByRole("heading", { name: "Available Now" })
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Newest Arrivals" })
    ).toBeVisible();
    await expect(page.getByText("Cosmos").first()).toBeVisible();

    // Navigate to catalogue and search by hyphenated ISBN
    await page.goto("/catalogue");
    await page
      .getByPlaceholder("Search title, author, or ISBN...")
      .fill("978-0-441-47812-5");
    await page.getByRole("button", { name: "Apply" }).click();

    await expect(
      page.getByRole("heading", { name: "The Left Hand of Darkness" })
    ).toBeVisible();
    await expect(page.getByText("1 title found")).toBeVisible();

    // Search by author
    await page.goto("/catalogue");
    await page
      .getByPlaceholder("Search title, author, or ISBN...")
      .fill("Sagan");
    await page.getByRole("button", { name: "Apply" }).click();
    await expect(page.getByRole("heading", { name: "Cosmos" })).toBeVisible();

    // Sort all books Title (A-Z) and verify ordering
    await page.goto("/catalogue?sort=title");
    const headings = await page.locator("main h3").allTextContents();
    expect(headings.indexOf("Braiding Sweetgrass")).toBeLessThan(
      headings.indexOf("The Warmth of Other Suns")
    );

    // Filter by category + Available now
    await page.goto("/catalogue");
    await page.locator("#catalogue-category").selectOption("fiction");
    await page.getByLabel("Available now").check();
    await page.locator("#catalogue-sort").selectOption("title");
    await page.getByRole("button", { name: "Apply" }).click();

    await expect(
      page.getByRole("heading", { name: "The Left Hand of Darkness" })
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Pachinko" })
    ).not.toBeVisible();

    // Open book detail page
    await page
      .getByRole("heading", { name: "The Left Hand of Darkness" })
      .click();
    await expect(page).toHaveURL(/\/books\//);
    await expect(page.getByText("Rack A-2")).toBeVisible();
    await expect(page.getByText(/Available \(2 copies\)/)).toBeVisible();

    // Clicking Request to Borrow prompts unauthenticated visitor
    await page.getByText("Request to Borrow").click();
    await expect(
      page.getByText(/Sign in or apply for library membership/i)
    ).toBeVisible();
  });
});

test("catalogue supports shared filter URLs, usable mobile controls, and keyboard navigation", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/catalogue?q=Cosmos&q=ignored&category=science&category=fiction");
  await expect(page.getByRole("heading", { name: "Cosmos" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Reset Filters" })).toBeVisible();
  await expect(page.locator("#catalogue-query")).toHaveValue("Cosmos");

  // Navigation and forms should fit even at the narrowest supported mobile width.
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 844 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    const apply = await page.getByRole("button", { name: "Apply" }).boundingBox();
    expect(apply?.height).toBeGreaterThanOrEqual(44);
  }

  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Skip to main content" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("main")).toBeFocused();

  await page.getByRole("link", { name: "Reset Filters" }).click();
  await expect(page.getByRole("heading", { name: "Pachinko" })).toBeVisible();
});

test("signed-out visitors can open the membership flow directly", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Apply for Membership" }).click();
  await expect(page).toHaveURL(/\/sign-up\?/);
  await expect(page.getByRole("heading", { name: "Create Account" })).toBeVisible();
});
