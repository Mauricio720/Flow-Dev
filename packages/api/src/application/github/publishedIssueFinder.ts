import type { IssueReceipt } from "./issueGateway";

export type PublishedIssueSearch = { repositoryId: string; owner: string; name: string; token: string; publisherGithubId: string; title: string; body: string; dispatchedAt: Date };

export interface PublishedIssueFinder {
  find(input: PublishedIssueSearch): Promise<IssueReceipt | null>;
}
