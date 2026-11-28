import { workingLabelFor } from "../sessionCopy";

const DOT_DELAYS = ["0ms", "180ms", "360ms"];

export function AgentWorkingNotice({ agent }: { agent: string }) {
  return (
    <div className="flex items-center gap-2 text-sm text-ink-2">
      <span aria-hidden="true" className="inline-flex gap-1">
        {DOT_DELAYS.map((delay) => <span key={delay} style={{ animationDelay: delay }} className="size-1.5 rounded-full bg-ink-3 motion-safe:animate-[node-pulse_1.1s_ease-in-out_infinite]" />)}
      </span>
      <p role="status">{workingLabelFor(agent)}</p>
    </div>
  );
}
