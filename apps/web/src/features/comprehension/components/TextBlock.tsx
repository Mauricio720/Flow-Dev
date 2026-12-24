import type { TextBlockData } from "../experienceContract";

export function TextBlock({ block }: { block: TextBlockData }) {
  return <p className="max-w-[65ch] text-[15px] leading-relaxed whitespace-pre-line text-ink-2 [overflow-wrap:anywhere]">{block.body}</p>;
}
