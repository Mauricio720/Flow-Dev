import type { RouterInputs } from "@flow-dev/api";
import { trpc } from "@/lib/trpc/client";
import type { MapMove } from "./mapContract";

export type MapKnownVersion = { revision: number; layout: number };

export type MapSendInput = RouterInputs["applicationMap"]["send"];

export const mapClient = {
  chat: (projectId: string) => trpc.applicationMap.chat.query({ projectId }),
  send: (input: MapSendInput) => trpc.applicationMap.send.mutate(input),
  startReading: (projectId: string, requestKey: string) => trpc.applicationMap.startReading.mutate({ projectId, requestKey }),
  retry: (projectId: string, requestId: string) => trpc.applicationMap.retry.mutate({ projectId, requestId, requestKey: crypto.randomUUID() }),
  cancel: (projectId: string, requestId: string) => trpc.applicationMap.cancel.mutate({ projectId, requestId }),
  confirmRemoval: (projectId: string, requestId: string, listHash: string) => trpc.applicationMap.confirmRemoval.mutate({ projectId, requestId, listHash }),
  discardRemoval: (projectId: string, requestId: string) => trpc.applicationMap.discardRemoval.mutate({ projectId, requestId }),
  history: (projectId: string, itemId: string, cursor?: number) => trpc.applicationMap.history.query({ projectId, itemId, cursor }),
  view: (projectId: string, known?: MapKnownVersion) => trpc.applicationMap.view.query({ projectId, known }),
  move: (projectId: string, positions: MapMove[]) => trpc.applicationMap.movePositions.mutate({ projectId, positions }),
};
