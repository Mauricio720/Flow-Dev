import { DrizzleLocalCheckoutDao } from "../src/infra/database/dao/projects/drizzleLocalCheckoutDao";
import type { Database } from "../src/infra/database/client";

export const CASA = "casa:ana";
export const NOTEBOOK = "notebook:ana";

export function checkoutsForMachines(database: Database) {
  return { casa: new DrizzleLocalCheckoutDao(database, CASA), notebook: new DrizzleLocalCheckoutDao(database, NOTEBOOK) };
}
