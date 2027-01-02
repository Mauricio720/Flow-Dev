export class MapConclusionError extends Error {
  constructor(readonly code: "map_reconciliation_incomplete" | "map_proposal_outdated", message: string, readonly linkIds: string[] = []) { super(message); this.name = "MapConclusionError"; }
}
