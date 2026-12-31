import type { SessionPrincipal } from "../../../context";
import type { MapDao } from "../../database/dao/mapDao";
import type { MapSnapshot } from "../../application-map/mapTypes";
import type { ReadAccessGate } from "../projects/readAccessGate";
import type { MapReadDao } from "../../database/dao/mapReadDao";
import { isKnownVersion, mapView, unchangedView, type MapKnownVersion } from "./mapView";

const EMPTY_MAP: MapSnapshot = { revision: 0, layout: 0, entities: [], connections: [], positions: [] };

type MapQueryDependencies = { dao: MapDao; access: ReadAccessGate; reads?: MapReadDao; currentHostId?: string; now?: () => Date };

export class MapQueryService {
  constructor(private readonly deps: MapQueryDependencies) {}

  async view(actor: SessionPrincipal, input: { projectId: string; known?: MapKnownVersion }) {
    const access = await this.deps.access.require(actor, input.projectId);
    if (input.known && isKnownVersion(await this.deps.dao.version(input.projectId) ?? EMPTY_MAP, input.known)) return unchangedView(access.archived);
    return mapView(await this.deps.dao.snapshot(input.projectId) ?? EMPTY_MAP, input.known, access.archived);
  }

  async history(actor: SessionPrincipal, input: { projectId: string; itemId: string; cursor?: number }) {
    await this.deps.access.require(actor, input.projectId);
    const result = await this.deps.reads?.history(input.projectId, input.itemId, input.cursor);
    if (!result?.found) throw new MapQueryError("item_not_found");
    return result;
  }

  async chat(actor: SessionPrincipal, input: { projectId: string; cursor?: number }) {
    await this.deps.access.require(actor, input.projectId);
    const { reads, currentHostId = "", now = () => new Date() } = this.deps;
    if (!reads) throw new Error("Map read DAO is unavailable.");
    return reads.chat({ projectId: input.projectId, userId: actor.userId, cursor: input.cursor, currentHostId, now: now() });
  }
}

export class MapQueryError extends Error {
  constructor(readonly reason: "item_not_found") { super("O item não foi encontrado."); }
}
