import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { MANUAL_TEST_REPORT_DIR } from "../../application/manual-test/manualTestReportFiles";
import { FsManualTestReportFiles } from "./fsManualTestReportFiles";

let folder: string;

afterEach(async () => {
  if (folder) await rm(folder, { recursive: true, force: true });
  folder = "";
});

describe("filesystem manual test report files", () => {
  it("reads and removes only the file for the requested guide id", async () => {
    folder = await mkdtemp(join(tmpdir(), "manual-test-report-"));
    const directory = join(folder, MANUAL_TEST_REPORT_DIR);
    await mkdir(directory, { recursive: true });
    const guideId = "11111111-1111-4111-8111-111111111111";
    const otherId = "22222222-2222-4222-8222-222222222222";
    await writeFile(join(directory, `${guideId}.md`), "# Teste manual", "utf8");
    await writeFile(join(directory, `${otherId}.md`), "# Outro", "utf8");
    const files = new FsManualTestReportFiles();
    await expect(files.read({ folder, guideId })).resolves.toBe("# Teste manual");
    await expect(files.read({ folder, guideId: otherId })).resolves.toBe("# Outro");
    await files.remove({ folder, guideId });
    await expect(files.read({ folder, guideId })).resolves.toBeNull();
    await expect(readFile(join(directory, `${otherId}.md`), "utf8")).resolves.toBe("# Outro");
  });
});
