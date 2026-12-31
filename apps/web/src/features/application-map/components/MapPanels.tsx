"use client";

import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { OPEN_PANELS, PANELS_LABEL } from "../mapCopy";
import { PanelTabs, type PanelContent, type PanelTab } from "./PanelTabs";

const WIDE_QUERY = "(min-width: 1280px)";
const SIDE_QUERY = "(min-width: 1024px)";

export type PanelDrawer = { open: boolean; onOpenChange: (open: boolean) => void };

function Drawer({ drawer, children }: { drawer: PanelDrawer; children: ReactNode }) {
  return (
    <Sheet open={drawer.open} onOpenChange={drawer.onOpenChange}>
      <SheetTrigger asChild><Button type="button" size="sm" className="absolute right-3 bottom-3 z-10 shadow-raised">{OPEN_PANELS}</Button></SheetTrigger>
      <SheetContent side="right" aria-describedby={undefined} className="w-full gap-0">
        <SheetHeader className="pr-14"><SheetTitle>{PANELS_LABEL}</SheetTitle></SheetHeader>
        <div className="min-h-0 flex-1">{children}</div>
      </SheetContent>
    </Sheet>
  );
}

export function MapPanels({ content, drawer }: { content: PanelContent; drawer: PanelDrawer }) {
  const wide = useMediaQuery(WIDE_QUERY);
  const side = useMediaQuery(SIDE_QUERY);
  const [tab, setTab] = useState<PanelTab>("chat");
  if (wide) {
    return (
      <>
        <div className="w-80 shrink-0 border-l border-line bg-surface">{content.inspector}</div>
        <div className="w-90 shrink-0 border-l border-line bg-ground">{content.chat}</div>
      </>
    );
  }
  const tabs = <PanelTabs tab={tab} onTab={setTab} content={content} />;
  if (side) return <div className="w-90 shrink-0 border-l border-line bg-surface">{tabs}</div>;
  return <Drawer drawer={drawer}>{tabs}</Drawer>;
}
