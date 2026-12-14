import type { ReviewFindingSeverity, ReviewPendingKind } from "./reviewContract";

export const REVIEW_ROUND_LABEL = "Rodada da revisão";
export const REVIEW_FINDINGS_HEADING = "Achados";
export const REVIEW_NO_FINDINGS = "Nenhum achado nesta rodada.";
export const REVIEW_REPORT_LOADING = "Carregando o relatório…";
export const REVIEW_CONTENT_FAILED = "Não foi possível carregar este relatório agora.";
export const REVIEW_FULL_REPORT_LABEL = "Ver relatório completo";
export const REVIEW_SEVERITY_LABEL: Record<ReviewFindingSeverity, string> = { blocking: "Bloqueante", important: "Importante", minor: "Menor" };
export const REVIEW_SEVERITY_ORDER: ReviewFindingSeverity[] = ["blocking", "important", "minor"];
export const REVIEW_PENDING_HEADING: Record<ReviewPendingKind, string> = { operator: "O que depende de você", spec: "Atualizações de spec a discutir" };
export const REVIEW_FINDING_PART_LABEL = { where: "Onde", problem: "Problema", fix: "Correção esperada" } as const;

export const reviewRoundLabel = (round: number) => `Rodada ${round}`;
export const reviewReportTooLarge = (path: string) => `O relatório passou de 1 MB e não pode ser exibido aqui. Ele está em ${path}.`;
export const reviewReportMissing = (path: string) => `O relatório não está disponível. Ele deveria estar em ${path}.`;
