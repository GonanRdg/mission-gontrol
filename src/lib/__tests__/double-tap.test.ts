import { describe, expect, it } from "vitest";
import { createDoubleTapDetector } from "../double-tap";

const none = { repeat: false, altKey: false, ctrlKey: false, metaKey: false, shiftKey: false, isComposing: false };
const shiftDown = { ...none, key: "Shift", shiftKey: true };
const shiftUp = { ...none, key: "Shift" };
// macOS reports ctrlKey on the Control keydown and clears it on its keyup.
const ctrlDown = { ...none, key: "Control", ctrlKey: true };
const ctrlUp = { ...none, key: "Control" };

describe("double Shift", () => {
  it("fires for two short standalone taps", () => {
    const detector = createDoubleTapDetector("Shift");
    detector.keydown(shiftDown, 0);
    expect(detector.keyup(shiftUp, 50)).toBe(false);
    detector.keydown(shiftDown, 180);
    expect(detector.keyup(shiftUp, 220)).toBe(true);
  });

  it("does not fire while typing, holding Shift, or pressing another modifier", () => {
    const detector = createDoubleTapDetector("Shift");
    detector.keydown(shiftDown, 0);
    detector.keydown({ ...shiftDown, key: "A" }, 30);
    detector.keyup(shiftUp, 50);
    detector.keydown(shiftDown, 130);
    expect(detector.keyup(shiftUp, 170)).toBe(false);
    detector.keydown(shiftDown, 300);
    expect(detector.keyup(shiftUp, 600)).toBe(false);
    detector.keydown(shiftDown, 650);
    expect(detector.keyup({ ...shiftUp, metaKey: true }, 680)).toBe(false);
  });

  it("ignores Control taps", () => {
    const detector = createDoubleTapDetector("Shift");
    detector.keydown(ctrlDown, 0);
    detector.keyup(ctrlUp, 40);
    detector.keydown(ctrlDown, 100);
    expect(detector.keyup(ctrlUp, 140)).toBe(false);
  });
});

describe("double Control", () => {
  const tap = (detector: ReturnType<typeof createDoubleTapDetector>, at: number, upAfter = 40) => {
    detector.keydown(ctrlDown, at);
    return detector.keyup(ctrlUp, at + upAfter);
  };

  it("fires for two short standalone taps", () => {
    const detector = createDoubleTapDetector("Control");
    expect(tap(detector, 0)).toBe(false);
    expect(tap(detector, 150)).toBe(true);
  });

  it("re-arms after firing instead of firing on every further tap", () => {
    const detector = createDoubleTapDetector("Control");
    tap(detector, 0);
    expect(tap(detector, 150)).toBe(true);
    expect(tap(detector, 300)).toBe(false);
    expect(tap(detector, 450)).toBe(true);
  });

  it("does not fire for Ctrl+C typed twice quickly", () => {
    const detector = createDoubleTapDetector("Control");
    for (const at of [0, 120]) {
      detector.keydown(ctrlDown, at);
      detector.keydown({ ...none, key: "c", ctrlKey: true }, at + 20);
      expect(detector.keyup({ ...none, key: "c", ctrlKey: true }, at + 40)).toBe(false);
      expect(detector.keyup(ctrlUp, at + 60)).toBe(false);
    }
  });

  it("does not fire when a chord sits between two taps", () => {
    const detector = createDoubleTapDetector("Control");
    tap(detector, 0);
    detector.keydown(ctrlDown, 100);
    detector.keydown({ ...none, key: "d", ctrlKey: true }, 110);
    expect(detector.keyup(ctrlUp, 130)).toBe(false);
    expect(tap(detector, 200)).toBe(false);
  });

  it("does not fire for a held press, a slow second tap, or auto-repeat", () => {
    const held = createDoubleTapDetector("Control");
    tap(held, 0);
    expect(tap(held, 100, 300)).toBe(false);

    const slow = createDoubleTapDetector("Control");
    tap(slow, 0);
    expect(tap(slow, 450)).toBe(false);

    const repeat = createDoubleTapDetector("Control");
    tap(repeat, 0);
    repeat.keydown(ctrlDown, 100);
    repeat.keydown({ ...ctrlDown, repeat: true }, 130);
    expect(repeat.keyup(ctrlUp, 150)).toBe(false);
  });

  it("does not fire with Shift, Option, or Command held", () => {
    for (const modifier of ["shiftKey", "altKey", "metaKey"] as const) {
      const detector = createDoubleTapDetector("Control");
      tap(detector, 0);
      detector.keydown({ ...ctrlDown, [modifier]: true }, 100);
      expect(detector.keyup({ ...ctrlUp, [modifier]: true }, 140)).toBe(false);
    }
  });

  it("forgets a pending tap on reset (blur, pointer press)", () => {
    const detector = createDoubleTapDetector("Control");
    tap(detector, 0);
    detector.reset();
    expect(tap(detector, 100)).toBe(false);
  });
});

describe("double Option / Command", () => {
  // Like Control, macOS sets the key's own flag on keydown and clears it on keyup.
  const keys = [
    { key: "Alt", flag: "altKey" },
    { key: "Meta", flag: "metaKey" },
  ] as const;

  for (const { key, flag } of keys) {
    const down = { ...none, key, [flag]: true };
    const up = { ...none, key };
    const tap = (detector: ReturnType<typeof createDoubleTapDetector>, at: number) => {
      detector.keydown(down, at);
      return detector.keyup(up, at + 40);
    };

    it(`fires for two clean ${key} taps`, () => {
      const detector = createDoubleTapDetector(key);
      expect(tap(detector, 0)).toBe(false);
      expect(tap(detector, 150)).toBe(true);
    });

    it(`does not fire for ${key} with another modifier held or a chord in between`, () => {
      const withCtrl = createDoubleTapDetector(key);
      tap(withCtrl, 0);
      withCtrl.keydown({ ...down, ctrlKey: true }, 100);
      expect(withCtrl.keyup({ ...up, ctrlKey: true }, 140)).toBe(false);

      const chord = createDoubleTapDetector(key);
      tap(chord, 0);
      chord.keydown(down, 100);
      chord.keydown({ ...down, key: "k" }, 110);
      expect(chord.keyup(up, 130)).toBe(false);
    });
  }

  it("ignores taps of a different modifier", () => {
    const detector = createDoubleTapDetector("Alt");
    detector.keydown(ctrlDown, 0);
    detector.keyup(ctrlUp, 40);
    detector.keydown(ctrlDown, 100);
    expect(detector.keyup(ctrlUp, 140)).toBe(false);
  });
});
