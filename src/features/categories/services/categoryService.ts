import { prisma } from "@/shared/db/prisma";
import type {
  CreateCategoryInput,
  SetCategoryActiveInput,
  UpdateCategoryInput,
} from "../schemas/categorySchema";

export function toCategorySlug(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

async function resolveUniqueCategorySlug(
  name: string,
  excludeCategoryId?: string
): Promise<string> {
  const slug = toCategorySlug(name);
  if (!slug) {
    throw new Error("Category name must include letters or numbers");
  }

  const duplicate = await prisma.category.findFirst({
    where: {
      ...(excludeCategoryId ? { id: { not: excludeCategoryId } } : {}),
      OR: [{ name: { equals: name, mode: "insensitive" } }, { slug }],
    },
  });
  if (duplicate) {
    throw new Error("A category with this name already exists");
  }

  return slug;
}

export async function listAllCategoriesForAdmin() {
  return prisma.category.findMany({
    orderBy: [{ isActive: "desc" }, { name: "asc" }],
    include: {
      _count: {
        select: { books: true },
      },
    },
  });
}

export async function createCategory(input: CreateCategoryInput) {
  const slug = await resolveUniqueCategorySlug(input.name);

  return prisma.category.create({
    data: {
      name: input.name,
      slug,
      description: input.description || null,
      isActive: true,
    },
  });
}

export async function updateCategory(input: UpdateCategoryInput) {
  const slug = await resolveUniqueCategorySlug(input.name, input.id);

  return prisma.category.update({
    where: { id: input.id },
    data: {
      name: input.name,
      slug,
      description: input.description || null,
    },
  });
}

export async function setCategoryActive(input: SetCategoryActiveInput) {
  return prisma.category.update({
    where: { id: input.id },
    data: { isActive: input.isActive },
  });
}
