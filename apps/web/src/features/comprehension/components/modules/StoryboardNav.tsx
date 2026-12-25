import { Button } from "@/components/ui/button";
import { FRAMES_LABEL, NEXT_FRAME, nextFrameText, PREVIOUS_FRAME } from "../../interactiveCopy";
import type { Frame } from "./StoryboardFrame";

type Props = { frames: Frame[]; current: number; onSelect: (index: number) => void };

export function StoryboardNav({ frames, current, onSelect }: Props) {
  const links = frames[current]!.next;
  const indexOf = (id: string) => frames.findIndex((frame) => frame.id === id);
  return (
    <div className="space-y-2">
      <ol aria-label={FRAMES_LABEL} className="flex flex-wrap gap-2">
        {frames.map((frame, index) => (
          <li key={frame.id}>
            <button type="button" aria-current={index === current ? "step" : undefined} data-linked={links.some((link) => link.frameId === frame.id) || undefined} onClick={() => onSelect(index)} className="rounded-full border border-line px-3 py-1 text-sm text-ink-2 aria-[current=step]:border-2 aria-[current=step]:border-ink aria-[current=step]:font-semibold aria-[current=step]:text-ink data-linked:border-dashed data-linked:border-ink">{index + 1}. {frame.title}</button>
          </li>
        ))}
      </ol>
      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" variant="outline" size="sm" disabled={current === 0} onClick={() => onSelect(current - 1)}>{PREVIOUS_FRAME}</Button>
        <Button type="button" variant="outline" size="sm" disabled={current === frames.length - 1} onClick={() => onSelect(current + 1)}>{NEXT_FRAME}</Button>
        {links.map((link, index) => <Button key={index} type="button" variant="ghost" size="sm" className="h-auto max-w-full py-1 text-left whitespace-normal" onClick={() => onSelect(indexOf(link.frameId))}>{nextFrameText(link.label, frames[indexOf(link.frameId)]?.title ?? link.frameId)}</Button>)}
      </div>
    </div>
  );
}
