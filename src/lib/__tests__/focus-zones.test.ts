import { describe, expect, it } from "vitest";
import { isRovingKey, nextRovingIndex, rovingTabStopId } from "../focus-zones";

describe("nextRovingIndex", () => {
  it("moves one step and stops at the ends", () => {
    expect(nextRovingIndex(1, 4, "ArrowDown")).toBe(2);
    expect(nextRovingIndex(1, 4, "ArrowUp")).toBe(0);
    expect(nextRovingIndex(3, 4, "ArrowDown")).toBeNull();
    expect(nextRovingIndex(0, 4, "ArrowUp")).toBeNull();
  });

  it("jumps to the first and last item", () => {
    expect(nextRovingIndex(2, 4, "Home")).toBe(0);
    expect(nextRovingIndex(1, 4, "End")).toBe(3);
    expect(nextRovingIndex(0, 4, "Home")).toBeNull();
    expect(nextRovingIndex(3, 4, "End")).toBeNull();
  });

  it("enters from the nearest end when the focused item is not in the list", () => {
    expect(nextRovingIndex(-1, 3, "ArrowDown")).toBe(0);
    expect(nextRovingIndex(-1, 3, "ArrowUp")).toBe(2);
    expect(nextRovingIndex(5, 3, "ArrowDown")).toBe(0);
  });

  it("never moves in an empty list", () => {
    expect(nextRovingIndex(0, 0, "ArrowDown")).toBeNull();
    expect(nextRovingIndex(-1, 0, "End")).toBeNull();
  });
});

describe("rovingTabStopId", () => {
  const ids = ["a", "b", "c"];

  it("keeps the item focus last rested on", () => {
    expect(rovingTabStopId(ids, "c", "b")).toBe("c");
  });

  it("falls back to the selected item, then the first", () => {
    expect(rovingTabStopId(ids, null, "b")).toBe("b");
    expect(rovingTabStopId(ids, "gone", "b")).toBe("b");
    expect(rovingTabStopId(ids, "gone", "also-gone")).toBe("a");
    expect(rovingTabStopId(ids, null, null)).toBe("a");
  });

  it("has no tab stop in an empty list", () => {
    expect(rovingTabStopId([], "a", "a")).toBeNull();
  });
});

describe("isRovingKey", () => {
  it("accepts only vertical navigation keys", () => {
    expect(["ArrowUp", "ArrowDown", "Home", "End"].every(isRovingKey)).toBe(true);
    expect(["ArrowLeft", "ArrowRight", "Enter", " ", "Tab"].some(isRovingKey)).toBe(false);
  });
});
