import { randomBytes } from "node:crypto";
import type { SourceFile } from "../../application/comprehension/comprehensionSource";

export function sourceBlock(label: string, files: SourceFile[]) {
  let delimiter = "";
  do { delimiter = `DATA_${randomBytes(18).toString("hex")}`; } while (files.some((file) => file.text.includes(delimiter)));
  const content = files.map((file) => `Path: ${file.path}\n<${delimiter}>\n${file.text}\n</${delimiter}>`).join("\n\n");
  return `${label}\n${content}`;
}
