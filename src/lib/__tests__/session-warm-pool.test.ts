import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  defaultSessionPayload,
  discardSessionWarmSlot,
  prepareSessionWarmSlot,
  sessionCreateSignature,
} from "../session-warm-pool";
import { rememberSessionPaneSize, resetSessionPaneSizeForTests } from "../session-pane-size";

function memoryStorage() {
  const data = new Map<string, string>();
  return {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
  };
}

function stubHostElectron(spawn = vi.fn().mockResolvedValue({ ptyId: "pty-warm" })) {
  vi.stubGlobal("window", {
    electronAPI: {
      sandbox: { getState: vi.fn().mockResolvedValue({ status: "disabled" }) },
      pty: { spawn, kill: vi.fn().mockResolvedValue(true) },
      getRuntimePort: vi.fn().mockResolvedValue(null),
      settings: { getToken: vi.fn().mockResolvedValue(null) },
    },
  });
  return spawn;
}

const warmInput = {
  project: { id: "p1", path: "/Users/dev/project", activeWorktreeId: null } as never,
  payload: { agent: "claude-code" as const, branch: "main", skipPermissions: false, bareSession: false },
};

beforeEach(() => {
  vi.stubGlobal("localStorage", memoryStorage());
  resetSessionPaneSizeForTests();
});

afterEach(async () => {
  await discardSessionWarmSlot();
  vi.unstubAllGlobals();
  resetSessionPaneSizeForTests();
});

describe("session-warm-pool", () => {
  it("separates warm sessions with different Chrome options", () => {
    const payload = { agent: "claude-code" as const, branch: "main", skipPermissions: true, bareSession: false };
    const signatures = [undefined, null, true, false].map((chrome) => sessionCreateSignature({ ...payload, chrome }, "/tmp/project"));
    expect(signatures[0]).toBe(signatures[1]);
    expect(new Set(signatures).size).toBe(3);
  });

  it("uses the explicitly selected agent's defaults for seeded and action launches", () => {
    expect(defaultSessionPayload({ branch: "main", savedAgent: "claude-code", savedSkipPermissions: false },
      { codex: { skipPermissions: true, chrome: null } }, "codex"))
      .toEqual({ agent: "codex", branch: "main", skipPermissions: true, chrome: null, bareSession: false });
  });

  it("builds default payload from saved agent settings", () => {
    expect(
      defaultSessionPayload({
        branch: "main",
        rememberAgentSettings: true,
        savedAgent: "codex",
        savedSkipPermissions: true,
      }),
    ).toEqual({
      agent: "codex",
      branch: "main",
      skipPermissions: true,
      chrome: null,
      bareSession: false,
    });
  });

  it("falls back to claude-code when nothing is saved", () => {
    expect(
      defaultSessionPayload({
        branch: "dev",
        rememberAgentSettings: false,
      }),
    ).toEqual({
      agent: "claude-code",
      branch: "dev",
      skipPermissions: false,
      chrome: null,
      bareSession: false,
    });
  });

  it("remembers skip permissions without remembered agent settings", () => {
    expect(
      defaultSessionPayload({
        branch: "dev",
        rememberAgentSettings: false,
        savedSkipPermissions: true,
      }),
    ).toEqual({
      agent: "claude-code",
      branch: "dev",
      skipPermissions: true,
      chrome: null,
      bareSession: false,
    });
  });

  it("uses the last selected agent without remembered agent settings", () => {
    expect(
      defaultSessionPayload({
        branch: "dev",
        rememberAgentSettings: false,
        savedAgent: "cursor-cli",
        savedSkipPermissions: true,
      }),
    ).toEqual({
      agent: "cursor-cli",
      branch: "dev",
      skipPermissions: true,
      chrome: null,
      bareSession: false,
    });
  });

  it("does not pre-spawn a host session while Docker sandbox runtime is active", async () => {
    const spawn = vi.fn();
    vi.stubGlobal("window", {
      electronAPI: {
        sandbox: { getState: vi.fn().mockResolvedValue({ status: "connected" }) },
        pty: { spawn, kill: vi.fn() },
      },
    });

    await expect(
      prepareSessionWarmSlot({
        project: { id: "p1", path: "/Users/dev/project", activeWorktreeId: null } as never,
        payload: {
          agent: "claude-code",
          branch: "main",
          skipPermissions: false,
          bareSession: false,
        },
      }),
    ).resolves.toBeNull();
    expect(spawn).not.toHaveBeenCalled();
  });

  // The agent draws its first frame at the spawn size, before any pane exists.
  it("pre-spawns at the size the last session pane gave its PTY", async () => {
    const spawn = stubHostElectron();
    rememberSessionPaneSize({ cols: 54, rows: 47 });
    const slot = await prepareSessionWarmSlot(warmInput);
    expect(slot?.ptyId).toBe("pty-warm");
    expect(spawn).toHaveBeenCalledWith(expect.objectContaining({ cols: 54, rows: 47 }));
  });

  it("does not pre-spawn before any session pane has sized a PTY", async () => {
    const spawn = stubHostElectron();
    await expect(prepareSessionWarmSlot(warmInput)).resolves.toBeNull();
    expect(spawn).not.toHaveBeenCalled();
  });

  it("a pane width change since warming makes the slot unclaimable", () => {
    rememberSessionPaneSize({ cols: 54, rows: 47 });
    const warmed = sessionCreateSignature(warmInput.payload, "/Users/dev/project");
    rememberSessionPaneSize({ cols: 54, rows: 30 });
    expect(sessionCreateSignature(warmInput.payload, "/Users/dev/project")).toBe(warmed);
    rememberSessionPaneSize({ cols: 179, rows: 30 });
    expect(sessionCreateSignature(warmInput.payload, "/Users/dev/project")).not.toBe(warmed);
  });
});
