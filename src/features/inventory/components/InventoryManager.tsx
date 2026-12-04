"use client";

import { useMemo, useState, useTransition } from "react";
import {
  Archive,
  BookOpen,
  CopyPlus,
  Pencil,
  Plus,
  Search,
  Upload,
  X,
} from "lucide-react";
import type { BookCopyStatus } from "@prisma/client";
import {
  addBookCopyAction,
  archiveBookAction,
  createBookAction,
  transitionCopyStatusAction,
  updateBookAction,
} from "../actions/inventoryActions";
import { MANAGEABLE_COPY_STATUSES } from "../schemas/inventorySchema";

export interface InventoryCategoryOption {
  id: string;
  name: string;
}

export interface InventoryCopyRow {
  id: string;
  copyCode: string;
  barcode: string | null;
  conditionNotes: string | null;
  status: BookCopyStatus;
}

export interface InventoryBookRow {
  id: string;
  title: string;
  language: string | null;
  author: string;
  isbn: string | null;
  publisher: string | null;
  publicationYear: number | null;
  description: string | null;
  shelfLocation: string;
  coverImageUrl: string | null;
  archivedAt: string | null;
  categories: InventoryCategoryOption[];
  copies: InventoryCopyRow[];
}

interface InventoryManagerProps {
  initialBooks: InventoryBookRow[];
  categories: InventoryCategoryOption[];
}

const COPY_STATUS_BADGE: Record<
  BookCopyStatus,
  { label: string; className: string }
> = {
  AVAILABLE: {
    label: "Available",
    className:
      "bg-[var(--status-success-bg)] text-[var(--status-success-text)]",
  },
  HELD: {
    label: "Held",
    className:
      "bg-[var(--status-warning-bg)] text-[var(--status-warning-text)]",
  },
  ON_LOAN: {
    label: "On Loan",
    className:
      "bg-[var(--status-warning-bg)] text-[var(--status-warning-text)]",
  },
  MAINTENANCE: {
    label: "Maintenance",
    className:
      "bg-[var(--status-neutral-bg)] text-[var(--status-neutral-text)]",
  },
  LOST: {
    label: "Lost",
    className: "bg-[var(--status-danger-bg)] text-[var(--status-danger-text)]",
  },
  WITHDRAWN: {
    label: "Withdrawn",
    className:
      "bg-[var(--status-neutral-bg)] text-[var(--status-neutral-text)]",
  },
};

type ManageableStatus = (typeof MANAGEABLE_COPY_STATUSES)[number];

