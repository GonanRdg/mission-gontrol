// "Ship it" request from the project.ship hotkey or menu item. The project
// route dispatches it; GitRemoteActions (which owns the commit & push flow)
// listens, mirroring the `mc:*` CustomEvent pattern used elsewhere.
export const SHIP_EVENT = "mc:ship";

export function dispatchShip(): void {
  window.dispatchEvent(new CustomEvent(SHIP_EVENT));
}
