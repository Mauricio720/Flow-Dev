import type { ExperienceContentV2 } from "../contract/content";
import type { SourceFile } from "../comprehensionSource";

export function literalPanes(content: ExperienceContentV2, files: SourceFile[]): string[] {
  return content.sections.flatMap((section) => section.modules.flatMap((module) => {
    if (module.type === "comparison") return module.panes.flatMap((pane, index) => paneIsLiteral(pane.code?.lines.map((line) => line.text) ?? [], files) ? [`${module.id}:${index}`] : []);
    if (module.type === "code") return paneIsLiteral(module.pane.code?.lines.map((line) => line.text) ?? [], files) ? [`${module.id}:0`] : [];
    return [];
  }));
}

function paneIsLiteral(lines: string[], files: SourceFile[]) {
  const excerpt = lines.map((line) => line.trim()).filter(Boolean);
  if (!excerpt.length) return false;
  return files.some((file) => containsConsecutiveLines(file.text, excerpt));
}

function containsConsecutiveLines(source: string, excerpt: string[]) {
  const lines = source.split("\n").map((line) => line.trim()).filter(Boolean);
  return lines.some((_line, index) => excerpt.every((value, offset) => lines[index + offset] === value));
}
