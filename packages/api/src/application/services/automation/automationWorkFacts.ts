export type AutomationWorkFacts = {
  planningApproved: boolean;
  workClosed: boolean;
  otherMachine: string | null;
  serviceRunning: boolean;
  pullRequestOpened: boolean;
  planProblem: string | null;
  criteria: "approved" | "pending" | "missing";
  reviewerRecorded: boolean;
};
