export function StageEmptyState({ title, hint }: { title: string; hint: string }) {
  return (
    <div role="status" className="flex flex-col items-center gap-1.5 rounded-xl border border-dashed border-line px-6 py-14 text-center">
      <p className="text-sm font-medium text-ink">{title}</p>
      <p className="max-w-md text-sm text-ink-2">{hint}</p>
    </div>
  );
}
