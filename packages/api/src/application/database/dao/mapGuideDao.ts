export type MapGuideKind = "skill" | "rule" | "spec";
export type MapGuide = { id: string; kind: MapGuideKind; name: string; path: string; otherPaths: string[]; createdByName: string | null; createdAt: Date };
export type MapGuideOption = { kind: MapGuideKind; name: string; path: string; otherPaths: string[] };
export type AddMapGuideInput = { projectId: string; entityId: string; actorUserId: string; guide: MapGuideOption };

export interface MapGuideDao {
  byEntity(projectId: string, entityId: string): Promise<MapGuide[] | null>;
  add(input: AddMapGuideInput): Promise<MapGuide>;
  remove(projectId: string, guideId: string): Promise<void>;
}
