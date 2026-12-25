---
title: "Revisão de conformidade 003: Motor de compreensão"
type: backend
complexity: high
verdict: REPROVADO
lotes: 2
---

# Revisão de conformidade 003: Motor de compreensão

> **Data:** 2026-12-25 · **Escopo:** correções da review-002 e tudo o que elas tocaram, sobre a feature inteira não commitada · **Intervalo:** `84bc268` (main) até a árvore de trabalho
> **Spec:** `spec.md` e `contrato.md` · **Registro conferido:** `reviews/correcoes-002.md`
> **Regras lidas:** `AGENTS.md`, `apps/web/AGENTS.md`, `.agents/rules/code-standards.md`, `.agents/rules/e2e-testing.md`, restrições globais de `_tasks.md`, skill `software-testing`

## Veredito: REPROVADO

Falta pouco. Dos 13 achados da review-002, 10 estão resolvidos, e todas as verificações passaram, inclusive os 13 e2e. O que impede a aprovação é uma regressão: a nova conferência da cena deixou de recusar nome de arquivo no fim de uma frase, como em "Abra o AGENTS.md.", que a versão anterior recusava. Os outros três achados são menores.

| Bloqueante | Importante | Menor | Depende de você |
|---|---|---|---|
| 0 | 1 | 3 | 2 |

"Sonda" indica um script temporário, já apagado, que chamou as funções reais do projeto com a entrada descrita.

## Correções da review-002

| Achado | Resultado | Evidência |
|---|---|---|
| B-1 | ✅ corrigido | Exemplo gerado de novo: 4 perguntas, 2 de prioridade 1, nenhum descarte; `examples.test.ts` passa |
| I-1 | ✅ corrigido | Sonda com os três arquivos na raiz: abrir `AGENTS.md` traz só ele |
| I-2 | ✅ corrigido | Sonda: `apps/web/.claude/CLAUDE.md` importa `apps/web/guide.md` |
| I-3 | 🟡 em parte | Os dez formatos são recusados e as três frases, aceitas; surgiu uma regressão (I-1) |
| I-4 | ✅ corrigido | `verifyComposition.test.ts:52`; `checkPlan.ts:39-44` |
| I-5 | 🟡 em parte | Os seis textos citados estão certos; restam variações (M-1) |
| I-6 | ✅ corrigido | Sonda com doze valores, todos certos |
| I-7 | ✅ corrigido | Todos os limites, as ligações, a variante, `alternatives`, `essential` e o V-03d têm caso |
| M-1 | ✅ corrigido | Borda em `ink-3`, medida no teste; a classe final gerada não traz `border-line` |
| M-2 | ✅ corrigido | `examples.test.ts`, "MC V-03i" |
| M-3 | ✅ corrigido | `checkShape.ts`: maior função com 14 linhas |
| M-4 | 🟡 em parte | Conferências sem saída; restou um ID trocado (M-2) |
| M-5 | ✅ corrigido | Pasta da raiz apagada; exceção em `apps/web/.impeccable/config.json` |

## Verificação executada

Tudo rodou nesta revisão, depois da última mudança de código.

| Comando | Saída | Resultado |
|---|---|---|
| `pnpm --dir packages/api typecheck` | 0 | sem erros |
| `pnpm --dir apps/web typecheck` | 0 | sem erros |
| `pnpm --dir apps/web lint` | 0 | 0 erros; 1 aviso antigo em `useConversationScroll.ts:10` |
| Unitários da API: `vitest run` em `src/application/{comprehension,services/comprehension,services/skill-human}`, `src/infra/comprehension` e nos três testes alterados de `src/infra/agents` | 0 | 31 arquivos, 173 testes |
| Integração: `vitest run --config vitest.integration.config.ts test/comprehension- test/skill-human-` | 0 | 28 arquivos, 130 testes |
| Web: `vitest run src/features/comprehension src/features/comprehension-examples src/features/skill-human` | 0 | 25 arquivos, 107 testes |
| `pnpm --dir apps/web e2e:prepare` | 0 | banco e2e recriado |
| E2E: `skill-human`, `comprehension-examples` e `comprehension-controls`, num só comando | 0 | 13 passaram, nenhum repetido |

`pnpm build` passou na review-001; as correções não mudaram rotas nem configuração. A suíte completa fica para a Regressão, e o e2e completo não foi rodado, como pedido.

## Conformidade com a spec

Os itens fora desta tabela mantêm o ✅ das revisões anteriores: as correções não os alteraram e os testes deles continuam passando.

