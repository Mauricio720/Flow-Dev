export type MapProposalTriggerCandidate = { taskId: string; projectId: string; linkIds: string[]; removedLinkIds: string[] };

export type MapProposalTriggerDao = {
  candidates(hostId: string): Promise<MapProposalTriggerCandidate[]>;
};
