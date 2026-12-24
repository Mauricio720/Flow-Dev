import Image from "next/image";
import { Button } from "@/components/ui/button";
import type { IllustrationBlockData, IllustrationSlot } from "../experienceContract";
import { ILLUSTRATION_CAPTION, ILLUSTRATION_DESCRIPTION, ILLUSTRATION_PREPARING, ILLUSTRATION_REDO, ILLUSTRATION_RETRY } from "../experienceCopy";

const IMAGE_WIDTH = 1536;
const IMAGE_HEIGHT = 1024;

type Props = { block: IllustrationBlockData; slot: IllustrationSlot | undefined; onRedo: (key: string) => void };

function Picture({ url, altText }: { url: string; altText: string }) {
  return (
    <figure className="space-y-1">
      <Image src={url} alt={altText} width={IMAGE_WIDTH} height={IMAGE_HEIGHT} unoptimized className="h-auto w-full rounded-md border border-line bg-surface" />
      <figcaption className="text-xs text-ink-3">{ILLUSTRATION_CAPTION}</figcaption>
    </figure>
  );
}

export function IllustrationBlock({ block, slot, onRedo }: Props) {
  const status = slot?.status ?? "preparing";
  const url = slot?.imageUrl ?? null;
  return (
    <div className="max-w-2xl space-y-2">
      {url ? <Picture url={url} altText={slot?.altText ?? block.purpose} /> : <p className="rounded-md border border-dashed border-line p-4 text-sm text-ink-2">{ILLUSTRATION_DESCRIPTION}: {block.purpose}. {block.scene}</p>}
      {status === "preparing" ? <p role="status" className="text-sm text-ink-2">{ILLUSTRATION_PREPARING}</p> : null}
      {status === "failed" && slot?.reasonText ? <p role="alert" className="text-sm text-destructive">{slot.reasonText}</p> : null}
      {status === "preparing" ? null : <Button type="button" variant="outline" size="sm" onClick={() => onRedo(block.key)}>{status === "failed" ? ILLUSTRATION_RETRY : ILLUSTRATION_REDO}</Button>}
    </div>
  );
}
