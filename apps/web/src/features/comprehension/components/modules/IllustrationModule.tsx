import Image from "next/image";
import { Button } from "@/components/ui/button";
import type { IllustrationSlot } from "../../experienceContract";
import { ILLUSTRATION_CAPTION, ILLUSTRATION_PREPARING, ILLUSTRATION_REDO, ILLUSTRATION_RETRY } from "../../experienceCopy";
import type { ModuleAccess, ModuleOf } from "../../moduleContract";
import { ANALOGY_TEXT_LABEL } from "../../moduleCopy";
import { AnalogyList } from "./AnalogyList";

const IMAGE_WIDTH = 1536;
const IMAGE_HEIGHT = 1024;

type Props = { module: ModuleOf<"illustration">; access: ModuleAccess };

function Picture({ url, altText }: { url: string; altText: string }) {
  return (
    <figure className="max-w-[22rem] space-y-1">
      <Image src={url} alt={altText} width={IMAGE_WIDTH} height={IMAGE_HEIGHT} unoptimized className="h-auto w-full rounded-md border border-line bg-surface" />
      <figcaption className="text-xs text-ink-3">{ILLUSTRATION_CAPTION}</figcaption>
    </figure>
  );
}

function Status({ slot, onRedo }: { slot: IllustrationSlot; onRedo: (() => void) | null }) {
  if (slot.status === "preparing") return <p role="status" className="text-sm text-ink-2">{ILLUSTRATION_PREPARING}</p>;
  return (
    <>
      {slot.status === "failed" && slot.reasonText ? <p role="alert" className="text-sm text-destructive">{slot.reasonText}</p> : null}
      {onRedo ? <Button type="button" variant="outline" size="sm" onClick={onRedo}>{slot.status === "failed" ? ILLUSTRATION_RETRY : ILLUSTRATION_REDO}</Button> : null}
    </>
  );
}

export function IllustrationModule({ module, access }: Props) {
  const slot = access.illustrations.find((item) => item.key === module.key);
  const redo = access.redoOnlyFailed && slot?.status !== "failed" ? undefined : access.onRedoIllustration;
  return (
    <div className="@container min-w-0">
      <div className="grid items-start gap-4 @xl:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]">
        {slot?.imageUrl ? <Picture url={slot.imageUrl} altText={slot.altText ?? module.purpose} /> : (
          <p className="rounded-md border border-dashed border-line p-4 text-sm text-ink-2 [overflow-wrap:anywhere]">{ANALOGY_TEXT_LABEL}: {module.purpose}. {module.scene}</p>
        )}
        <div className="min-w-0 max-w-[65ch] space-y-3">
          <AnalogyList analogy={module.analogy} access={access} />
          {slot ? <Status slot={slot} onRedo={redo ? () => redo(module.key) : null} /> : null}
        </div>
      </div>
    </div>
  );
}
