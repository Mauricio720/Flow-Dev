import type { SessionPrincipal } from "../../../context";
import type { MapGuideKind, MapGuideOption } from "../../database/dao/mapGuideDao";
import type { ProjectGuideSource } from "../skill-human/projectGuideSource";

export type MapGuideCatalogResult = { kind: "ready"; items: MapGuideOption[] } | { kind: "checkout_missing" | "checkout_invalid" };

export async function mapGuideOptions(source: Pick<ProjectGuideSource, "catalogOf">, actor: SessionPrincipal, projectId: string): Promise<MapGuideCatalogResult> {
  const catalog = await source.catalogOf(actor, projectId);
  if (catalog.kind !== "ready") return catalog;
  const guideOptions = catalog.items.filter((item) => item.type === "skill" || item.type === "rule").map((item) => ({ kind: item.type as MapGuideKind, name: item.name, path: item.paths[0]!, otherPaths: item.paths.slice(1) }));
  return { kind: "ready", items: [...guideOptions, ...catalog.specs.map(specOption)] };
}

function specOption(path: string): MapGuideOption {
  const name = path.split("/").at(-2) ?? "Projeto";
  return { kind: "spec", name, path, otherPaths: [] };
}
