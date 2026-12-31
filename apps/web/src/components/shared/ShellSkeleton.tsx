import { Skeleton } from "@/components/ui/skeleton";
import { LoadingSkeleton } from "./LoadingSkeleton";

const LOADING_SCREEN_LABEL = "Carregando a tela…";

export function ShellSkeleton() {
  return (
    <div className="flex h-dvh flex-col">
      <div aria-hidden="true" className="flex h-12 shrink-0 items-center justify-between border-b border-line px-4"><Skeleton className="h-4 w-56" /><Skeleton className="h-4 w-32" /></div>
      <div className="mx-auto w-full max-w-5xl space-y-6 p-6 sm:p-8">
        <Skeleton className="h-9 w-2/3" />
        <LoadingSkeleton label={LOADING_SCREEN_LABEL} shape="rows" />
      </div>
    </div>
  );
}
