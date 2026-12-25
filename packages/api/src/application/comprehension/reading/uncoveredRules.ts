import type { SourceFile } from "../comprehensionSource";
import type { EvidenceLocation } from "../experienceReport";
import { ruleWords } from "./ruleWords";

export function uncoveredRules(files: SourceFile[], locations: Record<string, EvidenceLocation[]>) {
  return files.flatMap((file) => findUncovered(file, Object.values(locations).flat()));
}

function findUncovered(file: SourceFile, locations: EvidenceLocation[]) {
  const lines = stripCode(file.text).split(/(?<=\n)/u);
  let offset = 0;
  return lines.flatMap((line) => {
    const start = offset;
    const end = start + line.length;
    offset = end;
    if (!ruleWords(line).obligation && !ruleWords(line).recommendation) return [];
    if (locations.some((location) => location.path === file.path && location.start < end && location.end > start)) return [];
    return [{ path: file.path, start, end }];
  });
}

function stripCode(value: string) {
  return value.replace(/```[\s\S]*?```|~~~[\s\S]*?~~~/gu, (block) => block.replace(/[^\n]/gu, " ")).replace(/`[^`]*`/gu, (code) => code.replace(/[^\n]/gu, " "));
}
