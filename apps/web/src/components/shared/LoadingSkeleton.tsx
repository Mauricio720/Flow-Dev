import type { ReactNode } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

export type SkeletonShape = "lines" | "rows" | "cards" | "document";

const LINE_WIDTHS = ["w-full", "w-11/12", "w-4/5", "w-full", "w-3/5"];
const ROWS = [0, 1, 2];
const CARDS = [0, 1, 2];

const Paragraph = ({ count = LINE_WIDTHS.length }: { count?: number }) => (
  <div className="space-y-2.5">{LINE_WIDTHS.slice(0, count).map((width, index) => <Skeleton key={index} className={cn("h-3.5", width)} />)}</div>
);

const Rows = () => (
  <div className="space-y-3">
    {ROWS.map((row) => (
      <div key={row} className="flex items-center gap-3 rounded-xl border border-line bg-raised p-4">
        <Skeleton className="size-9 shrink-0 rounded-full" />
        <div className="flex-1 space-y-2"><Skeleton className="h-3.5 w-2/5" /><Skeleton className="h-3 w-4/5" /></div>
      </div>
    ))}
  </div>
);

const Cards = () => (
  <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,18rem),1fr))] gap-4">
    {CARDS.map((card) => <div key={card} className="space-y-3 rounded-xl border border-line bg-raised p-5"><Skeleton className="h-4 w-1/2" /><Paragraph count={3} /></div>)}
  </div>
);

const Document = () => (
  <div className="space-y-5 rounded-xl border border-line bg-raised px-5 py-5"><Skeleton className="h-5 w-1/3" /><Paragraph /><Paragraph count={3} /></div>
);

const Lines = () => <Paragraph />;

const SHAPES: Record<SkeletonShape, () => ReactNode> = { lines: Lines, rows: Rows, cards: Cards, document: Document };

type Props = { label: string; shape?: SkeletonShape; className?: string };

export function LoadingSkeleton({ label, shape = "lines", className }: Props) {
  const Shape = SHAPES[shape];
  return (
    <div role="status" className={cn("relative w-full", className)}>
      <span className="sr-only">{label}</span>
      <Shape />
    </div>
  );
}
