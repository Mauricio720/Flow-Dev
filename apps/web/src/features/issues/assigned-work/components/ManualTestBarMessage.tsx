import { MANUAL_TEST_FOLDER_MISSING } from "../manualTestCopy";

type Props = { folderAvailable: boolean; error: string | null };

export function ManualTestBarMessage({ folderAvailable, error }: Props) {
  if (error) return <p role="alert" className="text-sm text-destructive">{error}</p>;
  if (folderAvailable) return null;
  return <p className="text-sm text-ink-2">{MANUAL_TEST_FOLDER_MISSING}</p>;
}
