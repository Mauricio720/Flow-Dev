export interface ReviewAutoFixDao {
  caveatRounds(cycleId: string): Promise<number>;
  requestFix(input: { cycleId: string; revision: number; by: string; at: Date }): Promise<boolean>;
}
