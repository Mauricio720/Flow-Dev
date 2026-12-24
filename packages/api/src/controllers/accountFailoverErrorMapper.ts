import { TRPCError } from "@trpc/server";
import { AccountFailoverError } from "../application/services/agent-accounts/accountFailoverErrors";

const ERROR_CODES = { not_found: "NOT_FOUND", not_operator: "FORBIDDEN", stale: "CONFLICT" } as const;

export function mapAccountFailoverError(error: unknown): never {
  if (error instanceof AccountFailoverError) throw new TRPCError({ code: ERROR_CODES[error.reason], message: error.message, cause: error });
  throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Não foi possível concluir a operação com a troca de conta.", cause: error });
}
