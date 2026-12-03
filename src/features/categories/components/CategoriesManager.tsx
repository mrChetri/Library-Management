"use client";

import { useState, useTransition } from "react";
import { Pencil, Plus, Power } from "lucide-react";
import {
  createCategoryAction,
  setCategoryActiveAction,
  updateCategoryAction,
} from "../actions/categoryActions";

export interface AdminCategoryRow {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  isActive: boolean;
  bookCount: number;
}

interface CategoriesManagerProps {
  initialCategories: AdminCategoryRow[];
}

export function CategoriesManager({
  initialCategories,
}: CategoriesManagerProps) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function resetForm() {
    setName("");
    setDescription("");
    setEditingId(null);
    setErrorMessage(null);
  }

  function handleStartEdit(category: AdminCategoryRow) {
    setEditingId(category.id);
    setName(category.name);
    setDescription(category.description ?? "");
    setErrorMessage(null);
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);

    startTransition(async () => {
      const result = editingId
        ? await updateCategoryAction({ id: editingId, name, description })
        : await createCategoryAction({ name, description });

      if (!result.ok) {
        setErrorMessage(result.error);
        return;
      }

      resetForm();
    });
  }

  function handleToggleActive(category: AdminCategoryRow) {
    setErrorMessage(null);
    startTransition(async () => {
      const result = await setCategoryActiveAction({
        id: category.id,
        isActive: !category.isActive,
      });
      if (!result.ok) {
        setErrorMessage(result.error);
      }
    });
  }

  return (
    <div className="space-y-6">
      {/* Create / Edit Form */}
      <section className="rounded-xl border border-[var(--border-subtle)] bg-white p-6">
        <h2 className="font-heading text-lg font-semibold text-[var(--text-primary)]">
          {editingId ? "Edit Category" : "Add Category"}
        </h2>
        <form onSubmit={handleSubmit} className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="category-name"
              className="block text-sm font-medium text-[var(--text-primary)]"
            >
              Category Name
            </label>
            <input
              id="category-name"
              type="text"
              required
              minLength={2}
              maxLength={60}
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="e.g., Literary Fiction"
              className="mt-1.5 w-full rounded-lg border border-[var(--border-subtle)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--border-navy)] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="category-description"
              className="block text-sm font-medium text-[var(--text-primary)]"
            >
              Description (optional)
            </label>
            <input
              id="category-description"
              type="text"
              maxLength={240}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Short summary for public discovery"
              className="mt-1.5 w-full rounded-lg border border-[var(--border-subtle)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--border-navy)] focus:outline-none"
            />
          </div>

          {errorMessage && (
            <p className="sm:col-span-2 text-sm font-medium text-[var(--status-danger-text)]">
              {errorMessage}
            </p>
          )}

          <div className="sm:col-span-2 flex flex-wrap items-center gap-3">
            <button
              type="submit"
              disabled={isPending}
              className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[var(--accent-terracotta)] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[var(--accent-terracotta-hover)] disabled:opacity-60"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>
                {isPending
                  ? "Saving..."
                  : editingId
                    ? "Save Changes"
                    : "Create Category"}
              </span>
            </button>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="cursor-pointer rounded-lg border border-[var(--border-subtle)] px-4 py-2 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-blush)]"
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      </section>

      {/* Categories Table */}
      <section className="overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-blush)] text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              <tr>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Slug</th>
                <th className="px-4 py-3">Books</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {initialCategories.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-4 py-8 text-center text-[var(--text-muted)]"
                  >
                    No categories created yet.
                  </td>
                </tr>
              ) : (
                initialCategories.map((category) => (
                  <tr key={category.id} className="hover:bg-[var(--bg-blush)]/40">
                    <td className="px-4 py-3.5">
                      <p className="font-medium text-[var(--text-primary)]">
                        {category.name}
                      </p>
                      {category.description && (
                        <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                          {category.description}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs text-[var(--text-secondary)]">
                      {category.slug}
                    </td>
                    <td className="px-4 py-3.5 tabular-nums text-[var(--text-secondary)]">
                      {category.bookCount}
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={
                          category.isActive
                            ? "inline-flex rounded-full bg-[var(--status-success-bg)] px-2.5 py-0.5 text-xs font-medium text-[var(--status-success-text)]"
                            : "inline-flex rounded-full bg-[var(--status-neutral-bg)] px-2.5 py-0.5 text-xs font-medium text-[var(--status-neutral-text)]"
                        }
                      >
                        {category.isActive ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleStartEdit(category)}
                          disabled={isPending}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[var(--border-subtle)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-blush)] disabled:opacity-60"
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleActive(category)}
                          disabled={isPending}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[var(--border-subtle)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-blush)] disabled:opacity-60"
                        >
                          <Power className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>
                            {category.isActive ? "Deactivate" : "Activate"}
                          </span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
