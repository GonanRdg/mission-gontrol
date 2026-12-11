import { describe, expect, it } from "vitest";
import {
  NOTIFICATION_WEB_PERMISSION,
  shouldAllowWebPermission,
} from "../notification-permissions";

describe("shouldAllowWebPermission", () => {
  it("allows notification permission requests", () => {
    expect(shouldAllowWebPermission(NOTIFICATION_WEB_PERMISSION)).toBe(true);
  });

  it("denies media capture (microphone, camera, screen)", () => {
    expect(shouldAllowWebPermission("media")).toBe(false);
    expect(shouldAllowWebPermission("display-capture")).toBe(false);
  });

  it("denies other web permission requests", () => {
    expect(shouldAllowWebPermission("geolocation")).toBe(false);
    expect(shouldAllowWebPermission("clipboard-read")).toBe(false);
  });
});
