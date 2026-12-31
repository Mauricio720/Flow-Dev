import { MAP_REQUEST_FAILURES } from "../../application/application-map/mapErrors";
import { RepositoryAuthorizationNeededError, RepositoryForbiddenError, RepositoryIdentityMismatchError, RepositoryNotFoundError } from "../../application/github/repositoryErrors";
import { ProjectUnavailableError } from "../../application/services/access/projectAccessService";
import { mapAgentFailure } from "./mapAgentFailure";

const ACCESS_ERRORS = [RepositoryAuthorizationNeededError, RepositoryForbiddenError, RepositoryIdentityMismatchError, RepositoryNotFoundError, ProjectUnavailableError];

export function projectReadingFailure(error: unknown) {
  if (ACCESS_ERRORS.some((kind) => error instanceof kind)) return new Error("access_lost");
  if (error instanceof Error && MAP_REQUEST_FAILURES.some((reason) => reason === error.message)) return error;
  return mapAgentFailure(error);
}
