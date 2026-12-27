import { Skeleton } from "@/components/ui/skeleton";
import { LoadingSkeleton } from "./LoadingSkeleton";

const MENU_ITEMS = [0, 1, 2, 3, 4];
const LOADING_SCREEN_LABEL = "Carregando a tela…";

export function ShellSkeleton() {
  return (
    <div className="flex h-dvh">
      <div aria-hidden="true" className="hidden w-60 shrink-0 space-y-4 border-r border-line bg-surface p-3 lg:block">
        <Skeleton className="h-6 w-24" />
        <Skeleton className="h-24 w-full rounded-xl" />
        <div className="space-y-3 pt-2">{MENU_ITEMS.map((item) => <Skeleton key={item} className="h-7 w-full" />)}</div>
      </div>
      <div className="flex min-w-0 flex-1 flex-col">
        <div aria-hidden="true" className="flex h-12 shrink-0 items-center justify-between border-b border-line px-4"><Skeleton className="h-4 w-56" /><Skeleton className="h-4 w-32" /></div>
        <div className="mx-auto w-full max-w-5xl space-y-6 p-6 sm:p-8">
          <Skeleton className="h-9 w-2/3" />
          <LoadingSkeleton label={LOADING_SCREEN_LABEL} shape="rows" />
        </div>
      </div>
    </div>
  );
}
