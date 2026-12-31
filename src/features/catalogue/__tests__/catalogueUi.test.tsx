import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import CataloguePage from "@/app/(public)/catalogue/page";
import { listActiveCategories, searchCatalogueBooks } from "../services/catalogueService";
import { BookCover } from "../components/BookCover";
import { CatalogueExplorer } from "../components/CatalogueExplorer";
import { HomeShowcase } from "../components/HomeShowcase";
import { PublicShell } from "@/shared/components/PublicShell";
import type { CatalogueBookItem } from "../types/catalogueTypes";

vi.mock("../services/catalogueService", () => ({
  listActiveCategories: vi.fn(),
  searchCatalogueBooks: vi.fn(),
}));

vi.mock("@/shared/components/AccountControl", () => ({
  AccountControl: () => null,
}));

const cosmos: CatalogueBookItem = {
  id: "cosmos",
  title: "Cosmos",
  author: "Carl Sagan",
  isbn: "9780345539434",
  shelfLocation: "Rack C-1",
  coverImageUrl: null,
  createdAt: new Date("2026-01-01"),
  categories: [{ id: "science", name: "Natural Science", slug: "science" }],
  availableCopiesCount: 1,
  totalCopiesCount: 1,
};

describe("public catalogue experience", () => {
  it("handles repeated and whitespace-padded URL parameters before querying", async () => {
    vi.mocked(listActiveCategories).mockResolvedValue(cosmos.categories);
    vi.mocked(searchCatalogueBooks).mockResolvedValue([cosmos]);

    const page = await CataloguePage({
      searchParams: Promise.resolve({
        q: [" Cosmos ", "ignored"],
        category: [" science ", "fiction"],
        available: ["true", "false"],
        sort: ["title", "newest"],
      }),
    });

    expect(searchCatalogueBooks).toHaveBeenCalledWith({
      query: "Cosmos",
      categorySlug: "science",
      availableOnly: true,
      sort: "title",
    });
    render(page);
    expect(screen.getByLabelText("Search by title, author, or ISBN")).toHaveValue("Cosmos");
    expect(screen.getByLabelText("Filter by category")).toHaveValue("science");
    expect(screen.getByLabelText("Available now")).toBeChecked();
    expect(screen.getByLabelText("Sort order")).toHaveValue("title");
    expect(screen.getByRole("link", { name: "Reset Filters" })).toHaveAttribute("href", "/catalogue");
  });

  it("keeps a reset action when a filter has results and avoids showing it unnecessarily", () => {
    const { rerender } = render(
      <CatalogueExplorer
        books={[cosmos]}
        categories={cosmos.categories}
        initialQuery=""
        initialCategorySlug=""
        initialAvailableOnly={false}
        initialSort="newest"
      />,
    );
    expect(screen.queryByRole("link", { name: "Reset Filters" })).not.toBeInTheDocument();

    rerender(
      <CatalogueExplorer
        books={[cosmos]}
        categories={cosmos.categories}
        initialQuery=""
        initialCategorySlug="science"
        initialAvailableOnly={false}
        initialSort="newest"
      />,
    );
    expect(screen.getByRole("link", { name: "Reset Filters" })).toHaveAttribute("href", "/catalogue");
    expect(screen.getByRole("heading", { level: 2, name: "Catalogue Results" })).toBeInTheDocument();
  });

  it("shows meaningful fallback content when a remote cover cannot load", () => {
    const { rerender } = render(
      <BookCover title="Cosmos" author="Carl Sagan" coverImageUrl="https://example.com/cover.jpg" />,
    );
    const cover = screen.getByRole("img", { name: "Cover of Cosmos" });
    expect(cover).toHaveAttribute("loading", "lazy");
    fireEvent.error(cover);
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
    expect(screen.getByText("Cosmos")).toBeVisible();
    expect(screen.getByText("Carl Sagan")).toBeVisible();

    rerender(<BookCover title="Cosmos" author="Carl Sagan" coverImageUrl="https://example.com/new.jpg" />);
    expect(screen.getByRole("img", { name: "Cover of Cosmos" })).toHaveAttribute("src", "https://example.com/new.jpg");
  });

  it("provides a skip link to the main region and routes signed-out members to sign-in", () => {
    render(<PublicShell isClerkEnabled={false} isSignedIn={false}>Catalogue content</PublicShell>);
    expect(screen.getByRole("link", { name: "Skip to main content" })).toHaveAttribute("href", "#main-content");
    expect(screen.getByRole("main")).toHaveAttribute("id", "main-content");
    for (const portalLink of screen.getAllByRole("link", { name: "Member Portal" })) {
      expect(portalLink).toHaveAttribute("href", "/sign-in?redirect_url=%2Fmember");
    }
  });

  it("routes the membership CTA to account creation for visitors and the portal for members", () => {
    const { rerender } = render(
      <HomeShowcase categories={[]} availableBooks={[]} newestBooks={[]} isSignedIn={false} />,
    );
    expect(screen.getByRole("link", { name: "Apply for Membership" })).toHaveAttribute("href", "/sign-up?redirect_url=%2Fmember");
    rerender(<HomeShowcase categories={[]} availableBooks={[]} newestBooks={[]} isSignedIn />);
    expect(screen.getByRole("link", { name: "Apply for Membership" })).toHaveAttribute("href", "/member");
  });
});
