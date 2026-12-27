import { Skeleton } from "@/components/ui/skeleton";

const ENTRIES = [["w-full", "w-4/5"], ["w-11/12", "w-full", "w-3/5"], ["w-2/3"], ["w-full", "w-5/6"]];

export function ConversationSkeleton() {
  return (
    <li aria-hidden="true" data-testid="conversation-skeleton" className="space-y-5">
      {ENTRIES.map((lines, entry) => (
        <div key={entry} className="flex gap-3">
          <Skeleton className="h-3.5 w-10 shrink-0" />
          <div className="flex-1 space-y-2">{lines.map((width, line) => <Skeleton key={line} className={`h-3.5 ${width}`} />)}</div>
        </div>
      ))}
    </li>
  );
}
