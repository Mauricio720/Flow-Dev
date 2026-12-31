"use client";

import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { OPEN_INSPECTOR, PANEL_LABELS, SIDE_QUERY, WIDE_QUERY } from "../mapCopy";
import { PanelTabs, type PanelContent, type PanelTab } from "./PanelTabs";

export type PanelVisibility = { open: boolean; onOpenChange: (open: boolean) => void };
type Props = { content: PanelContent; drawer: PanelVisibility; chatPanel: PanelVisibility };

function Drawer({ panel, title, trigger, children }: { panel: PanelVisibility; title: string; trigger?: ReactNode; children: ReactNode }) {
  return (
    <Sheet open={panel.open} onOpenChange={panel.onOpenChange}>
      {trigger}
      <SheetContent side="right" aria-describedby={undefined} className="w-full gap-0">
        <SheetHeader className="pr-14"><SheetTitle>{title}</SheetTitle></SheetHeader>
        <div className="min-h-0 flex-1">{children}</div>
      </SheetContent>
    </Sheet>
  );
}

function SideTabs({ content }: { content: PanelContent }) {
  const [tab, setTab] = useState<PanelTab>("chat");
  return <div className="w-90 shrink-0 border-l border-line bg-surface"><PanelTabs tab={tab} onTab={setTab} content={content} /></div>;
}

export function MapPanels({ content, drawer, chatPanel }: Props) {
  const wide = useMediaQuery(WIDE_QUERY);
  const side = useMediaQuery(SIDE_QUERY);
  if (side && !wide && chatPanel.open) return <SideTabs content={content} />;
  if (side) {
    return (
      <>
        <div className="w-80 shrink-0 border-l border-line bg-surface">{content.inspector}</div>
        {chatPanel.open ? <div className="w-90 shrink-0 border-l border-line bg-ground">{content.chat}</div> : null}
      </>
    );
  }
  const openInspector = <SheetTrigger asChild><Button type="button" size="sm" variant="outline" className="absolute right-3 bottom-3 z-10 shadow-raised">{OPEN_INSPECTOR}</Button></SheetTrigger>;
  return (
    <>
      <Drawer panel={drawer} title={PANEL_LABELS.inspector} trigger={openInspector}>{content.inspector}</Drawer>
      <Drawer panel={chatPanel} title={PANEL_LABELS.chat}>{content.chat}</Drawer>
    </>
  );
}
