import type { ModuleOf } from "../../moduleContract";

export function TextModule({ module }: { module: ModuleOf<"text"> }) {
  return <p className="max-w-[65ch] text-[15px] leading-relaxed whitespace-pre-line text-ink-2 [overflow-wrap:anywhere]">{module.body}</p>;
}
