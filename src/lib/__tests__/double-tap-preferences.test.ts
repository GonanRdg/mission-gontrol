import { describe, expect, it } from "vitest";
import { resolveDoubleTapAssignments } from "../double-tap-preferences";

const from = (entries: Record<string, string>) => (key: string) => entries[key] ?? null;

describe("resolveDoubleTapAssignments", () => {
  it("defaults to Control for arrow mode and Shift for the palette", () => {
    expect(resolveDoubleTapAssignments(from({}))).toEqual({ arrowMode: "Control", commandPalette: "Shift" });
  });

  it("migrates an explicit legacy off to Off and ignores a legacy on", () => {
    expect(resolveDoubleTapAssignments(from({
      "mc:arrowModeDoubleControl": "0",
      "mc:commandPaletteDoubleShift": "1",
    }))).toEqual({ arrowMode: "off", commandPalette: "Shift" });
    expect(resolveDoubleTapAssignments(from({ "mc:commandPaletteDoubleShift": "0" })))
      .toEqual({ arrowMode: "Control", commandPalette: "off" });
  });

  it("prefers the stored choice over the legacy flag and drops unknown values", () => {
    expect(resolveDoubleTapAssignments(from({
      "mc:arrowModeDoubleTap": "Alt",
      "mc:arrowModeDoubleControl": "0",
      "mc:commandPaletteDoubleTap": "Hyper",
    }))).toEqual({ arrowMode: "Alt", commandPalette: "Shift" });
  });

  it("never assigns one key to both actions", () => {
    expect(resolveDoubleTapAssignments(from({
      "mc:arrowModeDoubleTap": "Shift",
    }))).toEqual({ arrowMode: "off", commandPalette: "Shift" });
  });
});