export function InventoryManager({
  initialBooks,
  categories,
}: InventoryManagerProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [showArchived, setShowArchived] = useState(false);

  // Book create/edit form state
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingBookId, setEditingBookId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState("");
  const [isbn, setIsbn] = useState("");
  const [language, setLanguage] = useState("");
  const [publisher, setPublisher] = useState("");
  const [publicationYear, setPublicationYear] = useState("");
  const [shelfLocation, setShelfLocation] = useState("");
  const [coverImageUrl, setCoverImageUrl] = useState("");
  const [description, setDescription] = useState("");
  const [selectedCategoryIds, setSelectedCategoryIds] = useState<string[]>([]);
  const [uploadStatus, setUploadStatus] = useState<string | null>(null);

  // Selected book for copies drawer & archive confirmation
  const [copiesBookId, setCopiesBookId] = useState<string | null>(null);
  const [archiveConfirmBookId, setArchiveConfirmBookId] = useState<
    string | null
  >(null);

  // Add copy form state
  const [newCopyBarcode, setNewCopyBarcode] = useState("");
  const [newCopyNotes, setNewCopyNotes] = useState("");

  // Per-copy status edit state
  const [copyStatusDrafts, setCopyStatusDrafts] = useState<
    Record<string, { status: ManageableStatus; notes: string }>
  >({});

  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const filteredBooks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return initialBooks.filter((book) => {
      if (!showArchived && book.archivedAt) {
        return false;
      }
      if (!q) {
        return true;
      }
      return (
        book.title.toLowerCase().includes(q) ||
        book.author.toLowerCase().includes(q) ||
        (book.isbn?.toLowerCase().includes(q) ?? false) ||
        book.shelfLocation.toLowerCase().includes(q)
      );
    });
  }, [initialBooks, searchQuery, showArchived]);

  const activeCopiesBook = useMemo(
    () => initialBooks.find((book) => book.id === copiesBookId) ?? null,
    [initialBooks, copiesBookId],
  );

  const archiveTargetBook = useMemo(
    () => initialBooks.find((book) => book.id === archiveConfirmBookId) ?? null,
    [initialBooks, archiveConfirmBookId],
  );

  function resetBookForm() {
    setEditingBookId(null);
    setTitle("");
    setLanguage(""); //This ensures that when someone starts adding a new book, an old book's language doesn't remain in the form.
    setAuthor("");
    setIsbn("");
    setPublisher("");
    setPublicationYear("");
    setShelfLocation("");
    setCoverImageUrl("");
    setDescription("");
    setSelectedCategoryIds([]);
    setUploadStatus(null);
    setErrorMessage(null);
    setIsFormOpen(false);
  }

  function handleOpenCreate() {
    resetBookForm();
    setIsFormOpen(true);
  }

  function handleOpenEdit(book: InventoryBookRow) {
    setEditingBookId(book.id);
    setTitle(book.title);
    setLanguage(book.language ?? ""); //This makes the existing language appear when the librarian edits a book.
    setAuthor(book.author);
    setIsbn(book.isbn ?? "");
    setPublisher(book.publisher ?? "");
    setPublicationYear(
      book.publicationYear ? String(book.publicationYear) : "",
    );
    setShelfLocation(book.shelfLocation);
    setCoverImageUrl(book.coverImageUrl ?? "");
    setDescription(book.description ?? "");
    setSelectedCategoryIds(book.categories.map((cat) => cat.id));
    setUploadStatus(null);
    setErrorMessage(null);
    setIsFormOpen(true);
  }

  function toggleCategory(categoryId: string) {
    setSelectedCategoryIds((prev) =>
      prev.includes(categoryId)
        ? prev.filter((id) => id !== categoryId)
        : [...prev, categoryId],
    );
  }

  async function handleCoverUpload(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    setUploadStatus("Checking upload configuration...");
    try {
      const signRes = await fetch("/api/admin/cloudinary-sign", {
        method: "POST",
      });
      const signData = (await signRes.json()) as {
        configured?: boolean;
        cloudName?: string;
        apiKey?: string;
        timestamp?: number;
        folder?: string;
        signature?: string;
        error?: string;
      };

      if (!signRes.ok || !signData.configured) {
        setUploadStatus(
          "Cloudinary upload is not configured. Paste an image URL instead.",
        );
        return;
      }

      setUploadStatus("Uploading cover image...");
      const formData = new FormData();
      formData.append("file", file);
      formData.append("api_key", signData.apiKey ?? "");
      formData.append("timestamp", String(signData.timestamp ?? ""));
      formData.append("folder", signData.folder ?? "library-covers");
      formData.append("signature", signData.signature ?? "");

      const uploadRes = await fetch(
        `https://api.cloudinary.com/v1_1/${signData.cloudName}/image/upload`,
        {
          method: "POST",
          body: formData,
        },
      );
      const uploadJson = (await uploadRes.json()) as {
        secure_url?: string;
        error?: { message?: string };
      };
      if (!uploadRes.ok || !uploadJson.secure_url) {
        setUploadStatus(
          uploadJson.error?.message ??
            "Cover upload failed. Paste URL instead.",
        );
        return;
      }

      setCoverImageUrl(uploadJson.secure_url);
      setUploadStatus("Cover uploaded.");
    } catch {
      setUploadStatus("Cover upload failed. Paste an image URL instead.");
    }
  }

  function handleBookSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);

    const parsedYear = publicationYear.trim()
      ? Number.parseInt(publicationYear.trim(), 10)
      : null;

    if (publicationYear.trim() && Number.isNaN(parsedYear)) {
      setErrorMessage("Publication year must be a valid number");
      return;
    }

    const payload = {
      title,
      author,
      language, //Now the language will travel along with the other submitted book fields
      isbn,
      publisher,
      publicationYear: parsedYear,
      shelfLocation,
      coverImageUrl,
      description,
      categoryIds: selectedCategoryIds,
    };

    startTransition(async () => {
      const result = editingBookId
        ? await updateBookAction({ id: editingBookId, ...payload })
        : await createBookAction(payload);

      if (!result.ok) {
        setErrorMessage(result.error);
        return;
      }

      resetBookForm();
    });
  }

  function handleConfirmArchive() {
    if (!archiveTargetBook) {
      return;
    }
    setErrorMessage(null);

    startTransition(async () => {
      const result = await archiveBookAction({ id: archiveTargetBook.id });
      if (!result.ok) {
        setErrorMessage(result.error);
        setArchiveConfirmBookId(null);
        return;
      }
      setArchiveConfirmBookId(null);
    });
  }

  function handleAddCopy(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!activeCopiesBook) {
      return;
    }
    setErrorMessage(null);

    startTransition(async () => {
      const result = await addBookCopyAction({
        bookId: activeCopiesBook.id,
        barcode: newCopyBarcode,
        conditionNotes: newCopyNotes,
      });
      if (!result.ok) {
        setErrorMessage(result.error);
        return;
      }
      setNewCopyBarcode("");
      setNewCopyNotes("");
    });
  }

  function handleTransitionCopy(copy: InventoryCopyRow) {
    const draft = copyStatusDrafts[copy.id] ?? {
      status: MANAGEABLE_COPY_STATUSES.includes(copy.status as ManageableStatus)
        ? (copy.status as ManageableStatus)
        : "AVAILABLE",
      notes: copy.conditionNotes ?? "",
    };
    setErrorMessage(null);

    startTransition(async () => {
      const result = await transitionCopyStatusAction({
        copyId: copy.id,
        status: draft.status,
        conditionNotes: draft.notes,
      });
      if (!result.ok) {
        setErrorMessage(result.error);
      }
    });
  }

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <section className="flex flex-col gap-4 rounded-xl border border-[var(--border-subtle)] bg-white p-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-heading text-2xl font-semibold text-[var(--text-primary)]">
            Books &amp; Physical Copies
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Manage catalogue titles, shelf locations, and physical copy
            availability.
          </p>
        </div>

        <button
          type="button"
          onClick={handleOpenCreate}
          className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg bg-[var(--accent-terracotta)] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[var(--accent-terracotta-hover)]"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Add Book</span>
        </button>
      </section>

      {errorMessage && (
        <div
          role="alert"
          className="rounded-xl border border-[var(--status-danger-text)] bg-[var(--status-danger-bg)] px-4 py-3 text-sm font-medium text-[var(--status-danger-text)]"
        >
          {errorMessage}
        </div>
      )}

      {/* Archive Confirmation Dialog */}
      {archiveTargetBook && (
        <section
          role="dialog"
          aria-label="Confirm Archive Book"
          className="rounded-xl border border-[var(--status-danger-text)] bg-[var(--status-danger-bg)] p-6"
        >
          <h2 className="font-heading text-lg font-semibold text-[var(--status-danger-text)]">
            Archive &ldquo;{archiveTargetBook.title}&rdquo;?
          </h2>
          <p className="mt-1 text-sm text-[var(--text-primary)]">
            Archived books are hidden from the public catalogue. Archiving is
            blocked if any copy is currently held or on loan.
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <button
              type="button"
              disabled={isPending}
              onClick={handleConfirmArchive}
              className="cursor-pointer rounded-lg bg-[var(--status-danger-text)] px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
            >
              {isPending ? "Archiving..." : "Confirm Archive"}
            </button>
            <button
              type="button"
              onClick={() => setArchiveConfirmBookId(null)}
              className="cursor-pointer rounded-lg border border-[var(--border-subtle)] bg-white px-4 py-2 text-sm font-medium text-[var(--text-primary)]"
            >
              Cancel
            </button>
          </div>
        </section>
      )}

      {/* Create / Edit Book Form */}
      {isFormOpen && (
        <section className="rounded-xl border border-[var(--border-subtle)] bg-white p-6">
          <div className="flex items-center justify-between">
            <h2 className="font-heading text-lg font-semibold text-[var(--text-primary)]">
              {editingBookId ? "Edit Book" : "Add New Book"}
            </h2>
            <button
              type="button"
              onClick={resetBookForm}
              className="cursor-pointer rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-blush)] hover:text-[var(--text-primary)]"
              aria-label="Close book form"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <form
            onSubmit={handleBookSubmit}
            className="mt-4 grid gap-4 sm:grid-cols-2"
          >
            <div>
              <label
                htmlFor="book-title"
                className="block text-sm font-medium text-[var(--text-primary)]"
              >
                Title
              </label>
              <input
                id="book-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., The Left Hand of Darkness"
                className="mt-1.5 w-full rounded-lg border border-[var(--border-subtle)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--border-navy)] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="book-author"
                className="block text-sm font-medium text-[var(--text-primary)]"
              >
                Author
              </label>
              <input
                id="book-author"
                type="text"
                required
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                placeholder="e.g., Ursula K. Le Guin"
                className="mt-1.5 w-full rounded-lg border border-[var(--border-subtle)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--border-navy)] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="book-isbn"
                className="block text-sm font-medium text-[var(--text-primary)]"
              >
                ISBN (optional)
              </label>
              <input
                id="book-isbn"
                type="text"
                value={isbn}
                onChange={(e) => setIsbn(e.target.value)}
                placeholder="978-0-441-47812-5"
                className="mt-1.5 w-full rounded-lg border border-[var(--border-subtle)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--border-navy)] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="book-language"
                className="block text-sm font-medium text-[var(--text-primary)]"
              >
                Language (optional)
              </label>

              <input
                id="book-language"
                type="text"
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                placeholder="e.g., English"
                className="mt-1.5 w-full rounded-lg border border-[var(--border-subtle)] px-3 py-2 text-sm text-[var(--text-primary)]"
              />
            </div>

            <div>
              <label
                htmlFor="book-shelf"
                className="block text-sm font-medium text-[var(--text-primary)]"
              >
                Shelf Location
              </label>
              <input
                id="book-shelf"
                type="text"
                required
                value={shelfLocation}
                onChange={(e) => setShelfLocation(e.target.value)}
                placeholder="e.g., SF-04"
                className="mt-1.5 w-full rounded-lg border border-[var(--border-subtle)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--border-navy)] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="book-publisher"
                className="block text-sm font-medium text-[var(--text-primary)]"
              >
                Publisher (optional)
              </label>
              <input
                id="book-publisher"
                type="text"
                value={publisher}
                onChange={(e) => setPublisher(e.target.value)}
                placeholder="e.g., Ace Books"
                className="mt-1.5 w-full rounded-lg border border-[var(--border-subtle)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--border-navy)] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="book-year"
                className="block text-sm font-medium text-[var(--text-primary)]"
              >
                Publication Year (optional)
              </label>
              <input
                id="book-year"
                type="number"
                min={1000}
                max={2100}
                value={publicationYear}
                onChange={(e) => setPublicationYear(e.target.value)}
                placeholder="1969"
                className="mt-1.5 w-full rounded-lg border border-[var(--border-subtle)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--border-navy)] focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="book-cover-url"
                className="block text-sm font-medium text-[var(--text-primary)]"
              >
                Cover Image URL (optional)
              </label>
              <div className="mt-1.5 flex flex-wrap gap-2">
                <input
                  id="book-cover-url"
                  type="url"
                  value={coverImageUrl}
                  onChange={(e) => setCoverImageUrl(e.target.value)}
                  placeholder="https://..."
                  className="min-w-0 flex-1 rounded-lg border border-[var(--border-subtle)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--border-navy)] focus:outline-none"
                />
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[var(--border-subtle)] px-3 py-2 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-blush)]">
                  <Upload className="h-4 w-4" aria-hidden="true" />
                  <span>Upload</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleCoverUpload}
                    className="sr-only"
                  />
                </label>
              </div>
              {uploadStatus && (
                <p className="mt-1 text-xs text-[var(--text-secondary)]">
                  {uploadStatus}
                </p>
              )}
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="book-description"
                className="block text-sm font-medium text-[var(--text-primary)]"
              >
                Description (optional)
              </label>
              <textarea
                id="book-description"
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Brief synopsis for readers..."
                className="mt-1.5 w-full rounded-lg border border-[var(--border-subtle)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--border-navy)] focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <span className="block text-sm font-medium text-[var(--text-primary)]">
                Categories
              </span>
              {categories.length === 0 ? (
                <p className="mt-1 text-xs text-[var(--text-muted)]">
                  No active categories available yet.
                </p>
              ) : (
                <div className="mt-2 flex flex-wrap gap-2">
                  {categories.map((category) => {
                    const checked = selectedCategoryIds.includes(category.id);
                    return (
                      <label
                        key={category.id}
                        className={`inline-flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-1.5 text-sm transition-colors ${
                          checked
                            ? "border-[var(--text-primary)] bg-[var(--bg-blush)] font-medium text-[var(--text-primary)]"
                            : "border-[var(--border-subtle)] bg-white text-[var(--text-secondary)]"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleCategory(category.id)}
                          className="accent-[var(--accent-terracotta)]"
                        />
                        <span>{category.name}</span>
                      </label>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="sm:col-span-2 flex flex-wrap items-center gap-3">
              <button
                type="submit"
                disabled={isPending}
                className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[var(--accent-terracotta)] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[var(--accent-terracotta-hover)] disabled:opacity-60"
              >
                <span>
                  {isPending
                    ? "Saving..."
                    : editingBookId
                      ? "Save Changes"
                      : "Create Book"}
                </span>
              </button>
              <button
                type="button"
                onClick={resetBookForm}
                className="cursor-pointer rounded-lg border border-[var(--border-subtle)] px-4 py-2 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-blush)]"
              >
                Cancel
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Search & Filter Bar */}
      <section className="flex flex-col gap-3 rounded-xl border border-[var(--border-subtle)] bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter by title, author, ISBN, or shelf..."
            aria-label="Filter books"
            className="w-full rounded-lg border border-[var(--border-subtle)] py-2 pr-3 pl-9 text-sm text-[var(--text-primary)] focus:border-[var(--border-navy)] focus:outline-none"
          />
        </div>

        <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-[var(--text-secondary)]">
          <input
            type="checkbox"
            checked={showArchived}
            onChange={(e) => setShowArchived(e.target.checked)}
            className="accent-[var(--accent-terracotta)]"
          />
          <span>Show archived books</span>
        </label>
      </section>

      {/* Books Table */}
      <section className="overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-white">
        {filteredBooks.length === 0 ? (
          <div className="p-10 text-center">
            <BookOpen
              className="mx-auto h-8 w-8 text-[var(--text-muted)]"
              aria-hidden="true"
            />
            <p className="mt-3 text-sm font-medium text-[var(--text-primary)]">
              No books match your filters
            </p>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              {searchQuery
                ? "Try clearing your search query or add a new book."
                : "Add your first book to begin building the library catalogue."}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-blush)] text-xs font-semibold uppercase tracking-wide text-[var(--text-secondary)]">
                  <th className="px-4 py-3">Book</th>
                  <th className="px-4 py-3">Categories</th>
                  <th className="px-4 py-3">Shelf</th>
                  <th className="px-4 py-3">Copies</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {filteredBooks.map((book) => {
                  const availableCount = book.copies.filter(
                    (c) => c.status === "AVAILABLE",
                  ).length;
                  const totalCount = book.copies.length;

                  return (
                    <tr key={book.id} className="hover:bg-[var(--bg-blush)]/40">
                      <td className="px-4 py-3.5">
                        <div className="font-semibold text-[var(--text-primary)]">
                          {book.title}
                        </div>
                        <div className="text-xs text-[var(--text-secondary)]">
                          {book.author}
                          {book.isbn ? ` • ISBN ${book.isbn}` : ""}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-[var(--text-secondary)]">
                        {book.categories.length > 0
                          ? book.categories.map((c) => c.name).join(", ")
                          : "—"}
                      </td>
                      <td className="px-4 py-3.5 text-xs font-medium text-[var(--text-primary)]">
                        {book.shelfLocation}
                      </td>
                      <td className="px-4 py-3.5 tabular-nums text-xs text-[var(--text-primary)]">
                        <span className="font-semibold">{availableCount}</span>{" "}
                        / {totalCount} available
                      </td>
                      <td className="px-4 py-3.5">
                        {book.archivedAt ? (
                          <span className="inline-flex rounded-full bg-[var(--status-neutral-bg)] px-2.5 py-0.5 text-xs font-medium text-[var(--status-neutral-text)]">
                            Archived
                          </span>
                        ) : (
                          <span className="inline-flex rounded-full bg-[var(--status-success-bg)] px-2.5 py-0.5 text-xs font-medium text-[var(--status-success-text)]">
                            Active
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <div className="inline-flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setCopiesBookId(book.id)}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[var(--border-subtle)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-blush)]"
                          >
                            <CopyPlus
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                            <span>Copies</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleOpenEdit(book)}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[var(--border-subtle)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-blush)]"
                          >
                            <Pencil
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                            <span>Edit</span>
                          </button>
                          {!book.archivedAt && (
                            <button
                              type="button"
                              onClick={() => setArchiveConfirmBookId(book.id)}
                              className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[var(--border-subtle)] px-2.5 py-1.5 text-xs font-medium text-[var(--status-danger-text)] hover:bg-[var(--status-danger-bg)]"
                            >
                              <Archive
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                              <span>Archive</span>
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Physical Copies Panel */}
      {activeCopiesBook && (
        <section className="rounded-xl border border-[var(--border-subtle)] bg-white p-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="font-heading text-lg font-semibold text-[var(--text-primary)]">
                Physical Copies — {activeCopiesBook.title}
              </h2>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">
                Shelf {activeCopiesBook.shelfLocation} • Copies that are Held or
                On Loan are managed through borrowing workflows.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setCopiesBookId(null)}
              className="cursor-pointer rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-blush)] hover:text-[var(--text-primary)]"
              aria-label="Close copies panel"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          {!activeCopiesBook.archivedAt && (
            <form
              onSubmit={handleAddCopy}
              className="mt-4 grid gap-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-blush)]/40 p-4 sm:grid-cols-3"
            >
              <div>
                <label
                  htmlFor="new-copy-barcode"
                  className="block text-xs font-medium text-[var(--text-primary)]"
                >
                  Barcode (optional)
                </label>
                <input
                  id="new-copy-barcode"
                  type="text"
                  value={newCopyBarcode}
                  onChange={(e) => setNewCopyBarcode(e.target.value)}
                  placeholder="Scan or enter barcode"
                  className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-white px-3 py-1.5 text-sm text-[var(--text-primary)] focus:border-[var(--border-navy)] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="new-copy-notes"
                  className="block text-xs font-medium text-[var(--text-primary)]"
                >
                  Condition Notes (optional)
                </label>
                <input
                  id="new-copy-notes"
                  type="text"
                  value={newCopyNotes}
                  onChange={(e) => setNewCopyNotes(e.target.value)}
                  placeholder="e.g., Hardcover, clean"
                  className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-white px-3 py-1.5 text-sm text-[var(--text-primary)] focus:border-[var(--border-navy)] focus:outline-none"
                />
              </div>

              <div className="flex items-end">
                <button
                  type="submit"
                  disabled={isPending}
                  className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-[var(--accent-terracotta)] px-4 py-1.5 text-sm font-semibold text-white hover:bg-[var(--accent-terracotta-hover)] disabled:opacity-60"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  <span>Add Copy</span>
                </button>
              </div>
            </form>
          )}

          <div className="mt-4 overflow-x-auto">
            {activeCopiesBook.copies.length === 0 ? (
              <p className="py-6 text-center text-sm text-[var(--text-muted)]">
                No physical copies recorded yet. Add a copy above.
              </p>
            ) : (
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[var(--border-subtle)] text-xs font-semibold uppercase tracking-wide text-[var(--text-secondary)]">
                    <th className="px-3 py-2">Copy Code</th>
                    <th className="px-3 py-2">Barcode</th>
                    <th className="px-3 py-2">Status</th>
                    <th className="px-3 py-2">Condition Notes</th>
                    <th className="px-3 py-2 text-right">Update Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {activeCopiesBook.copies.map((copy) => {
                    const badge = COPY_STATUS_BADGE[copy.status];
                    const isLocked =
                      copy.status === "HELD" || copy.status === "ON_LOAN";
                    const draft = copyStatusDrafts[copy.id] ?? {
                      status: MANAGEABLE_COPY_STATUSES.includes(
                        copy.status as ManageableStatus,
                      )
                        ? (copy.status as ManageableStatus)
                        : "AVAILABLE",
                      notes: copy.conditionNotes ?? "",
                    };

                    return (
                      <tr key={copy.id}>
                        <td className="px-3 py-2.5 font-mono text-xs font-semibold tabular-nums text-[var(--text-primary)]">
                          {copy.copyCode}
                        </td>
                        <td className="px-3 py-2.5 text-xs text-[var(--text-secondary)]">
                          {copy.barcode ?? "—"}
                        </td>
                        <td className="px-3 py-2.5">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${badge.className}`}
                          >
                            {badge.label}
                          </span>
                        </td>
                        <td className="px-3 py-2.5">
                          <input
                            type="text"
                            disabled={isLocked}
                            value={draft.notes}
                            onChange={(e) =>
                              setCopyStatusDrafts((prev) => ({
                                ...prev,
                                [copy.id]: {
                                  ...draft,
                                  notes: e.target.value,
                                },
                              }))
                            }
                            placeholder="Notes..."
                            aria-label={`Condition notes for ${copy.copyCode}`}
                            className="w-full rounded-lg border border-[var(--border-subtle)] px-2.5 py-1 text-xs text-[var(--text-primary)] disabled:bg-[var(--status-neutral-bg)]"
                          />
                        </td>
                        <td className="px-3 py-2.5 text-right">
                          {isLocked ? (
                            <span className="text-xs text-[var(--text-muted)]">
                              Managed by loan/hold
                            </span>
                          ) : (
                            <div className="inline-flex items-center gap-2">
                              <select
                                aria-label={`Status for ${copy.copyCode}`}
                                value={draft.status}
                                onChange={(e) =>
                                  setCopyStatusDrafts((prev) => ({
                                    ...prev,
                                    [copy.id]: {
                                      ...draft,
                                      status: e.target
                                        .value as ManageableStatus,
                                    },
                                  }))
                                }
                                className="rounded-lg border border-[var(--border-subtle)] bg-white px-2 py-1 text-xs text-[var(--text-primary)]"
                              >
                                {MANAGEABLE_COPY_STATUSES.map((status) => (
                                  <option key={status} value={status}>
                                    {COPY_STATUS_BADGE[status].label}
                                  </option>
                                ))}
                              </select>
                              <button
                                type="button"
                                disabled={isPending}
                                onClick={() => handleTransitionCopy(copy)}
                                className="cursor-pointer rounded-lg bg-[var(--text-primary)] px-2.5 py-1 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-60"
                              >
                                Save
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
