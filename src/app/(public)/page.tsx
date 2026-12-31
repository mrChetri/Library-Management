import { auth } from "@clerk/nextjs/server";
import { isClerkConfigured } from "@/shared/auth/clerk-config";
import { HomeShowcase } from "@/features/catalogue/components/HomeShowcase";
import {
  listActiveCategories,
  searchCatalogueBooks,
} from "@/features/catalogue/services/catalogueService";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [categories, availableBooks, newestBooks, session] = await Promise.all([
    listActiveCategories().catch(() => []),
    searchCatalogueBooks({ availableOnly: true, sort: "newest", limit: 4 }).catch(
      () => []
    ),
    searchCatalogueBooks({ sort: "newest", limit: 4 }).catch(() => []),
    isClerkConfigured() ? auth() : Promise.resolve(null),
  ]);

  return (
    <HomeShowcase
      categories={categories}
      availableBooks={availableBooks}
      newestBooks={newestBooks}
      isSignedIn={Boolean(session?.userId)}
    />
  );
}
