import type { ComprehensionExample } from "@flow-dev/api";
import type { IllustrationSlot } from "@/features/comprehension";

export function exampleIllustrations({ content, images }: ComprehensionExample): IllustrationSlot[] {
  const modules = content.sections.flatMap((section) => section.modules);
  return modules.flatMap((module) => module.type === "illustration" && images[module.key] ? [{ key: module.key, imageUrl: images[module.key]!, altText: module.purpose, status: "ready" as const, reasonText: null }] : []);
}

export function exampleSections(example: ComprehensionExample) {
  const { content, report, files, roles, literalPanes } = example;
  return { content, report, files, roles, literalPanes, illustrations: exampleIllustrations(example) };
}
