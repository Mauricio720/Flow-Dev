export interface SessionChainDao {
  accountsLeftBy(sessionId: string): Promise<(string | null)[]>;
  idsFromRoot(sessionId: string): Promise<string[]>;
}
