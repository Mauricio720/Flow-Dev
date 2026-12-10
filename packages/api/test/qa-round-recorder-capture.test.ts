import { afterEach, describe, expect, it } from "vitest";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";
import { recordQaImages } from "./qa-round-recorder-support";

afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });

const BUG_A = "BUG-20261209-a";
const BUG_B = "BUG-20261209-b";
const EVIDENCE = "docs/qa/evidence/";

function report(ids: string[], images: string[] = []) {
  return [...ids, ...images.map((path) => `![report](${path})`)].join("\n");
}

function bug(id: string, images: string[]) {
  return { id, content: `# ${id}: Bug ${id}\n- **Status:** open\n- **Impact (user-side):** Friction\n\n## Evidence\n${images.map((path) => `![bug](${path})`).join("\n")}`, capturedAt: new Date("2026-12-09T11:00:00.000Z") };
}

describe("QaRoundRecorder image capture", () => {
  it("V-05a stores the two captures from a cited bug relative to its document", async () => {
    const result = await recordQaImages({ report: report([BUG_A]), bugVersions: [bug(BUG_A, ["../evidence/one.png", "../evidence/two.png"])], files: [`${EVIDENCE}one.png`, `${EVIDENCE}two.png`] });
    expect(result.images.map(({ sourcePath, failure }) => [sourcePath, failure])).toEqual([[`${EVIDENCE}one.png`, null], [`${EVIDENCE}two.png`, null]]);
    expect(result.logEntries.find(({ event }) => event === "[review] qa_images_captured")?.fields).toMatchObject({ imageCount: 2, bugImageCount: 2 });
  });

  it("V-05b gives two bug captures priority over the last report image at the 40 image limit", async () => {
    const reportImages = Array.from({ length: 39 }, (_item, index) => `../evidence/report-${index}.png`);
    const result = await recordQaImages({ report: report([BUG_B, BUG_A], reportImages), bugVersions: [bug(BUG_B, ["../evidence/b.png"]), bug(BUG_A, ["../evidence/a.png"])], files: [`${EVIDENCE}a.png`, `${EVIDENCE}b.png`] });
    const reportRows = result.images.filter(({ sourcePath }) => sourcePath.includes("report-"));
    expect(result.images).toHaveLength(41);
    expect(result.images.filter(({ sourcePath }) => sourcePath === `${EVIDENCE}a.png` || sourcePath === `${EVIDENCE}b.png`).every(({ failure }) => failure === null)).toBe(true);
    expect(reportRows.filter(({ failure }) => failure === "not_found")).toHaveLength(38);
    expect(reportRows.find(({ failure }) => failure === "limit")).toMatchObject({ sourcePath: `${EVIDENCE}report-38.png` });
  });

  it("V-05c records a path cited by both the bug and report once", async () => {
    const result = await recordQaImages({ report: report([BUG_A], ["../evidence/shared.png"]), bugVersions: [bug(BUG_A, ["../evidence/shared.png"])], files: [`${EVIDENCE}shared.png`] });
    expect(result.images.map(({ sourcePath }) => sourcePath)).toEqual([`${EVIDENCE}shared.png`]);
    expect(result.logEntries.find(({ event }) => event === "[review] qa_images_captured")?.fields).toMatchObject({ imageCount: 1, bugImageCount: 1 });
  });

  it("V-05f ignores a bug version captured after review and logs its captured image count", async () => {
    const result = await recordQaImages({ report: report([BUG_A]), bugVersions: [bug(BUG_A, ["../evidence/old.png"]), { ...bug(BUG_A, ["../evidence/new.png"]), capturedAt: new Date("2026-12-09T13:00:00.000Z") }], files: [`${EVIDENCE}old.png`, `${EVIDENCE}new.png`] });
    expect(result.images.map(({ sourcePath }) => sourcePath)).toEqual([`${EVIDENCE}old.png`]);
    expect(result.logEntries.find(({ event }) => event === "[review] qa_images_captured")?.fields).toMatchObject({ imageCount: 1, bugImageCount: 1 });
  });
});
