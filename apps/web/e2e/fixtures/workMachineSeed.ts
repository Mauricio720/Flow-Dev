import type { Sql } from "postgres";

export class WorkMachineSeed {
  constructor(private readonly sql: Sql) {}

  async ownedBy(taskId: string, hostId: string) {
    await this.sql`insert into task_machines (task_id, host_id) values (${taskId}, ${hostId})`;
  }
}
