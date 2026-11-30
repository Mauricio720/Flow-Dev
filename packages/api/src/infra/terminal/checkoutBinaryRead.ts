import { open, realpath } from "node:fs/promises";
import { isAbsolute, relative, resolve } from "node:path";
import type { CheckoutBinaryRead } from "../../application/terminal/checkoutFileReader";

export const MAX_QA_IMAGE_BYTES = 5_242_880;
const OUTSIDE_SEGMENT = "..";
const NOT_FOUND_CODE = "ENOENT";

function isInside(root: string, target: string) {
  const path = relative(root, target);
  return path.length > 0 && !path.startsWith(OUTSIDE_SEGMENT) && !isAbsolute(path);
}

function failed(relativePath: string, reason: "too_large" | "not_found" | "unreadable"): CheckoutBinaryRead {
  return { kind: "failed", relativePath, reason };
}

async function realPathOf(path: string) {
  try {
    return await realpath(path);
  } catch {
    return null;
  }
}

async function readFile(path: string, relativePath: string): Promise<CheckoutBinaryRead> {
  let file;
  try {
    file = await open(path, "r");
    const info = await file.stat();
    if (!info.isFile()) return failed(relativePath, "unreadable");
    if (info.size > MAX_QA_IMAGE_BYTES) return failed(relativePath, "too_large");
    const bytes = Buffer.alloc(MAX_QA_IMAGE_BYTES + 1);
    const { bytesRead } = await file.read(bytes, 0, bytes.length, 0);
    if (bytesRead > MAX_QA_IMAGE_BYTES) return failed(relativePath, "too_large");
    const content = bytes.subarray(0, bytesRead);
    return { kind: "content", relativePath, content, byteSize: content.length };
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code;
    return failed(relativePath, code === NOT_FOUND_CODE ? "not_found" : "unreadable");
  } finally {
    await file?.close();
  }
}

export async function readBinaryInsideCheckout(input: { checkoutPath: string; path: string }): Promise<CheckoutBinaryRead> {
  const root = await realPathOf(input.checkoutPath);
  const lexicalBase = root ?? resolve(input.checkoutPath);
  const lexical = resolve(lexicalBase, input.path);
  if (!isInside(lexicalBase, lexical)) return { kind: "outside" };
  if (!root) return failed(relative(lexicalBase, lexical), "not_found");
  const real = await realPathOf(lexical);
  if (!real) return failed(relative(root, lexical), "not_found");
  if (!isInside(root, real)) return { kind: "outside" };
  return readFile(real, relative(root, real));
}
