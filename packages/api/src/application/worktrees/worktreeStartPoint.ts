export type WorktreeStartPoint =
  | { kind: "remote"; baseBranch: string; sha: string }
  | { kind: "local"; baseBranch: string; reason: "ahead" | "diverged" | "missing" | "unavailable" };

export interface WorktreeStartPointReader {
  read(input: { checkoutRoot: string; repository: string }): Promise<WorktreeStartPoint | null>;
}
