import { describe, expect, it } from "vitest";
import { clampPanelSize, dragPanelSize } from "../use-resizable-panel";

describe("dragPanelSize", () => {
  it("grows a right-anchored panel when its left handle moves left", () => {
    expect(dragPanelSize(500, 800, 650, "start")).toBe(650);
    expect(dragPanelSize(500, 800, 900, "start")).toBe(400);
  });

  it("grows a left-anchored panel when its right handle moves right", () => {
    expect(dragPanelSize(212, 300, 364, "end")).toBe(276);
    expect(dragPanelSize(212, 300, 250, "end")).toBe(162);
  });
});

describe("clampPanelSize", () => {
  it("keeps values inside the bounds", () => {
    expect(clampPanelSize(600, 380, 900)).toBe(600);
    expect(clampPanelSize(2100, 380, 900)).toBe(900);
    expect(clampPanelSize(100, 380, 900)).toBe(380);
  });

  it("keeps the floor when the row is too narrow for both minimums", () => {
    expect(clampPanelSize(600, 380, 250)).toBe(380);
  });
});
