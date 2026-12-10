const quoteForDisplay = (value: string) => `'${value.replace(/'/g, "'\\''")}'`;

export function manualTestScript(steps: string[]) {
  const lines = ["#!/usr/bin/env bash", "set -u"];
  steps.forEach((step, index) => lines.push(...scriptForStep(step, index + 1, steps.length)));
  lines.push("exec bash");
  return `${lines.join("\n")}\n`;
}

function scriptForStep(command: string, index: number, total: number) {
  const label = `Passo ${index} de ${total}: ${command}`;
  const failure = `Falhou no passo ${index} de ${total}: ${command}`;
  return [`printf '%s\\n' ${quoteForDisplay(label)}`, `if ${command}; then`, "  :", "else", `  printf '%s\\n' ${quoteForDisplay(failure)}`, "  exec bash", "fi"];
}
