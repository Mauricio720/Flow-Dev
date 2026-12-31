import { TRPCError } from "@trpc/server";
import { MapError } from "../application/application-map/mapErrors";
import { MapQueryError } from "../application/services/application-map/mapQueryService";
import { RepositoryArchivedError } from "../application/github/repositoryErrors";
import { mapProjectError } from "./projectsController";

const CONFLICT_REASONS: MapError["reason"][] = ["request_active", "map_not_empty", "removal_not_pending", "removal_resolved", "request_cancelled"];

export function mapApplicationMapError(error: unknown): never {
  if (error instanceof MapError) throw mapMapError(error);
  if (error instanceof MapQueryError) throw new TRPCError({ code: "NOT_FOUND", message: "O item não foi encontrado.", cause: error });
  if (error instanceof RepositoryArchivedError) throw new TRPCError({ code: "PRECONDITION_FAILED", message: "O repositório está arquivado e o mapa é somente leitura.", cause: error });
  return mapProjectError(error);
}

function mapMapError(error: MapError) {
  const code = CONFLICT_REASONS.includes(error.reason) ? "CONFLICT" : error.reason === "request_not_found" ? "NOT_FOUND" : "BAD_REQUEST";
  return new TRPCError({ code, message: error.message, cause: error });
}
