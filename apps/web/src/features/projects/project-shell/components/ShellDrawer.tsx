"use client";

import { useState, type MouseEvent, type ReactNode } from "react";
import { MenuIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from "@/components/ui/sheet";

export function ShellDrawer({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const closeOnLink = (event: MouseEvent<HTMLElement>) => {
    if ((event.target as Element).closest("a")) setOpen(false);
  };
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button type="button" variant="ghost" size="icon-sm" aria-label="Abrir menu do projeto" className="-ml-1 text-ink-2">
          <MenuIcon size={18} />
        </Button>
      </SheetTrigger>
      <SheetContent side="left" className="w-[min(17rem,86vw)] gap-0 p-0" closeLabel="Fechar menu do projeto" onClick={closeOnLink}>
        <SheetTitle className="sr-only">Menu do projeto</SheetTitle>
        <SheetDescription className="sr-only">Projeto ativo, menus e estado do acesso ao repositório.</SheetDescription>
        {children}
      </SheetContent>
    </Sheet>
  );
}
