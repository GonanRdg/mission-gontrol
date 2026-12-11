import { afterEach, describe, it, expect, vi } from "vitest";
import { matchBinding, eventToBinding, bindingComboKey, bindingsEqual, isValidBinding, matchPinnedSlotBinding, matchAnyPinnedSlot } from "../match";
import { DEFAULT_BINDINGS } from "../defaults";
import { HOTKEY_ACTIONS } from "../types";

function ev(init: { key: string; metaKey?: boolean; ctrlKey?: boolean; shiftKey?: boolean; altKey?: boolean }): KeyboardEvent {
  return {
    metaKey: false,
    ctrlKey: false,
    shiftKey: false,
    altKey: false,
    ...init,
  } as unknown as KeyboardEvent;
}

function primaryMod(): { metaKey: boolean; ctrlKey: boolean } {
  const isMac = typeof navigator !== "undefined" && /Mac/i.test(navigator.platform);
  return { metaKey: isMac, ctrlKey: !isMac };
}

/** Primary modifier plus, when the binding asks for it, the secondary one. */
function modsFor(b: { ctrl?: boolean }): { metaKey: boolean; ctrlKey: boolean } {
  const primary = primaryMod();
  if (!b.ctrl) return primary;
  return { metaKey: true, ctrlKey: true };
}

afterEach(() => vi.unstubAllGlobals());

describe("matchBinding", () => {
  it("matches every default binding against an event built from it", () => {
    for (const action of HOTKEY_ACTIONS) {
      const b = DEFAULT_BINDINGS[action];
      const e = ev({ ...modsFor(b), shiftKey: b.shift, altKey: b.alt, key: b.key });
      expect(matchBinding(e, b)).toBe(true);
    }
  });

  it("keeps default bindings unique", () => {
    const combos = HOTKEY_ACTIONS.map((action) => bindingComboKey(DEFAULT_BINDINGS[action]));
    expect(new Set(combos).size).toBe(combos.length);
  });

  it("uses layout-independent keys for git actions", () => {
    const gitActions = HOTKEY_ACTIONS.filter(
      (action) => action.startsWith("git.") || action === "project.ship",
    );
    for (const action of gitActions) {
      expect(DEFAULT_BINDINGS[action].key).toMatch(/^[a-z]$|^Enter$/);
    }
  });

  it("rejects when modifiers differ", () => {
    const b = DEFAULT_BINDINGS["agent.new"];
    expect(matchBinding(ev({ key: b.key }), b)).toBe(false);
  });

  it("treats Shift+~ as a match for `", () => {
    expect(
      matchBinding(ev({ ...primaryMod(), shiftKey: false, key: "~" }), { mod: true, shift: false, alt: false, key: "`" }),
    ).toBe(true);
  });

  it("treats Shift+} as a match for ] with shift", () => {
    expect(
      matchBinding(ev({ ...primaryMod(), shiftKey: true, key: "}" }), { mod: true, shift: true, alt: false, key: "]" }),
    ).toBe(true);
  });

  it("matches pinned slots that share modifiers with the slot-1 binding", () => {
    const base = { mod: true, shift: false, alt: false, key: "1" };
    expect(matchPinnedSlotBinding(ev({ ...primaryMod(), key: "3" }), base, 3)).toBe(true);
    expect(matchAnyPinnedSlot(ev({ ...primaryMod(), key: "2" }), base)).toBe(2);
  });

  it("is case-insensitive for letter keys", () => {
    const b = { mod: true, shift: false, alt: false, key: "n" };
    expect(matchBinding(ev({ ...primaryMod(), key: "N" }), b)).toBe(true);
  });

  it("does not claim Ctrl shortcuts from terminal apps on macOS", () => {
    vi.stubGlobal("navigator", { platform: "MacIntel" });
    const binding = { mod: true, shift: false, alt: false, key: "t" };

    expect(matchBinding(ev({ metaKey: true, key: "t" }), binding)).toBe(true);
    expect(matchBinding(ev({ ctrlKey: true, key: "t" }), binding)).toBe(false);
    expect(eventToBinding(ev({ ctrlKey: true, key: "t" }))).toMatchObject({ mod: false, key: "t" });
  });

  it("uses Ctrl as the primary modifier outside macOS", () => {
    vi.stubGlobal("navigator", { platform: "Linux x86_64" });
    const binding = { mod: true, shift: false, alt: false, key: "t" };

    expect(matchBinding(ev({ ctrlKey: true, key: "t" }), binding)).toBe(true);
    expect(matchBinding(ev({ metaKey: true, key: "t" }), binding)).toBe(false);
  });
});

