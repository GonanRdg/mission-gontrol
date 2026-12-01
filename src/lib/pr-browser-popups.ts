import { DRAG_SUSPEND_ATTR } from "./use-dismissable-menu";

type Rect = { left: number; top: number; right: number; bottom: number };

/** The slice of `document` the check reads; injectable for node tests. */
export type PopupQueryRoot = {
  body: { hasAttribute(name: string): boolean };
  querySelector(selector: string): unknown;
  querySelectorAll(selector: string): Iterable<{ getBoundingClientRect(): Rect }>;
};

/** Popups that take over the app while open: the browser steps aside wherever they render. */
const APP_POPUP_SELECTOR = '[data-modal-open], [role="dialog"][aria-modal="true"], [role="menu"]';
/** Floating surfaces that only matter where they land: a tooltip elsewhere must not blank the page. */
const FLOATING_POPUP_SELECTOR = '[role="dialog"], [role="tooltip"], [role="listbox"]';

function overlaps(a: Rect, b: Rect): boolean {
  return a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
}

/**
 * Whether a renderer popup is open where the native PR browser would cover it.
 * The browser is a WebContentsView composited above the whole renderer, so no
 * z-index lifts a popup over it; it has to be hidden while one is open. Every
 * dismissable menu and popover (notifications, dropdowns, pickers) holds the
 * drag-suspend body attribute while open, which makes it the app-wide signal.
 */
export function popupCoversPrBrowser(root: PopupQueryRoot, view: Rect): boolean {
  if (root.body.hasAttribute(DRAG_SUSPEND_ATTR)) return true;
  if (root.querySelector(APP_POPUP_SELECTOR)) return true;
  for (const element of root.querySelectorAll(FLOATING_POPUP_SELECTOR)) {
    if (overlaps(element.getBoundingClientRect(), view)) return true;
  }
  return false;
}
