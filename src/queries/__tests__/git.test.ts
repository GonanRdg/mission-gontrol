import { QueryClient, QueryObserver } from "@tanstack/react-query";
import { describe, expect, it } from "vitest";
import { gitKeys, gitStatusFailed } from "../git";

describe("gitStatusFailed", () => {
  it("stays failed while a never-successful status query refetches, until a read succeeds", async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    let settle: (outcome: "fail" | "ok") => void = () => {};
    const observer = new QueryObserver(client, {
      queryKey: ["git-status"],
      queryFn: () =>
        new Promise<{ changedCount: number }>((resolve, reject) => {
          settle = (outcome) =>
            outcome === "ok"
              ? resolve({ changedCount: 2 })
              : reject(new Error("Project folder is not a Git repository."));
        }),
    });
    const unsubscribe = observer.subscribe(() => {});
    const tick = () => new Promise((r) => setTimeout(r, 0));

    await tick();
    expect(gitStatusFailed(observer.getCurrentResult())).toBe(false);
    settle("fail");
    await tick();
    expect(gitStatusFailed(observer.getCurrentResult())).toBe(true);

    void observer.refetch();
    await tick();
    const midRefetch = observer.getCurrentResult();
    expect(midRefetch.isPending).toBe(true);
    expect(gitStatusFailed(midRefetch)).toBe(true);

    settle("ok");
    await tick();
    expect(gitStatusFailed(observer.getCurrentResult())).toBe(false);
    unsubscribe();
    client.clear();
  });
});

describe("git query keys", () => {
  it("include the selected worktree id", () => {
    expect(gitKeys.status("project-1", "worktree-1")).toEqual([
      "projects",
      "project-1",
      "worktrees",
      "worktree-1",
      "git",
      "status",
    ]);
  });

  it("use main for the built-in worktree scope", () => {
    expect(gitKeys.all("project-1", null)).toEqual([
      "projects",
      "project-1",
      "worktrees",
      "main",
      "git",
    ]);
  });

  it("shares repository PR results across branch changes and scopes them to the checkout", () => {
    expect(gitKeys.pullRequests("project-1", null)).toEqual([
      "projects", "project-1", "worktrees", "main", "git", "pull-requests",
    ]);
    expect(gitKeys.pullRequests("project-1", "worktree-1")).not.toEqual(gitKeys.pullRequests("project-1", null));
  });
});
