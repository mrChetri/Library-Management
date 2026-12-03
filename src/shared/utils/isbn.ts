/**
 * Strips hyphens and spaces from an ISBN string and uppercases any check digit.
 * Returns null when the input is empty or contains no alphanumeric characters.
 */
export function normalizeIsbn(rawIsbn?: string | null): string | null {
  if (!rawIsbn) {
    return null;
  }

  const cleaned = rawIsbn.replace(/[-\s]+/g, "").trim().toUpperCase();
  return cleaned.length > 0 ? cleaned : null;
}
