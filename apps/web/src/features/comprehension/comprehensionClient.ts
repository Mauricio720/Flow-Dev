import { trpc } from "@/lib/trpc/client";
import type { SourceRef } from "./comprehensionModel";

export const comprehensionClient = {
  view: (source: SourceRef) => trpc.comprehension.view.query(source),
  ensure: (source: SourceRef) => trpc.comprehension.ensure.mutate(source),
  generate: (source: SourceRef) => trpc.comprehension.generate.mutate(source),
  cancel: (source: SourceRef, requestId: string) => trpc.comprehension.cancel.mutate({ ...source, requestId }),
  redoIllustration: (input: { projectId: string; experienceId: string; key: string }) => trpc.comprehension.redoIllustration.mutate(input),
};
