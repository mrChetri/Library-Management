import { test, expect } from "@playwright/test";

test.describe("Foundation & Warm Editorial Shell", () => {
  test("renders public shell with utility strip, pill search, categories bar, and footer", async ({
    page,
  }) => {
    await page.goto("/");

    await expect(
      page.getByText("Free Borrowing for Members • 2-Day Hold Window • 14-Day Loans")
    ).toBeVisible();

    await expect(
      page.getByPlaceholder("Search by title, author, or ISBN...")
    ).toBeVisible();

    await expect(
      page.getByRole("navigation", { name: "Primary catalogue navigation" })
    ).toBeVisible();

    await expect(
      page.getByRole("heading", { name: /discover/i })
    ).toBeVisible();

    await expect(
      page.getByRole("heading", { name: "How Borrowing Works" })
    ).toBeVisible();

    await expect(page.locator("footer")).toContainText("Civic Reading Room");
  });

  test("blocks unauthenticated users from /member and /admin routes", async ({
    page,
  }) => {
    for (const protectedPath of [
      "/member",
      "/member/profile",
      "/admin",
      "/admin/applications",
      "/admin/members",
    ]) {
      await page.goto(protectedPath);
      await expect(page).toHaveURL(/\/sign-in/);
    }
  });
});
