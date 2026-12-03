import { CatalogueExplorer } from "@/features/catalogue/components/CatalogueExplorer";
import {
  listActiveCategories,
  searchCatalogueBooks,
} from "@/features/catalogue/services/catalogueService";
import type { CatalogueSortOption } from "@/features/catalogue/types/catalogueTypes";

export const dynamic = "force-dynamic";

interface CataloguePageProps {
  searchParams: Promise<{
    q?: string;
    category?: string;
    available?: string;
    sort?: string;
  }>;
}

export default async function CataloguePage({
  searchParams,
}: CataloguePageProps) {
  const params = await searchParams;
  const query = params.q ?? "";
  const categorySlug = params.category ?? "";
  const availableOnly = params.available === "true";
  const sort: CatalogueSortOption = params.sort === "title" ? "title" : "newest";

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
