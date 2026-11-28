export interface DirectExecutionFinishDao {
  finishedSessionIds(hostId: string): Promise<string[]>;
}
