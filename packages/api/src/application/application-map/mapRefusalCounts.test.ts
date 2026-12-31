import { expect, it } from "vitest";
import { summarizeMapWrite } from "./mapRefusalCounts";

it("counts fixed refusal codes without recording names or unexpected text", () => {
  const result = summarizeMapWrite(2, [
    { reason: "A entidade de referência Pagamentos não foi encontrada." },
    { reason: "A entidade de referência Privado não foi encontrada." },
    { reason: "Outra pessoa mudou este item durante o pedido." },
    { reason: "O nome deve ter de 1 a 80 caracteres." },
    { reason: "O protocolo deve ter até 40 caracteres." },
    { reason: "novo motivo com segredo" },
  ]);
  expect(result).toEqual({ applied: 2, refused: { entity_reference_missing: 2, conflict: 1, invalid_name: 1, invalid_protocol: 1, other: 1 } });
  expect(JSON.stringify(result)).not.toMatch(/Pagamentos|Privado|segredo/);
  expect(summarizeMapWrite(0, [])).toEqual({ applied: 0, refused: {} });
});
