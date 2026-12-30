import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const RUNNER_SEGMENTS = ["..", "..", "..", "..", "resources", "heavy-command", "run.mjs"];

export function codexHeavyCommandGuidance() {
  const runner = `'${process.execPath}' '${join(dirname(fileURLToPath(import.meta.url)), ...RUNNER_SEGMENTS)}' --`;
  return [
    "Esta máquina divide a memória entre várias sessões, por isso os comandos pesados passam por uma fila.",
    `Prefixe todo comando de teste, typecheck, lint ou build com: ${runner}`,
    `Exemplo: ${runner} pnpm typecheck`,
    "O prefixo espera a vez, roda o comando e devolve a mesma saída e o mesmo código de saída. Se ele avisar que está esperando, aguarde; não rode o comando sem o prefixo.",
  ].join("\n");
}
