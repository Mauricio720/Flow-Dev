import { useState } from "react";
import { comprehensionClient } from "../comprehensionClient";
import { actionFailure, type ActionFailure, type ComprehensionView, type SourceRef } from "../comprehensionModel";
import { useComprehensionView } from "./useComprehensionView";

export function useComprehension(source: SourceRef, initial: ComprehensionView | null) {
  const { view, failure: loadFailure, reload } = useComprehensionView(source, initial);
  const [refusal, setRefusal] = useState<{ ref: string; failure: ActionFailure } | null>(null);
  const [busy, setBusy] = useState(false);
  const act = async (operation: () => Promise<unknown>) => {
    setBusy(true);
    setRefusal(null);
    try {
      await operation();
      await reload();
    } catch (error) {
      setRefusal({ ref: source.ref, failure: actionFailure(error) });
    } finally {
      setBusy(false);
    }
  };
  const ensure = () => act(() => comprehensionClient.ensure(source));
  const generate = () => act(() => comprehensionClient.generate(source));
  const cancel = (requestId: string) => act(() => comprehensionClient.cancel(source, requestId));
  const redoIllustration = (experienceId: string, key: string) => act(() => comprehensionClient.redoIllustration({ projectId: source.projectId, experienceId, key }));
  const failure = refusal?.ref === source.ref ? refusal.failure : loadFailure;
  return { view, failure, busy, reload, ensure, generate, cancel, redoIllustration };
}
