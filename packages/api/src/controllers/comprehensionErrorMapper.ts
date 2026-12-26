import { TRPCError } from "@trpc/server";
import { ComprehensionError, type ComprehensionErrorReason } from "../application/comprehension/comprehensionErrors";
import { TaskError } from "../application/services/tasks/taskErrors";
import { mapProjectError } from "./projectsController";
import { mapTaskError } from "./taskErrorMapper";

type Failure = { code: TRPCError["code"]; message: string };

const FAILURES: Record<ComprehensionErrorReason, Failure> = {
  source_unknown: { code: "NOT_FOUND", message: "Tipo de documento desconhecido." },
  source_forbidden: { code: "FORBIDDEN", message: "Configure a pasta local deste projeto para abrir este item." },
  source_missing: { code: "NOT_FOUND", message: "Este arquivo não existe mais" },
  document_unavailable: { code: "NOT_FOUND", message: "Este documento não está disponível neste trabalho." },
  source_too_large: { code: "BAD_REQUEST", message: "Este arquivo passa de 200 KB." },
  source_empty: { code: "BAD_REQUEST", message: "Este arquivo está vazio ou não é texto." },
  agent_settings_invalid: { code: "PRECONDITION_FAILED", message: "O modelo salvo para o Skill Human não está disponível. Revise em Configurações." },
  request_not_queued: { code: "CONFLICT", message: "Este pedido não está mais na fila." },
  experience_forbidden: { code: "FORBIDDEN", message: "Esta experiência não está disponível." },
};

export function mapComprehensionError(error: unknown): never {
  if (error instanceof ComprehensionError) throw new TRPCError({ ...FAILURES[error.reason], cause: error });
  if (error instanceof TaskError) return mapTaskError(error);
  return mapProjectError(error);
}
