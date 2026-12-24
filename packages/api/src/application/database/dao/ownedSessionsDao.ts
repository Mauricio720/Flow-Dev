export interface OwnedSessionsDao {
  lostSessionIds(input: { sessionIds: string[]; hostId: string }): Promise<string[]>;
}