| Item | Status | Evidência |
|---|---|---|
| REQ-002, B-01, §16 "Montar a fonte" | ✅ | `skill-human-instruction-scope.test.ts`; sonda |
| REQ-004, regra 7.2 | 🟡 | Resta a negação por contração e por "nenhum" (M-1) |
| REQ-010, REQ-011, REQ-014 | ✅ | `checkPlan.test.ts`, `verifyComposition.test.ts` |
| REQ-035 | ✅ | `checkNumbers.test.ts`; sonda |
| REQ-051, regra 7.4, NFR-05 | 🟡 | Nome de arquivo no fim da frase passa (I-1) |
| REQ-062, REQ-063 | ✅ | Os nove exemplos passam de novo pelas conferências |
| NFR-04, DEC-05 | ✅ | Texto esmaecido 7,64:1 e borda 5,04:1 no claro; 6,23:1 na borda no escuro |
| §24 | 🟡 | Casos atribuídos presentes; contagens do relatório erradas (M-3) |

## Regras do projeto

| Regra | Status | Evidência |
|---|---|---|
| Arquivo `.ts` até 100 linhas | ✅ | Só dois arquivos de teste passam disso |
| Função até 30 linhas | ✅ | `checkPlan` tem exatamente 30 |
| Sem comentários, sem dependência nova, sem `db:migrate` | ✅ | Varredura do diff |
| `comprehension` não conhece `skill-human` | ✅ | Nenhum import |
| Prefixo `MC` com o ID do caso | 🟡 | M-2 |

## Achados

### Importantes

#### I-1 — Nome de arquivo no fim da frase voltou a passar para o pedido de imagem (task_02 · 02.5; regressão da correção de I-3)
- **Onde:** `packages/api/src/application/comprehension/composition/checkScene.ts:5` (`FILE_NAME`) e `:19-22`.
- **Contra:** REQ-051, regra 7.4, NFR-05, contrato §5 (`unsafe_scene`).
- **Problema:** a expressão nova exige um único ponto no nome e não aceita ponto final depois dele.
  - **Passam:** "Abra o AGENTS.md.", "leia main.py.", `foo.test.ts`, `next.config.js` e `.env.local`. A expressão anterior recusava `AGENTS.md.`, `foo.test.ts` e `next.config.js`. `/etc` também passa.
  - **São recusados sem motivo:** "1.5 metros de altura", "3.000 barcos" e "A luz (dia/noite) muda". Os dois primeiros eram aceitos antes, e cada recusa descarta a ilustração inteira.
- **Correção esperada:** reconhecer nome de arquivo com um ou mais pontos, seguido ou não de pontuação. Número com separador não é nome de arquivo. Os sinais em volta de "dia/noite" não contam, exceto as aspas, que continuam tornando `"apps/web"` um caminho. Caminho absoluto de um só nível é recusado.
- **Teste de regressão:** os seis textos recusados e os três aceitos, na cena e na finalidade, sem perder os casos atuais.
- **Conferência:** `pnpm --dir packages/api exec vitest run src/application/comprehension/composition/checkScene.test.ts src/infra/comprehension/examples.test.ts` passa com os casos novos.

### Menores

#### M-1 — Restam duas negações e uma perda de situação válida (task_02 · 02.1; I-5 da review-002)
- **Onde:** `packages/api/src/application/comprehension/reading/normalizeState.ts:30`.
- **Contra:** REQ-004 e regra 7.2.
- **Problema:** na sonda, "didn't pass" e "nenhum passou" ainda mantêm "passou". No sentido oposto, `\s+` atravessa a quebra de linha: com "Não rodou" numa linha e "Passou" na seguinte, a situação "passou" é perdida. Os trechos de evidência são unidos por quebra de linha, então um trecho pode anular o outro.
- **Correção esperada:** tratar as contrações com `n't` e "nenhum/nenhuma" como negação, e não deixar a negação atravessar linhas.
- **Teste de regressão:** os dois textos → "não informado"; "Não rodou" e "Passou" em linhas separadas → `passed`.
- **Conferência:** `pnpm --dir packages/api exec vitest run src/application/comprehension/reading/normalizeState.test.ts src/infra/comprehension/examples.test.ts` passa com os casos novos.
- **Severidade:** cai para Menor porque as formas comuns já estão cobertas e o erro exige que a IA também afirme a situação errada.

#### M-2 — Um ID de teste no assunto errado (task_02; M-4 da review-002)
- **Onde:** `packages/api/src/application/comprehension/composition/verifyComposition.test.ts:65`: o caso da ilustração com chave repetida está como `MC V-03i`, que é o do código literal.
- **Contra:** restrição global de `_tasks.md`.
- **Problema:** procurar V-03i leva a um teste de ilustração.
- **Correção esperada:** `MC V-03l`, o caso das ilustrações excedentes.
- **Teste de regressão:** não se aplica.
- **Conferência:** `grep -n "MC V-03i" packages/api/src/application/comprehension/composition/verifyComposition.test.ts` sem saída.

