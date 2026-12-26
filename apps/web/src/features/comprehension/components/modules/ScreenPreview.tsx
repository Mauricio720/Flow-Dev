import { cn } from "@/lib/utils";
import { previewLabel } from "../../interactiveCopy";
import type { ModuleOf } from "../../moduleContract";
import { NoteMark } from "./NoteMark";
import { PreviewElement } from "./PreviewElement";

export type Screen = ModuleOf<"screens">["screens"][number];
export type ScreenElement = Screen["elements"][number];
type Area = ScreenElement["area"];
type Props = { screen: Screen; titles: Map<string, string>; onOpen: (screenId: string) => void };

const INLINE_KINDS: ScreenElement["kind"][] = ["button", "link", "status"];
const FORM_KINDS: ScreenElement["kind"][] = ["field", "select"];
const SURFACE_CLASS: Record<Screen["surface"], string> = {
  page: "bg-ground",
  dialog: "mx-auto my-4 w-[calc(100%-2rem)] max-w-xl rounded-xl border border-line bg-raised shadow-raised",
  panel: "m-4 rounded-xl border border-line bg-raised",
};

function elementWidth({ kind, area }: ScreenElement) {
  if (INLINE_KINDS.includes(kind)) return "max-w-full";
  if (FORM_KINDS.includes(kind)) return "min-w-0 grow basis-52";
  return area === "top" && kind === "heading" ? "min-w-0 grow" : "min-w-0 basis-full";
}

function PreviewArea({ area, className, screen, titles, onOpen }: Props & { area: Area; className: string }) {
  const elements = screen.elements.filter((element) => element.area === area);
  if (!elements.length) return null;
  return (
    <div data-area={area} className={cn("flex min-w-0 flex-wrap content-start items-center gap-3 p-4", className)}>
      {elements.map((element) => (
        <div key={element.id} data-kind={element.kind} className={cn("flex items-start gap-1.5", elementWidth(element))}>
          <PreviewElement element={element} target={element.goTo ? titles.get(element.goTo) : undefined} onOpen={onOpen} />
          {screen.notes.map((note, index) => note.elementId === element.id ? <NoteMark key={index} position={index + 1} /> : null)}
        </div>
      ))}
    </div>
  );
}

export function ScreenPreview(props: Props) {
  const { screen } = props;
  const hasSide = screen.elements.some(({ area }) => area === "side");
  return (
    <div role="group" aria-label={previewLabel(screen.title)} className="@container min-w-0 overflow-hidden rounded-xl border border-ink-3 bg-surface">
      <p className="border-b border-line px-4 py-2 text-xs text-ink-3 [overflow-wrap:anywhere]">{screen.address ?? screen.title}</p>
      <div tabIndex={0} role="region" aria-label={screen.title} className="max-h-[34rem] overflow-y-auto">
        <div className={SURFACE_CLASS[screen.surface]}>
          <PreviewArea {...props} area="top" className="border-b border-line" />
          <div className={cn("grid", hasSide && "@xl:grid-cols-[minmax(0,1fr)_13rem]")}>
            <PreviewArea {...props} area="main" className="" />
            <PreviewArea {...props} area="side" className="border-t border-line @xl:border-t-0 @xl:border-l" />
          </div>
          <PreviewArea {...props} area="bottom" className="justify-end border-t border-line" />
        </div>
      </div>
    </div>
  );
}
