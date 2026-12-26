"use client";

import { useRef, useState } from "react";
import { PREVIEW_HINT, PREVIEW_NOTICE, SCREENS_LABEL } from "../../interactiveCopy";
import type { ModuleAccess, ModuleOf } from "../../moduleContract";
import { EvidenceButton } from "../evidence/EvidenceButton";
import { ScreenNotes } from "./ScreenNotes";
import { ScreenPreview, type Screen } from "./ScreenPreview";

type PickerProps = { screens: Screen[]; current: number; onSelect: (index: number) => void };

const PICK_CLASS = "rounded-full border border-line px-3 py-1 text-sm text-ink-2 hover:bg-ink/5 aria-[current=step]:border-ink aria-[current=step]:bg-ink/5 aria-[current=step]:font-semibold aria-[current=step]:text-ink";

function ScreenPicker({ screens, current, onSelect }: PickerProps) {
  return (
    <ol aria-label={SCREENS_LABEL} className="flex flex-wrap gap-2">
      {screens.map((screen, index) => <li key={screen.id}><button type="button" aria-current={index === current ? "step" : undefined} onClick={() => onSelect(index)} className={PICK_CLASS}>{index + 1}. {screen.title}</button></li>)}
    </ol>
  );
}

export function ScreensModule({ module, access }: { module: ModuleOf<"screens">; access: ModuleAccess }) {
  const [current, setCurrent] = useState(0);
  const shown = useRef<HTMLDivElement>(null);
  const { screens } = module;
  const screen = screens[current]!;
  const linked = screens.some(({ elements }) => elements.some(({ goTo }) => goTo !== null));
  const titles = new Map(screens.map(({ id, title }) => [id, title]));
  const follow = (id: string) => {
    setCurrent(screens.findIndex((item) => item.id === id));
    shown.current?.focus({ preventScroll: true });
  };
  return (
    <div className="@container min-w-0 space-y-3">
      <ScreenPicker screens={screens} current={current} onSelect={setCurrent} />
      <div ref={shown} tabIndex={-1} aria-live="polite" className="space-y-3 outline-none">
        <p className="max-w-[65ch] text-sm text-ink-2 [overflow-wrap:anywhere]">{screen.purpose} <EvidenceButton label={screen.title} unitIds={screen.unitIds} access={access} /></p>
        <div className="grid items-start gap-5 @3xl:grid-cols-[minmax(0,1fr)_17rem]">
          <ScreenPreview key={screen.id} screen={screen} titles={titles} onOpen={follow} />
          <ScreenNotes notes={screen.notes} access={access} />
        </div>
      </div>
      <p className="text-xs text-ink-3">{PREVIEW_NOTICE}{linked ? ` ${PREVIEW_HINT}` : null}</p>
    </div>
  );
}