#### M-3 — Contagens do exemplo refeito erradas (task_10)
- **Onde:** `docs/specs/motor-de-compreensao/relatorio.md:62` e `:136`.
- **Contra:** o próprio critério do relatório: "Gerações" conta as vezes em que o comando foi rodado.
- **Problema:** `skill-flow-pull-request` já tinha 1 geração (`task_09.md:108`) e foi gerado de novo, mas a linha ainda diz 1. A linha 136 diz que cinco dos nove precisaram de mais de uma geração; agora são seis. A coluna "Fora" diz 0, mas a afirmação `u05` não aparece em nenhum módulo.
- **Correção esperada:** na linha 62, "Fora" 1 e "Gerações" 2; na linha 136, "seis dos nove".
- **Teste de regressão:** não se aplica.
- **Conferência:** `grep -nE "skill-flow-pull-request.*\| 39 \| 1 \|.*\| 2 \|$|seis dos nove" docs/specs/motor-de-compreensao/relatorio.md` mostra as duas linhas.

## O que depende de você

1. **Rodar uma composição real pelo Codex** (aberto desde a review-001). O esquema está no limite de 10 níveis e só foi usado com Claude. Opções: gerar um exemplo com `--provider codex`, ou aceitar o risco. **Recomendo gerar um**, porque o Codex pode ser escolhido em Configurações.
2. **Selo "não informado" nos achados de uma revisão** (aberto desde a review-001). Opções: manter, ou esconder o selo e a situação quando nenhum caso a tiver. **Recomendo esconder**: repetido em todos os casos, ele não informa nada.

## Falhas preexistentes

- `agentSettingsService.test.ts`, "V-07a": segundo o `relatorio.md`, falha desde a Issue #56. Mantém a classificação da review-001; não rodei, por estar fora do escopo pedido. A Regressão deve encontrá-la.

## Divergências entre o registro de correções e a evidência

- **I-3** consta como corrigido. Os casos pedidos passam, mas a troca da expressão perdeu formatos que a anterior recusava (I-1).
- **B-1** foi corrigido, mas as contagens do relatório não foram acertadas (M-3).

## Prompt de correção

| Lote | Tipo | Complexidade | Achados | Tarefas | Depende de |
|---|---|---|---|---|---|
| 1 — Conferência da cena e da situação | backend | high | I-1, M-1 | 02 | — |
| 2 — ID de teste e relatório | docs | low | M-2, M-3 | 02, 10 | — |

**Podem rodar em paralelo:** 1 e 2.

### Lote 1 — Conferência da cena e da situação · backend · high

> Corrija I-1 e M-1 de `docs/specs/motor-de-compreensao/reviews/review-003.md`, nessa ordem. Leia antes as regras 7.2 e 7.4 da `spec.md`, na mesma pasta. Os arquivos ficam em `packages/api/src/application/comprehension/`.
> 1. **I-1**, `composition/checkScene.ts`: recusar nome de arquivo com vários pontos ou seguido de ponto final, e caminho absoluto de um nível; aceitar números com separador e "(dia/noite)".
> 2. **M-1**, `reading/normalizeState.ts`: contrações com `n't` e "nenhum/nenhuma" negam; a negação não atravessa linhas.
>
> **Restrições:** escreva primeiro os testes que falham. Antes de trocar uma expressão, confira que tudo o que a atual recusa ou aceita corretamente continua igual: a regressão desta rodada veio daí. Não apague casos dos testes atuais. Não altere os exemplos versionados. Siga `.agents/rules/code-standards.md`. Sem suíte completa.
> **Verificação:** `pnpm --dir packages/api exec vitest run src/application/comprehension src/application/services/comprehension src/infra/comprehension` · `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/comprehension-` · `pnpm --dir packages/api typecheck`. Por último, sozinho: `pnpm --dir apps/web e2e:prepare` e `pnpm --dir apps/web test:e2e e2e/skill-human.spec.ts`, único fluxo que passa por essas conferências.
> Registre cada correção em `docs/specs/motor-de-compreensao/reviews/correcoes-003.md`.

### Lote 2 — ID de teste e relatório · docs · low

> Corrija M-2 e M-3 de `docs/specs/motor-de-compreensao/reviews/review-003.md`.
> 1. **M-2**, `packages/api/src/application/comprehension/composition/verifyComposition.test.ts:65`: trocar o ID para `MC V-03l`.
> 2. **M-3**, `docs/specs/motor-de-compreensao/relatorio.md`: "Fora" 1 e "Gerações" 2 na linha 62; "seis dos nove" na linha 136.
>
> **Restrições:** não mude asserções nem outros textos.
> **Verificação:** `pnpm --dir packages/api exec vitest run src/application/comprehension/composition/verifyComposition.test.ts` e o `grep` de cada achado.
> Registre cada correção em `docs/specs/motor-de-compreensao/reviews/correcoes-003.md`.
