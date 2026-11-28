import { createProductionTerminalController } from "./src/infra/terminalComposition";
const controller = createProductionTerminalController();
const scope = { projectId: "873e714d-3db4-43d0-a98f-39d04b3dbd3e", taskId: "f4af2722-a3d6-41ab-875d-c97ac47f2ccc" };
const actor = { userId: "1996dae4-ff15-4068-bb84-277b77f63b97" };
for (const purpose of [{ kind: "generate_tasks" }, { kind: "generate_tasks", specArtifactId: "e7055cfc-cf92-48f9-9c27-95541c8bc46f" }, { kind: "route" }] as const) {
  const started = Date.now();
  try {
    const result = await controller.preflight(actor, { ...scope, purpose } as never);
    console.log(purpose.kind, "OK", Date.now() - started, "ms", JSON.stringify(result).slice(0, 300));
  } catch (error) {
    console.log(purpose.kind, "FAIL", Date.now() - started, "ms", error instanceof Error ? error.stack : error, (error as { code?: string }).code);
  }
}
process.exit(0);
