import { afterEach, describe, expect, it } from "vitest";
import { chmod, mkdir, symlink, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { FsCheckoutFileReader } from "../src/infra/terminal/fsCheckoutFileReader";
import { MAX_QA_IMAGE_BYTES } from "../src/infra/terminal/checkoutBinaryRead";
import { cleanupTerminalFolders, temporaryFolder } from "./terminal-support";

const reader = new FsCheckoutFileReader();
const isRoot = process.getuid?.() === 0;

afterEach(cleanupTerminalFolders);

async function checkout() {
  const outer = await temporaryFolder("qa-binary-");
  const root = join(outer, "checkout");
  await mkdir(root, { recursive: true });
  const put = async (path: string, content: string | Buffer, base = root) => {
    await mkdir(dirname(join(base, path)), { recursive: true });
    await writeFile(join(base, path), content);
  };
  return { outer, root, put, read: (path: string) => reader.readBinary({ checkoutPath: root, path }) };
}

describe("FsCheckoutFileReader.readBinary", () => {
  it("V-07d reads a contained file and refuses traversal and external symlinks", async () => {
    const { outer, root, put, read } = await checkout();
    await put("docs/evidence/x.png", Buffer.from([1, 2, 3]));
    await put("secret.png", Buffer.from([4]), outer);
    await symlink(join(outer, "secret.png"), join(root, "docs", "external.png"));
    const captured = await read("docs/evidence/x.png");
    expect(captured).toMatchObject({ kind: "content", relativePath: "docs/evidence/x.png", byteSize: 3 });
    if (captured.kind === "content") expect(Array.from(captured.content)).toEqual([1, 2, 3]);
    expect(await read("../../secret.png")).toEqual({ kind: "outside" });
    expect(await read("docs/external.png")).toEqual({ kind: "outside" });
  });

  it("V-07e accepts exactly 5 MB and refuses one extra byte", async () => {
    const { put, read } = await checkout();
    await put("limit.bin", Buffer.alloc(MAX_QA_IMAGE_BYTES, 7));
    await put("large.bin", Buffer.alloc(MAX_QA_IMAGE_BYTES + 1, 8));
    expect(await read("limit.bin")).toMatchObject({ kind: "content", byteSize: MAX_QA_IMAGE_BYTES });
    expect(await read("large.bin")).toEqual({ kind: "failed", relativePath: "large.bin", reason: "too_large" });
  });

  it("V-07f maps missing and unreadable files without exposing host errors", async () => {
    const { root, put, read } = await checkout();
    await put("locked.png", "bytes");
    await chmod(join(root, "locked.png"), 0o000);
    expect(await read("missing.png")).toEqual({ kind: "failed", relativePath: "missing.png", reason: "not_found" });
    if (!isRoot) expect(await read("locked.png")).toEqual({ kind: "failed", relativePath: "locked.png", reason: "unreadable" });
  });
});
