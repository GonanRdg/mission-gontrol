import { describe, expect, it } from "vitest";
import { rankPaletteItems } from "../command-palette";

describe("palette ranking", () => {
  const items = [
    { id: "settings", label: "Settings" },
    { id: "git.pull", label: "Git: Pull (fast-forward)", detail: "project alpha · main" },
    { id: "project:alpha", label: "project alpha" },
  ];

  it("matches words across label and context, then ranks exact actions first", () => {
    expect(rankPaletteItems(items, "pull alpha").map((item) => item.id)).toEqual(["git.pull"]);
    expect(rankPaletteItems(items, "settings")[0]?.id).toBe("settings");
    expect(rankPaletteItems(items, "", ["project:alpha"])[0]?.id).toBe("project:alpha");
  });
});
