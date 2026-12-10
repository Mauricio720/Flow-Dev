import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { RecordingDesktopTestLauncher } from "./recordingDesktopTestLauncher";

let root: string | undefined;
afterEach(async () => { if (root) await rm(root, { recursive: true, force: true }); root = undefined; });

describe("RecordingDesktopTestLauncher", () => {
  it("records the folder, stored steps, and URL for each call", async () => {
    root = await mkdtemp(join(tmpdir(), "manual-test-recording-"));
    const path = join(root, "nested", "calls.jsonl");
    const launcher = new RecordingDesktopTestLauncher(path);
    await expect(launcher.open({ folder: "/work/issue-41", steps: ["pnpm install", "pnpm dev"], url: "http://localhost:3000" })).resolves.toEqual({ notices: [] });
    await launcher.open({ folder: "/work/issue-42", steps: [], url: null });
    expect((await readFile(path, "utf8")).trim().split("\n").map((line) => JSON.parse(line))).toEqual([
      { folder: "/work/issue-41", steps: ["pnpm install", "pnpm dev"], url: "http://localhost:3000" },
      { folder: "/work/issue-42", steps: [], url: null },
    ]);
  });
});
