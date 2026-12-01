import { describe, expect, it } from "vitest";
import { popupCoversPrBrowser, type PopupQueryRoot } from "../pr-browser-popups";
import { DRAG_SUSPEND_ATTR } from "../use-dismissable-menu";

type Rect = { left: number; top: number; right: number; bottom: number };
const view: Rect = { left: 300, top: 200, right: 1100, bottom: 600 };

/** A document with the given body attributes and elements matched per role selector. */
function root({ attrs = [], appPopup = false, floating = [] }: {
  attrs?: string[];
  appPopup?: boolean;
  floating?: Rect[];
}): PopupQueryRoot {
  return {
    body: { hasAttribute: (name) => attrs.includes(name) },
    querySelector: (selector) => (appPopup && selector.includes("data-modal-open") ? {} : null),
    querySelectorAll: (selector) =>
      selector.includes('[role="tooltip"]') ? floating.map((rect) => ({ getBoundingClientRect: () => rect })) : [],
  };
}

describe("popupCoversPrBrowser", () => {
  it("hides the browser while any dismissable menu or popover is open", () => {
    expect(popupCoversPrBrowser(root({ attrs: [DRAG_SUSPEND_ATTR] }), view)).toBe(true);
    expect(popupCoversPrBrowser(root({ attrs: ["data-other"] }), view)).toBe(false);
  });

  it("hides the browser while a modal or menu is open anywhere", () => {
    expect(popupCoversPrBrowser(root({ appPopup: true }), view)).toBe(true);
  });

  it("hides the browser for a floating surface only where it overlaps the browser", () => {
    const over = { left: 1000, top: 150, right: 1300, bottom: 260 };
    const beside = { left: 1100, top: 150, right: 1300, bottom: 260 };
    const above = { left: 300, top: 150, right: 1100, bottom: 200 };
    expect(popupCoversPrBrowser(root({ floating: [over] }), view)).toBe(true);
    expect(popupCoversPrBrowser(root({ floating: [beside, above] }), view)).toBe(false);
    expect(popupCoversPrBrowser(root({ floating: [beside, over] }), view)).toBe(true);
  });

  it("leaves the browser up with no popup open", () => {
    expect(popupCoversPrBrowser(root({}), view)).toBe(false);
  });
});