describe("eventToBinding", () => {
  it("ignores lone modifier keys", () => {
    expect(eventToBinding(ev({ key: "Meta", metaKey: true }))).toBeNull();
  });

  it("captures primary-modifier Shift+P", () => {
    const b = eventToBinding(ev({ ...primaryMod(), shiftKey: true, key: "P" }));
    expect(b).toEqual({ mod: true, shift: true, alt: false, key: "p" });
  });
});

describe("isValidBinding", () => {
  it("requires Cmd/Ctrl", () => {
    expect(isValidBinding({ mod: false, shift: false, alt: false, key: "n" }).ok).toBe(false);
  });
  it("accepts a valid mod+key", () => {
    expect(isValidBinding({ mod: true, shift: false, alt: false, key: "n" }).ok).toBe(true);
  });
});

describe("bindingComboKey + bindingsEqual", () => {
  it("treats the same combo as equal regardless of key casing", () => {
    const a = { mod: true, shift: false, alt: false, key: "N" };
    const b = { mod: true, shift: false, alt: false, key: "n" };
    expect(bindingComboKey(a)).toBe(bindingComboKey(b));
    expect(bindingsEqual(a, b)).toBe(true);
  });
});

describe("secondary modifier (ctrl)", () => {
  it("matches Ctrl+Cmd+arrow panel bindings on macOS and nothing without Ctrl", () => {
    vi.stubGlobal("navigator", { platform: "MacIntel" });
    const up = DEFAULT_BINDINGS["nav.focusProjects"];

    expect(matchBinding(ev({ metaKey: true, ctrlKey: true, key: "ArrowUp" }), up)).toBe(true);
    expect(matchBinding(ev({ metaKey: true, key: "ArrowUp" }), up)).toBe(false);
    expect(matchBinding(ev({ ctrlKey: true, key: "ArrowUp" }), up)).toBe(false);
  });

  it("keeps Cmd-only bindings from firing with Ctrl also held", () => {
    vi.stubGlobal("navigator", { platform: "MacIntel" });
    const palette = DEFAULT_BINDINGS["command.palette"];
    expect(matchBinding(ev({ metaKey: true, ctrlKey: true, key: "k" }), palette)).toBe(false);
  });

  it("records Ctrl+Cmd and tells it apart from Cmd alone", () => {
    vi.stubGlobal("navigator", { platform: "MacIntel" });
    const recorded = eventToBinding(ev({ metaKey: true, ctrlKey: true, key: "ArrowDown" }))!;
    expect(recorded).toEqual({ mod: true, shift: false, alt: false, ctrl: true, key: "ArrowDown" });
    const cmdOnly = { mod: true, shift: false, alt: false, key: "ArrowDown" };
    expect(bindingsEqual(recorded, cmdOnly)).toBe(false);
    expect(bindingComboKey(recorded)).not.toBe(bindingComboKey(cmdOnly));
  });

  it("uses the Super key as the secondary modifier outside macOS", () => {
    vi.stubGlobal("navigator", { platform: "Linux x86_64" });
    const down = DEFAULT_BINDINGS["nav.focusSessions"];
    expect(matchBinding(ev({ ctrlKey: true, metaKey: true, key: "ArrowDown" }), down)).toBe(true);
    expect(matchBinding(ev({ ctrlKey: true, key: "ArrowDown" }), down)).toBe(false);
  });
});
