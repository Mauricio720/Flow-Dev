---
title: "Revisão de conformidade 004: Motor de compreensão"
type: backend
complexity: low
verdict: APROVADO
lotes: 0
---

# Revisão de conformidade 004: Motor de compreensão

> **Data:** 2026-12-25 · **Escopo:** correções da review-003 e tudo o que elas tocaram, sobre a feature inteira não commitada · **Intervalo:** `84bc268` (main) até a árvore de trabalho
> **Spec:** `spec.md` e `contrato.md` · **Registro conferido:** `reviews/correcoes-003.md`
> **Regras lidas:** `AGENTS.md`, `apps/web/AGENTS.md`, `.agents/rules/code-standards.md`, `.agents/rules/e2e-testing.md`, restrições globais de `_tasks.md`, skill `software-testing`

## Veredito: APROVADO

Os quatro achados da review-003 estão resolvidos, sem regressão nos casos das rodadas anteriores. Todas as verificações passaram e nenhum achado ficou aberto.

| Bloqueante | Importante | Menor | Depende de você |
|---|---|---|---|
| 0 | 0 | 0 | 2 |

"Sonda" indica um script temporário, já apagado, que chamou as funções reais do projeto com a entrada descrita.

## Correções da review-003

| Achado | Resultado | Evidência |
|---|---|---|
| I-1 | ✅ corrigido | Sonda com 33 textos inseguros, na cena e na finalidade, incluindo todos os das rodadas anteriores: só `AGENTS.md…` passa (ver "Limites conhecidos"). "1.5 metros", "3.000 barcos" e "(dia/noite)" são aceitos |
| M-1 | ✅ corrigido | Sonda com 28 textos: contrações, "nenhum/nenhuma" e linhas separadas com o resultado certo |
| M-2 | ✅ corrigido | O caso agora é `MC V-03l`; a busca por `MC V-03i` no arquivo não tem saída |
| M-3 | ✅ corrigido | `relatorio.md:62` com "Fora" 1 e "Gerações" 2; linha 136 com "seis dos nove" |

As correções mudaram só `checkScene.ts`, `normalizeState.ts`, três arquivos de teste e o `relatorio.md`.

## Verificação executada

| Comando | Saída | Resultado |
|---|---|---|
| `pnpm --dir packages/api typecheck` | 0 | sem erros |
| `pnpm --dir apps/web typecheck` | 0 | sem erros |
| Unitários da API: `vitest run` em `src/application/{comprehension,services/comprehension,services/skill-human}`, `src/infra/comprehension` e nos três testes alterados de `src/infra/agents` | 0 | 31 arquivos, 191 testes |
| Integração: `vitest run --config vitest.integration.config.ts test/comprehension- test/skill-human-` | 0 | 28 arquivos, 130 testes |
| E2E: `e2e/skill-human.spec.ts`, único fluxo que passa pelo código corrigido | 0 | 1 passou, sem repetição |

**Aproveitados da review-003**, porque nenhum arquivo do web mudou depois dela:
- lint do web: 0 erros, com 1 aviso antigo em `useConversationScroll.ts:10`;
- testes do web: 25 arquivos, 107 testes;
- `comprehension-examples` e `comprehension-controls`: 12 e2e passaram.

`pnpm build` passou na review-001, e as correções não mudaram rotas nem configuração. `packages/api` não tem script de lint. A suíte completa fica para a Regressão, e o e2e completo não foi rodado, como pedido.

## Conformidade com a spec

Os itens fora desta tabela mantêm o ✅ das revisões anteriores: as correções não os alteraram e os testes deles continuam passando.

| Item | Status | Evidência |
|---|---|---|
| REQ-004, regra 7.2 | ✅ | `normalizeState.test.ts`; sonda |
| REQ-051, regra 7.4, NFR-05 | ✅ | `checkScene.test.ts`; sonda |
| REQ-062, REQ-063 | ✅ | `examples.test.ts`: os nove exemplos passam de novo pelas conferências |
| §24 | ✅ | Tarefas 01 a 10 `completed`; casos atribuídos presentes; relatório acertado |

**Limites conhecidos, que não são achados.** A conferência da cena reconhece caminhos pela forma do texto, então sobram casos raros. Um nome de arquivo seguido de reticências (`AGENTS.md…`) passa. Números com ponto colados à unidade ("3.5cm") são recusados, o que descarta a ilustração e registra o motivo nos limites da leitura. O primeiro só levaria à imagem um nome de arquivo, nunca conteúdo nem segredo.

## Regras do projeto

| Regra | Status | Evidência |
|---|---|---|
| Arquivo `.ts` até 100 linhas | ✅ | Todo o código cumpre. Dois testes passam (`verifyComposition.test.ts`, 106, e `skill-human-instruction-scope.test.ts`, 209), como outros testes já existentes na main |
| Função até 30 linhas | ✅ | Arquivos corrigidos lidos por inteiro |
| Sem comentários, sem dependência nova, sem `db:migrate` | ✅ | Varredura do diff |
| `comprehension` não conhece `skill-human` | ✅ | Nenhum import |
| Prefixo `MC` com o ID do caso | ✅ | Casos atribuídos identificados |

## Achados

Nenhum.

## O que depende de você

1. **Rodar uma composição real pelo Codex** (aberto desde a review-001). O esquema está no limite de 10 níveis e só foi usado com Claude. Opções: gerar um exemplo com `--provider codex`, ou aceitar o risco. **Recomendo gerar um**, porque o Codex pode ser escolhido em Configurações.
2. **Selo "não informado" nos achados de uma revisão** (aberto desde a review-001). Opções: manter, ou esconder o selo e a situação quando nenhum caso a tiver. **Recomendo esconder**: repetido em todos os casos, ele não informa nada.

## Falhas preexistentes

- `agentSettingsService.test.ts`, "V-07a": segundo o `relatorio.md`, falha desde a Issue #56. Mantém a classificação da review-001; não rodei, por estar fora do escopo pedido. A Regressão deve encontrá-la.

## Divergências entre o registro de correções e a evidência

Nenhuma. As contagens e os comandos do registro conferem.

## Prompt de correção

Nada a corrigir.
