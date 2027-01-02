import type { Operation } from "../application-map/mapOperations";

export type MapProposalReport = { targets: { target: string; outcome: "created" | "changed" | "removed" | "unchanged"; explanation: string; operations: Operation[] }[]; notes: string[] };
export type MapProposalReportResult = { ok: true; report: MapProposalReport } | { ok: false; reason: string };
export type ParseMapProposalReport = (raw: string | null) => MapProposalReportResult;
