import type { MapConnection, MapEntity } from "../../application-map/mapTypes";
import type { MapGuideKind } from "../../database/dao/mapGuideDao";

export type MapContextGuide = { kind: MapGuideKind; name: string; path: string; otherPaths: string[] };
export type MapContextConnection = { connection: MapConnection; source: MapEntity; target: MapEntity; relativeDirection?: "outgoing" | "incoming" };
export type MapContextTarget = { number: number; revision: number; operation: "create" | "change" | "remove" | "investigate"; intent: string; item: MapEntity | MapConnection; changed: boolean; place: string[]; files: MapEntity["codeRefs"]; connections: MapContextConnection[]; guides: MapContextGuide[]; includeNeighborResponsibilities?: boolean; omittedConnections?: number };
export type MapContextInput = { issueNumber: number; targets: MapContextTarget[] };
export type MapContextFileOptions = { number: number; missing: string[] | "unchecked" };
