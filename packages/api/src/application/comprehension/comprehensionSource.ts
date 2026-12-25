import type { SessionPrincipal } from "../../context";

export type SourceFile = { path: string; text: string };
export type UnreadReference = { path: string; reason: string };
export type Relation = { direction: "cites" | "cited_by"; ref: string; type: string; title: string; path: string; line: number };
export type SourceBundle = { title: string; profile: string; files: SourceFile[]; unread: UnreadReference[]; relations: Relation[]; blocked: "too_large" | "empty" | "not_text" | null };
export type ComprehensionSource = { type: string; resolve(actor: SessionPrincipal, input: { projectId: string; ref: string }): Promise<SourceBundle> };
export type ComprehensionProfile = { id: string; roles: { id: string; label: string }[]; reading: string; teaching: string; questions: string[]; reportsState: boolean };
