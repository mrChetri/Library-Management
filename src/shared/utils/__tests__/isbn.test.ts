import { describe, it, expect } from "vitest";
import { normalizeIsbn } from "../isbn";

describe("normalizeIsbn", () => {
  it("strips hyphens and spaces and uppercases ISBN-10 check digit", () => {
    expect(normalizeIsbn("978-0-14-312774-1")).toBe("9780143127741");
    expect(normalizeIsbn(" 0 306 40615 x ")).toBe("030640615X");
  });

  it("returns null for empty or whitespace-only input", () => {
    expect(normalizeIsbn("")).toBeNull();
    expect(normalizeIsbn("   -  ")).toBeNull();
    expect(normalizeIsbn(null)).toBeNull();
    expect(normalizeIsbn(undefined)).toBeNull();
  });
});
