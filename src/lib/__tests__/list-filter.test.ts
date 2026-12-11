import { describe, expect, it } from "vitest";
import { isTypeToFilterKey, matchesListFilter } from "../list-filter";

describe("matchesListFilter", () => {
  it("keeps everything for an empty or blank query", () => {
    expect(matchesListFilter("", "lodgify-smart-locks")).toBe(true);
    expect(matchesListFilter("   ", "lodgify-smart-locks")).toBe(true);
  });

  it("matches initials and scattered letters", () => {
    expect(matchesListFilter("otc", "lodgify-order-to-cash")).toBe(true);
    expect(matchesListFilter("smlk", "lodgify-smart-locks")).toBe(true);
  });

  it("ignores case", () => {
    expect(matchesListFilter("GUEST", "Guest secure links")).toBe(true);
  });

  it("needs every word to match on its own", () => {
    expect(matchesListFilter("order cash", "lodgify-order-to-cash")).toBe(true);
    expect(matchesListFilter("order locks", "lodgify-order-to-cash")).toBe(false);
  });

  it("drops what does not match", () => {
    expect(matchesListFilter("xyz", "lodgify-order-to-cash")).toBe(false);
  });

  it("matches text around a slash", () => {
    expect(matchesListFilter("fix", "Fix A/B test flake")).toBe(true);
    expect(matchesListFilter("a/b", "Fix A/B test flake")).toBe(true);
  });
});

describe("isTypeToFilterKey", () => {
  const key = (k: string, mods: Partial<{ metaKey: boolean; ctrlKey: boolean; altKey: boolean }> = {}) => ({
    key: k,
    metaKey: false,
    ctrlKey: false,
    altKey: false,
    ...mods,
  });

  it("starts filtering on printable characters", () => {
    expect(["a", "Z", "3", "-"].every((k) => isTypeToFilterKey(key(k)))).toBe(true);
  });

  it("leaves Space, slash, navigation keys and chords to the list", () => {
    expect(isTypeToFilterKey(key(" "))).toBe(false);
    expect(isTypeToFilterKey(key("/"))).toBe(false);
    expect(isTypeToFilterKey(key("ArrowDown"))).toBe(false);
    expect(isTypeToFilterKey(key("Enter"))).toBe(false);
    expect(isTypeToFilterKey(key("k", { metaKey: true }))).toBe(false);
    expect(isTypeToFilterKey(key("k", { ctrlKey: true }))).toBe(false);
    expect(isTypeToFilterKey(key("k", { altKey: true }))).toBe(false);
  });
});
