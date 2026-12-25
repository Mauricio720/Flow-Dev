import "server-only";
import { listComprehensionExamples, readComprehensionExample } from "@flow-dev/api/server";
import { notFound, redirect } from "next/navigation";
import { getAuthSession } from "@/lib/auth/session";

const SIMULATION_BASE_ID = "rule-code-standards";

async function requireDeveloper() {
  if (process.env.NODE_ENV === "production") notFound();
  if (!(await getAuthSession())) redirect("/login");
}

export async function loadExampleList() {
  await requireDeveloper();
  return listComprehensionExamples();
}

export async function loadExample(id: string) {
  await requireDeveloper();
  return await readComprehensionExample(id) ?? notFound();
}

export async function loadSimulationBase() {
  await requireDeveloper();
  return readComprehensionExample(SIMULATION_BASE_ID);
}
