import type { LoggedInAccount, UsageLimitsDao, UsageLimitsRow, UsageLimitsTarget } from "../../../../application/usage-limits/usageLimitsDao";
import type { UsageLimitsView } from "../../../../application/usage-limits/usageLimitsTypes";
import type { Database } from "../../client";
import { readForAccounts, readForOwner, readLoggedInAccounts } from "./usageLimitsReads";
import { upsertFailure, upsertRead } from "./usageLimitsWrites";

export class DrizzleUsageLimitsDao implements UsageLimitsDao {
  constructor(private readonly database: Database) {}
  saveRead(input: UsageLimitsTarget & { limits: UsageLimitsView; at: Date }): Promise<void> {
    return upsertRead(this.database, input);
  }
  saveFailure(input: UsageLimitsTarget & { failure: string; at: Date }): Promise<void> {
    return upsertFailure(this.database, input);
  }
  listForOwner(input: { ownerId: string; hostId: string }): Promise<UsageLimitsRow[]> {
    return readForOwner(this.database, input);
  }
  listForAccounts(input: { accountIds: string[]; hostId: string }): Promise<UsageLimitsRow[]> {
    return readForAccounts(this.database, input);
  }
  listLoggedInAccounts(hostId: string): Promise<LoggedInAccount[]> {
    return readLoggedInAccounts(this.database, hostId);
  }
}
