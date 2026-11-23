import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";

// Versions are calver `YYYY.M.D` (docs/agents/release.md); package.json holds
// the *last released* version. A build installed straight onto this machine is
// named after the day it was built, marked as a local prerelease:
//
//   2026.11.23-local.22.g1a2b3c4          22 commits past the last release
//   2026.11.23-local.22.g1a2b3c4.dirty    …with uncommitted changes in the tree
//
// When today is not after the last release (a release cut today, or a clock
// behind it), the build takes the release's patch successor instead, so it
// still sorts above the release it was cut from. The `-local.` marker is what
// switches the auto-updater off (electron/update-manager.ts) so a published
// build never silently replaces one of these.

const RELEASE_COMMIT_GREP = "^chore(release): v";

function git(repoRoot, argv) {
  const res = spawnSync("git", argv, { cwd: repoRoot, encoding: "utf8" });
  if (res.status !== 0) return null;
  return res.stdout.trim();
}

/** `0.49.0` → `0.49.1`. Throws on anything that isn't a plain X.Y.Z. */
export function nextPatch(version) {
  const match = /^(\d+)\.(\d+)\.(\d+)$/.exec(version.trim());
  if (!match) throw new Error(`not a plain X.Y.Z version: ${version}`);
  const [, major, minor, patch] = match;
  return `${major}.${minor}.${Number(patch) + 1}`;
}

/** Local calendar date as calver `YYYY.M.D` (no zero padding). */
export function calverDate(date) {
  return `${date.getFullYear()}.${date.getMonth() + 1}.${date.getDate()}`;
}

function isAfter(a, b) {
  const pa = a.split(".").map(Number);
  const pb = b.split(".").map(Number);
  for (let i = 0; i < 3; i++) {
    if (pa[i] !== pb[i]) return pa[i] > pb[i];
  }
  return false;
}

/**
 * Version to stamp on a locally installed build, plus the parts it was derived
 * from (for logging).
 */
export function localBuildVersion(repoRoot, now = new Date()) {
  const pkg = JSON.parse(readFileSync(join(repoRoot, "package.json"), "utf8"));
  const lastRelease = pkg.version;
  const today = calverDate(now);
  const target = isAfter(today, lastRelease) ? today : nextPatch(lastRelease);

  const releaseCommit = git(repoRoot, ["log", "-1", "--format=%H", "--grep", RELEASE_COMMIT_GREP]);
  const aheadRaw = releaseCommit
    ? git(repoRoot, ["rev-list", "--count", `${releaseCommit}..HEAD`])
    : null;
  const ahead = Number.parseInt(aheadRaw ?? "", 10);
  const sha = git(repoRoot, ["rev-parse", "--short=7", "HEAD"]);
  const dirty = Boolean(git(repoRoot, ["status", "--porcelain"]));

  const identifiers = ["local", String(Number.isFinite(ahead) ? ahead : 0)];
  if (sha) identifiers.push(`g${sha}`);
  if (dirty) identifiers.push("dirty");

  return {
    version: `${target}-${identifiers.join(".")}`,
    lastRelease,
    target,
    ahead: Number.isFinite(ahead) ? ahead : null,
    sha,
    dirty,
  };
}
