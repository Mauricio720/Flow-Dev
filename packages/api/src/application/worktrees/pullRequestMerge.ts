export type PullRequestComparisonInput = { checkoutRoot: string; path: string; repository: string; baseBranch: string; numbers: number[]; deadline: number };
export type PullRequestComparison = { compared: { number: number; files: string[] }[]; complete: boolean };

export interface PullRequestMerge {
  conflictingFiles(input: PullRequestComparisonInput): Promise<PullRequestComparison>;
}
