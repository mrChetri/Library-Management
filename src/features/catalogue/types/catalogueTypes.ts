export interface CatalogueCategorySummary {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
}

export interface CatalogueBookItem {
  id: string;
  title: string;
  author: string;
  isbn: string | null;
  shelfLocation: string;
  coverImageUrl: string | null;
  createdAt: Date;
  categories: CatalogueCategorySummary[];
  availableCopiesCount: number;
  totalCopiesCount: number;
}

export interface CatalogueBookDetail extends CatalogueBookItem {
  language: string | null;
  publisher: string | null;
  publicationYear: number | null;
  description: string | null;
}

export type CatalogueSortOption = "newest" | "title";

export interface CatalogueSearchFilters {
  query?: string;
  categorySlug?: string;
  availableOnly?: boolean;
  sort?: CatalogueSortOption;
  limit?: number;
}
