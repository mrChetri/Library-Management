import { CatalogueExplorer } from "@/features/catalogue/components/CatalogueExplorer";
import {
  listActiveCategories,
  searchCatalogueBooks,
} from "@/features/catalogue/services/catalogueService";
import type { CatalogueSortOption } from "@/features/catalogue/types/catalogueTypes";

export const dynamic = "force-dynamic";

interface CataloguePageProps {
  searchParams: Promise<{
    q?: string | string[];
    category?: string | string[];
    available?: string | string[];
    sort?: string | string[];
  }>;
}

// Next.js supplies arrays for repeated URL parameters (e.g. ?q=Cosmos&q=books).
// Use the first value consistently so malformed or shared URLs cannot crash search.
function firstParam(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value)?.trim() ?? "";
}

export default async function CataloguePage({
  searchParams,
}: CataloguePageProps) {
  const params = await searchParams;
  const query = firstParam(params.q);
  const categorySlug = firstParam(params.category);
  const availableOnly = firstParam(params.available) === "true";
  const sort: CatalogueSortOption =
    firstParam(params.sort) === "title" ? "title" : "newest";

  const [categories, books] = await Promise.all([
    listActiveCategories(),
    searchCatalogueBooks({
      query,
      categorySlug,
      availableOnly,
      sort,
    }),
  ]);

  return (
    <CatalogueExplorer
      books={books}
      categories={categories}
      initialQuery={query}
      initialCategorySlug={categorySlug}
      initialAvailableOnly={availableOnly}
      initialSort={sort}
    />
  );
}
