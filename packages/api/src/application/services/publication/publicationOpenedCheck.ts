import type { WorkBaseService } from "../worktrees/workBaseService";

export class PublicationOpenedCheck {
  constructor(private readonly base: Pick<WorkBaseService, "check">, private readonly log: (error: unknown) => void) {}

  async check(input: { taskId: string; projectId: string; publicationId: string; baseBranch: string }) {
    try {
      return await this.base.check({ ...input, moment: "opened" });
    } catch (error) {
      this.log(error);
      return null;
    }
  }
}
