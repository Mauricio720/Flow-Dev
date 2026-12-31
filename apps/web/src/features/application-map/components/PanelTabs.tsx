import { Tabs } from "radix-ui";
import type { ReactNode } from "react";
import { PANEL_LABELS, PANELS_LABEL } from "../mapCopy";

export type PanelTab = keyof typeof PANEL_LABELS;
export type PanelContent = Record<PanelTab, ReactNode>;

const PANEL_ORDER: PanelTab[] = ["inspector", "chat"];

export function PanelTabs({ tab, onTab, content }: { tab: PanelTab; onTab: (tab: PanelTab) => void; content: PanelContent }) {
  return (
    <Tabs.Root value={tab} onValueChange={(value) => onTab(value as PanelTab)} className="flex h-full min-h-0 flex-col">
      <Tabs.List aria-label={PANELS_LABEL} className="flex shrink-0 border-b border-line">
        {PANEL_ORDER.map((item) => (
          <Tabs.Trigger key={item} value={item} className="min-h-10 flex-1 border-b-2 border-transparent px-3 text-sm font-medium text-ink-2 focus-visible:-outline-offset-2 data-[state=active]:border-ink data-[state=active]:font-semibold data-[state=active]:text-ink">{PANEL_LABELS[item]}</Tabs.Trigger>
        ))}
      </Tabs.List>
      {PANEL_ORDER.map((item) => <Tabs.Content key={item} value={item} className="min-h-0 flex-1">{content[item]}</Tabs.Content>)}
    </Tabs.Root>
  );
}
