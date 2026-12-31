import { BACK_TO_ROOT, LEVEL_MISSING } from "../mapCopy";
import { LevelLink } from "./LevelLink";

export function LevelMissing({ projectId, onOpen }: { projectId: string; onOpen: (levelId: string | null) => void }) {
  return (
    <div role="status" className="m-auto space-y-3 p-6 text-center">
      <p className="text-[15px] font-semibold text-ink">{LEVEL_MISSING}</p>
      <LevelLink projectId={projectId} levelId={null} onOpen={onOpen} className="text-sm font-medium text-project-ink underline underline-offset-4">{BACK_TO_ROOT}</LevelLink>
    </div>
  );
}
