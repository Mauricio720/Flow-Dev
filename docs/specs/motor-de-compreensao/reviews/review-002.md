---
title: "Revisão de conformidade 002: Motor de compreensão"
type: backend
complexity: high
verdict: REPROVADO
lotes: 4
---

# Revisão de conformidade 002: Motor de compreensão

> **Data:** 2026-12-25 · **Escopo:** correções da review-001 e tudo o que elas tocaram, sobre a feature inteira não commitada · **Intervalo:** `84bc268` (main) até a árvore de trabalho
> **Spec:** `spec.md` e `contrato.md` · **Registro conferido:** `reviews/correcoes-001.md`
> **Regras lidas:** `AGENTS.md`, `apps/web/AGENTS.md`, `.agents/rules/code-standards.md`, `.agents/rules/e2e-testing.md`, restrições globais de `_tasks.md`, skill `software-testing`

## Veredito: REPROVADO

Dos 22 achados da review-001, 14 estão resolvidos e 8 continuam abertos em parte. Um teste unitário falha: o exemplo versionado `skill-flow-pull-request` tem 4 perguntas de prioridade 1 e o contrato permite 3. Além disso, várias conferências foram corrigidas só para os textos citados na revisão anterior e falham com variações próximas. Uma correção também criou um desvio novo: abrir um `AGENTS.md` agora traz o `.claude/CLAUDE.md`.

| Bloqueante | Importante | Menor | Depende de você |
|---|---|---|---|
| 1 | 7 | 5 | 2 |

"Sonda" indica um script temporário, já apagado, que chamou as funções reais do projeto com a entrada descrita.

## Correções da review-001

| Achado | Resultado | Evidência |
|---|---|---|
| B-1 | ✅ corrigido | Testes de vazio, binário, grande e import binário; sonda com arquivo grande sozinho → `too_large` |
| B-2 | ✅ corrigido | `skill-human-instruction-scope.test.ts:115`; `fsGuideFolderReader.ts:29` |
| B-3 | 🟡 em parte | Os cinco textos citados são recusados; outros formatos passam (I-3) |
| B-4 | 🟡 em parte | Os casos citados passam; decimal começado em zero erra (I-6) |
| B-5 | ✅ corrigido | V-01h, V-01i, V-03g e V-10b existem e passam |
| I-1 | 🟡 em parte | Ordem correta; import aninhado errado (I-2) e nome diferente incluído (I-1) |
| I-2 | 🟡 em parte | Limites aplicados; pergunta essencial malformada ainda some (I-4); exemplo reprovado (B-1) |
| I-3 | ✅ corrigido | Sonda: seção inválida entra como `shape`; nona seção malformada não lança erro |
| I-4 | ✅ corrigido no código | Sonda nos exemplos: os cinco painéis têm o resultado certo; falta fixá-los em teste (M-2) |
| I-5 | 🟡 em parte | "Falta" e "não passou" corretos; outras negações erram (I-5) |
| I-6 | ✅ corrigido | `comprehension-example-command.test.ts`, escolha explícita e combinação inválida |
| I-7 | 🟡 em parte | Texto esmaecido com 7,64:1 no claro e sem opacidade; traço ainda abaixo do mínimo (M-1) |
| I-8 | ✅ corrigido | Legenda, detalhe e lista estreita nomeiam o significado, com testes |
| I-9 | ✅ corrigido | O teste resolve `$ref`, confere todos os objetos e mede 10; contagem escrita no contrato §4 |
| I-10 | 🟡 em parte | Ligações inválidas e escopo completos; limites e conversão ainda incompletos (I-7) |
| M-1, M-2, M-3, M-5, M-6, M-7 | ✅ corrigidos | Conferências repetidas com o resultado esperado |
| M-4 | 🟡 em parte | Todos os IDs aparecem, mas alguns nomeiam o caso errado (M-4) |

## Verificação executada

Tudo rodou depois da última mudança de código.

| Comando | Saída | Resultado |
|---|---|---|
| `pnpm --dir packages/api typecheck` | 0 | sem erros |
| `pnpm --dir apps/web typecheck` | 0 | sem erros |
| `pnpm --dir apps/web lint` | 0 | 0 erros; 1 aviso antigo em `useConversationScroll.ts:10` |
| Unitários da API: `vitest run` em `src/application/{comprehension,services/comprehension,services/skill-human}`, `src/infra/comprehension` e nos três testes alterados de `src/infra/agents` | **1** | **1 falhou**, 139 passaram; falha em `examples.test.ts:36`, exemplo `skill-flow-pull-request` |
| Integração: `vitest run --config vitest.integration.config.ts test/comprehension- test/skill-human-` | 0 | 28 arquivos, 128 testes |
| Web: `vitest run src/features/comprehension src/features/comprehension-examples src/features/skill-human` | 0 | 25 arquivos, 106 testes |

**Não rodados nesta revisão:**
- **E2E:** o pedido os deixa para depois que os outros testes passarem, e um unitário falha. O registro de correções diz que os 13 passaram após a última mudança web; não confirmei. Eles devem rodar no fim das próximas correções, que mudam a tela de novo.
- **`pnpm build`:** passou na review-001, e as correções não mudaram rotas nem configuração.
- **Suíte completa:** fica para a Regressão.

## Conformidade com a spec

Os itens fora desta tabela mantêm o ✅ da review-001: as correções não os alteraram e os testes deles continuam passando.

| Item | Status | Evidência |
|---|---|---|
| REQ-002, B-01, §16 "Montar a fonte" | 🔀 | Entra instrução de outro nome (I-1); import aninhado na pasta errada (I-2) |
| REQ-004, regra 7.2 | 🟡 | Negações aceitas como situação positiva (I-5) |
| REQ-005, regra 7.3 | ✅ | `verifyReading.test.ts`, trechos avaliados em conjunto |
| REQ-010, REQ-011 | ✅ | `checkPlan.test.ts`: 6 perguntas, 3 de prioridade 1 |
| REQ-014 | 🟡 | Pergunta essencial malformada não recusa (I-4) |
| REQ-034, DEC-03 | ✅ | `checkShape.test.ts`; sonda |
| REQ-035 | 🟡 | "0,125" prova 125 (I-6) |
| REQ-036 | ✅ | `literalPanes.test.ts`; sonda nos exemplos |
| REQ-051, regra 7.4, NFR-05 | 🟡 | Alguns caminhos ainda passam (I-3) |
| REQ-061 | ✅ | V-10b |
| REQ-062, REQ-063 | 🟡 | Um dos nove exemplos viola o contrato (B-1) |
| REQ-064, §15 | ✅ | Opções `--provider`, `--model` e `--effort` |
| §9: lista do Skill Human como hoje | ✅ | Bloqueios e arquivos ignorados restaurados |
| NFR-03 | ✅ | `max-w-[65ch]` nos três módulos |
| NFR-04, DEC-05 | 🟡 | Significado em texto; traço esmaecido fraco (M-1) |
| §24 | 🟡 | Casos atribuídos ainda parciais (I-7) |

## Regras do projeto

| Regra | Status | Evidência |
|---|---|---|
| Arquivo `.ts` até 100 linhas | ✅ | Varredura do diff: só um teste passa disso |
| Função até 30 linhas | ❌ | `checkShape` (M-3) |
| Sem comentários, sem dependência nova, sem `db:migrate` | ✅ | Varredura do diff |
| Sem números mágicos | ✅ | Esquemas e conferências usam `LIMITS` |
| `comprehension` não conhece `skill-human` | ✅ | Nenhum import |
| Prefixo `MC` com o ID do caso | ❌ | M-4 |

## Achados

### Bloqueantes

#### B-1 — Exemplo versionado viola o limite do contrato e reprova o teste (task_10; origem em I-2 da review-001)
- **Onde:** `packages/api/resources/comprehension-examples/skill-flow-pull-request/content.json` (pergunta `q6` e módulo `m-out`); falha em `packages/api/src/infra/comprehension/examples.test.ts:36`.
- **Contra:** contrato §4 (até 3 perguntas de prioridade 1); REQ-063; §24.
- **Problema:** o plano tem 4 perguntas de prioridade 1. Com o limite aplicado, `q6` sai e o módulo "Exatamente um desfecho por execução" é descartado. O código está certo; o exemplo foi gerado antes do limite valer. Os outros oito exemplos respeitam o limite.
- **Correção esperada:** gerar o exemplo de novo pelo comando. A DEC-06 não permite editar o JSON à mão, e afrouxar o limite contraria o contrato. O `meta.json` registra 1 das 3 gerações permitidas pela premissa 8, então restam 2. Atualizar a linha do exemplo em `relatorio.md:62`.
- **Teste de regressão:** o próprio `examples.test.ts`.
- **Conferência:** `pnpm --dir packages/api exec vitest run src/infra/comprehension/examples.test.ts` passa inteiro.

### Importantes

#### I-1 — Abrir um `AGENTS.md` traz também o `.claude/CLAUDE.md` (task_03 · 03.1)
- **Onde:**
  - `packages/api/src/application/services/skill-human/instructionScope.ts:19`
  - `packages/api/test/skill-human-instruction-scope.test.ts:134-142`, teste que fixa o comportamento errado
- **Contra:** REQ-002 ("as instruções de mesmo nome"); `task_03.md:60` ("Entram as de mesmo nome").
- **Problema:** o filtro aceita `.claude/CLAUDE.md` qualquer que seja o arquivo aberto. Na sonda, com os três arquivos na raiz, abrir `AGENTS.md` traz `.claude/CLAUDE.md` e deixa `CLAUDE.md` de fora. A explicação das instruções de um agente passa a misturar as de outro, e mudar uma marca a outra como "A fonte mudou".
- **Correção esperada:** só o nome do arquivo decide; `.claude/CLAUDE.md` já se chama `CLAUDE.md` e não precisa de exceção.
- **Teste de regressão:** abrir `AGENTS.md` com `CLAUDE.md` e `.claude/CLAUDE.md` ao lado → só `AGENTS.md`. O teste citado passa a abrir `apps/web/src/CLAUDE.md`.
- **Conferência:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/skill-human-instruction-scope.test.ts` passa com o caso novo.

#### I-2 — Imports de um `.claude/CLAUDE.md` aninhado são procurados na pasta errada (task_03 · 03.1; I-1 da review-001)
- **Onde:**
  - `packages/api/src/application/services/skill-human/citedReferences.ts:42`
  - `packages/api/test/skill-human-instruction-scope.test.ts:137` e `:141`, que esperam o import dentro de `.claude`
- **Contra:** §16 ("`.claude/CLAUDE.md` conta como instrução da pasta que contém `.claude`").
- **Problema:** `instructionRoot` só trata o da raiz. Na sonda, `apps/web/.claude/CLAUDE.md` com `@guide.md` procura `apps/web/.claude/guide.md` e lista como não lido, embora `apps/web/guide.md` exista. Na raiz, o mesmo import funciona.
- **Correção esperada:** a mesma regra em qualquer pasta: `X/.claude/CLAUDE.md` resolve a partir de `X`.
- **Teste de regressão:** `apps/web/.claude/CLAUDE.md` com `@guide.md` e `apps/web/guide.md` → o arquivo entra na fonte.
- **Conferência:** a mesma de I-1, com `test/skill-human-bundle.test.ts` no comando.

#### I-3 — Alguns caminhos ainda passam para o pedido de imagem (task_02 · 02.5; B-3 da review-001)
- **Onde:** `packages/api/src/application/comprehension/composition/checkScene.ts:4`.
- **Contra:** REQ-051, regra 7.4, NFR-05, contrato §5 (`unsafe_scene`).
- **Problema:** a sonda aceitou `~/.ssh/config`, `C:\Users\ana\x`, `apps\web\src`, `“apps/web/src”` com aspas curvas, `[apps/web/src]`, `caminho:apps/web/src`, `apps/web/`, `main.py`, `script.sh` e `.env`. No sentido oposto, recusou "dia/noite", "claro/escuro" e "24/7", comuns numa cena.
- **Correção esperada:** recusar esses dez formatos, sem depender do caractere anterior. Duas palavras simples separadas por uma barra, sem extensão nem outro sinal de caminho, são aceitas. `"apps/web"` continua recusado por estar entre aspas.
- **Teste de regressão:** os dez textos recusados e os três aceitos, na cena e na finalidade.
- **Conferência:** `pnpm --dir packages/api exec vitest run src/application/comprehension/composition/checkScene.test.ts src/infra/comprehension/examples.test.ts` passa com os casos novos.
- **Severidade:** cai de Bloqueante para Importante porque os formatos mais comuns já são recusados.

#### I-4 — Pergunta essencial malformada some e a composição é aceita (task_02 · 02.3; I-2 da review-001)
- **Onde:** `packages/api/src/application/comprehension/composition/checkPlan.ts:21`; teste que aceita o erro em `composition/checkPlan.test.ts:12`, que não confere `essentialInvalid`.
- **Contra:** REQ-014; contrato §5 ("Pergunta inválida: [...] sem `why`").
- **Problema:** quando a pergunta falha no formato, o código guarda só o id e não olha a prioridade. Na sonda, uma pergunta de prioridade 1 com `why` vazio saiu do plano, a composição foi aceita e nada apareceu nos limites. Com representação desconhecida ou sem afirmação existente, a recusa funciona.
- **Correção esperada:** pergunta de prioridade 1 inválida por qualquer motivo recusa a composição, citando o texto dela, ou o id quando não houver texto.
- **Teste de regressão:** `why` vazio em pergunta de prioridade 1 → `refused`, pela conferência pública.
- **Conferência:** `pnpm --dir packages/api exec vitest run src/application/comprehension/composition` passa com o caso novo.

#### I-5 — Situação negada ainda vira situação afirmada (task_02 · 02.1; I-5 da review-001)
- **Onde:** `packages/api/src/application/comprehension/reading/normalizeState.ts:23`.
- **Contra:** REQ-004 e regra 7.2.
- **Problema:** a negação só é tratada em `passed` e só colada ao verbo. Na sonda, "não foi aprovado" e "did not pass" mantêm "passou"; "não está concluído", "Não concluído" e "not done" mantêm "feito"; "não falhou" mantém "falhou".
- **Correção esperada:** negação em português ou inglês antes da palavra, com até dois termos no meio, anula a situação em `planned`, `done`, `passed` e `failed`. "Não rodou" continua valendo como `not_run`, e uma ocorrência afirmada no mesmo trecho continua valendo.
- **Teste de regressão:** os seis textos → "não informado"; "Passou. O outro não passou." → `passed`; "não rodou" → `not_run`.
- **Conferência:** `pnpm --dir packages/api exec vitest run src/application/comprehension/reading/normalizeState.test.ts src/infra/comprehension/examples.test.ts` passa com os casos novos.

#### I-6 — "0,125" na fonte prova 125 (task_02 · 02.4; B-4 da review-001)
- **Onde:** `packages/api/src/application/comprehension/composition/checkNumbers.ts:23`.
- **Contra:** REQ-035; contrato §5 ("comparados por valor").
- **Problema:** três dígitos depois do separador são sempre lidos como milhar, mesmo com zero à esquerda. Na sonda, "0,125" e "0.125" aceitam 125 e recusam 0,125. O gráfico certo é descartado e o errado, aceito.
- **Correção esperada:** um primeiro grupo começado em zero indica decimal. "1.234" continua valendo 1234.
- **Teste de regressão:** os dois formatos aceitam 0.125 e recusam 125; "1.234" aceita 1234.
- **Conferência:** `pnpm --dir packages/api exec vitest run src/application/comprehension/composition/checkNumbers.test.ts` passa com os casos novos.
- **Severidade:** cai de Bloqueante para Importante porque resta um caso específico.

#### I-7 — Limites e conversão da v1 seguem com casos sem teste (tasks 01 e 02; I-10 da review-001)
- **Onde**, em `packages/api/src/application/comprehension/`:
  - `contract/modules/interactiveModules.test.ts:26-39`: sem "um acima" para ligações do mapa (41), ligações e cenários da jornada (41 e 6), opções e regras da simulação (7 e 17) e elementos do quadro (9)
  - `contract/modules/readingModules.test.ts:23-28`: sem aspectos (7) em código e comparação
  - `composition/checkShape.test.ts`: sem nona seção com módulos válidos e sem quarto módulo na mesma seção
  - `convertLegacyExperience.test.ts:10` e `:20-34`: a jornada tem `edges: []` e a variante `process` não é conferida (V-06a); sem profundidade `essential` nem comparação sem veredito → `alternatives` (V-06d)
  - `composition/checkShape.test.ts`, "MC V-03d": confere só a coleta de ids, não que o mapa sai inteiro quando um nó cita afirmação inexistente
- **Contra:** "Testes atribuídos" de `task_01.md` e `task_02.md` (V-03d, V-06a, V-06d, V-12b, V-12d); §24.
- **Problema:** mudar um desses limites, perder as ligações na conversão ou trocar a variante não faz teste nenhum falhar. O registro declara os casos cobertos.
- **Correção esperada:** completar os casos com valores tirados da spec e do contrato.
- **Teste de regressão:** os próprios.
- **Conferência:** `pnpm --dir packages/api exec vitest run src/application/comprehension` passa, com um caso no limite e um acima para cada item listado.

### Menores

#### M-1 — Borda esmaecida quase invisível e teste que não a mede (task_06; I-7 da review-001)
- **Onde:**
  - `apps/web/src/features/comprehension/components/modules/MapNode.tsx:7` e `:21`
  - `apps/web/src/features/comprehension/components/modules/JourneyStep.tsx:21`
  - `apps/web/src/features/comprehension/senseTokens.test.ts:49-50`
- **Contra:** NFR-04 (3:1 em traços).
- **Problema:** a borda usa `border-line` sobre `bg-ground`: 1,27:1 no claro e 1,41:1 no escuro. O teste compara `ink-2` duas vezes, com 4,5 e com 3, e por isso nunca mede a borda. O texto está legível, com 7,64:1 no claro.
- **Correção esperada:** borda tracejada em `ink-3`, que dá 5,04:1 no claro e 6,23:1 no escuro, e o teste medindo esse token.
- **Teste de regressão:** o caso esmaecido do V-15a mede o token da borda.
- **Conferência:** `pnpm --dir apps/web exec vitest run src/features/comprehension/senseTokens.test.ts` passa, e `grep -nE "border-dashed border-line" apps/web/src/features/comprehension/components/modules/{MapNode,JourneyStep}.tsx` não tem saída.

#### M-2 — Os cinco painéis dos exemplos não estão fixados em teste (task_02 · 02.4; I-4 da review-001)
- **Onde:** `packages/api/src/infra/comprehension/examples.test.ts`.
- **Contra:** teste de regressão pedido em I-4 da review-001; REQ-036.
- **Problema:** o resultado está certo hoje, mas nenhum teste o protege com dados reais.
- **Correção esperada:** conferir `rule-code-standards` (`m-file` painel 1 e `m-magic` painéis 0 e 1 ilustrativos; `m-blank` painel 0 literal) e `rule-e2e-testing` (`m5` literal).
- **Teste de regressão:** o próprio.
- **Conferência:** `pnpm --dir packages/api exec vitest run src/infra/comprehension/examples.test.ts` passa com o caso novo.

#### M-3 — Função com 33 linhas (task_02 · 02.3)
- **Onde:** `packages/api/src/application/comprehension/composition/checkShape.ts:8-40`.
- **Contra:** `code-standards.md`, "Function and Method Size" (até 30).
- **Problema:** a correção de I-3 somou a leitura da seção, a do módulo e o excedente numa função só.
- **Correção esperada:** separar a conferência do módulo, sem mudar comportamento.
- **Teste de regressão:** não se aplica; `checkShape.test.ts` protege o resultado.
- **Conferência:** `pnpm --dir packages/api exec vitest run src/application/comprehension/composition` passa e nenhuma função do arquivo tem mais de 30 linhas.

#### M-4 — IDs de teste repetidos ou trocados (tasks 01 a 04; M-4 da review-001)
- **Onde**, em `packages/api/`:
  - `src/application/comprehension/composition/checkPlan.test.ts` (`V-05k`), `checkScene.test.ts` (`V-05u`), `checkNumbers.test.ts` (`V-05v`), `verifyComposition.test.ts` (`V-05w`) e `literalPanes.test.ts` (`V-05x`): V-05 é a recuperação de falhas, e `V-05k`, `V-05u` e `V-05v` já existem na integração
  - `src/application/comprehension/reading/normalizeState.test.ts` (`V-04b`) e `verifyReading.test.ts` (`V-04d`): V-04 é ilustração
  - `test/skill-human-instruction-scope.test.ts:34`, `:127` e `:134`: o caso V-01e está como `V-01d`, a ordem das pastas acima também, e outro caso está como `V-01e`
  - `test/comprehension-example-command.test.ts:55`: `V-10f` sem prefixo; `:25` e `:32` usam `MC V-10f` para a escolha do agente
- **Contra:** restrição global de `_tasks.md` (prefixo `MC` antes do ID).
- **Problema:** procurar um ID leva a um teste de outro assunto, e o caso parece coberto quando não está.
- **Correção esperada:** cada ID nomeia o caso da tarefa. Casos extras usam o ID do mesmo assunto (números em `V-03h`, cena em `V-04b`, plano em `V-03a`, painéis em `V-03i`, situação em `V-02a`, força em `V-02h`).
- **Teste de regressão:** não se aplica.
- **Conferência:** `grep -rnE "MC V-05[k-x]" packages/api/src/application/comprehension` sem saída, e `grep -nE 'it\("V-' packages/api/test/comprehension-example-command.test.ts` sem saída.

#### M-5 — Pasta de ferramenta criada na raiz do repositório
- **Onde:** `.impeccable/config.json` e `.impeccable/hook.cache.json`, não rastreados nem ignorados.
- **Contra:** escopo da feature; o projeto já mantém essa configuração em `apps/web/.impeccable/`.
- **Problema:** foi criada às 16:06, durante as correções, e entraria no PR.
- **Correção esperada:** levar a exceção de `StoryboardFrame.tsx` para `apps/web/.impeccable/config.json`, se ainda for necessária, e apagar a pasta da raiz.
- **Teste de regressão:** não se aplica.
- **Conferência:** `git status --short .impeccable` sem saída.

## O que depende de você

1. **Rodar uma composição real pelo Codex** (aberto desde a review-001). Os nove exemplos usaram Claude, e o esquema está no limite de 10 níveis. As opções do comando já existem. Opções: gerar um exemplo com `--provider codex`, ou aceitar o risco. **Recomendo gerar um**, porque o Codex pode ser escolhido em Configurações.
2. **Selo "não informado" nos achados de uma revisão** (aberto desde a review-001). Opções: manter, ou esconder o selo e a situação quando nenhum caso a tiver. **Recomendo esconder**: repetido em todos os casos, ele não informa nada.

A nova geração de B-1 usa a sua assinatura. Enviar o lote 3 autoriza até duas gerações, dentro do teto da premissa 8.

## Falhas preexistentes

- `agentSettingsService.test.ts`, "V-07a": segundo o `relatorio.md`, falha desde a Issue #56. Mantém a classificação da review-001; não rodei, por estar fora do escopo pedido. A Regressão deve encontrá-la.

## Divergências entre o registro de correções e a evidência

- **B-3, B-4, I-1, I-5 e I-7** constam como corrigidos. Os testes citados passam, mas cobrem só os exemplos da review-001.
- **I-1:** o teste novo do `.claude` aninhado fixa os dois comportamentos errados (I-1 e I-2 acima).
- **I-10** consta como corrigido, com "limites" e "conversão" cobertos; faltam os casos de I-7.
- **I-7:** o registro diz que o teste "também impede opacidade nos componentes". `senseTokens.test.ts` não confere isso; a ausência de `opacity` foi confirmada por busca.
- **I-4** consta como bloqueado, mas o código está certo. Só faltam os casos em teste.

## Prompt de correção

| Lote | Tipo | Complexidade | Achados | Tarefas | Depende de |
|---|---|---|---|---|---|
| 1 — Conferências da leitura e da composição | backend | high | I-3, I-4, I-5, I-6, M-3 | 02 | — |
| 2 — Fonte das instruções | backend | medium | I-1, I-2 | 03 | — |
| 3 — Exemplo reprovado e testes que faltam | test | medium | B-1, I-7, M-2, M-4 | 01, 02, 03, 04, 10 | 1, 2 |
| 4 — Borda esmaecida e pasta de ferramenta | frontend | low | M-1, M-5 | 06 | 3 |

**Podem rodar em paralelo:** 1 e 2. O lote 4 fica por último porque termina com os e2e.

### Lote 1 — Conferências da leitura e da composição · backend · high

> Corrija I-3, I-4, I-5, I-6 e M-3 de `docs/specs/motor-de-compreensao/reviews/review-002.md`, nessa ordem. Leia antes as regras 7.2 a 7.4 da `spec.md` e a seção 5 do `contrato.md`, na mesma pasta. Os arquivos ficam em `packages/api/src/application/comprehension/`.
> 1. **I-3**, `composition/checkScene.ts`: recusar os dez formatos listados no achado; aceitar "dia/noite", "claro/escuro" e "24/7".
> 2. **I-4**, `composition/checkPlan.ts`: pergunta de prioridade 1 malformada recusa a composição.
> 3. **I-5**, `reading/normalizeState.ts`: negação em todas as situações, com termos no meio e em inglês.
> 4. **I-6**, `composition/checkNumbers.ts`: "0,125" vale 0,125.
> 5. **M-3**, `composition/checkShape.ts`: dividir a função, sem mudar comportamento.
>
> **Restrições:** trate a regra, não só os textos citados: acrescente ao menos uma variação sua por achado. Escreva o teste que falha antes de cada correção. Siga `.agents/rules/code-standards.md`. Não altere os exemplos versionados. Sem suíte completa nem e2e.
> **Verificação:** `pnpm --dir packages/api exec vitest run src/application/comprehension src/application/services/comprehension src/infra/comprehension` (só `skill-flow-pull-request` pode falhar, até o lote 3) · `pnpm --dir packages/api typecheck`.
> Registre cada correção em `docs/specs/motor-de-compreensao/reviews/correcoes-002.md`.

### Lote 2 — Fonte das instruções · backend · medium

> Corrija I-1 e I-2 de `docs/specs/motor-de-compreensao/reviews/review-002.md`. Leia antes a §16 de `spec.md` e as linhas 60 e 61 de `task_03.md`, na mesma pasta da spec. Os arquivos ficam em `packages/api/src/application/services/skill-human/`.
> 1. **I-1**, `instructionScope.ts`: só entram instruções com o mesmo nome da aberta.
> 2. **I-2**, `citedReferences.ts`: imports de `X/.claude/CLAUDE.md` são resolvidos a partir de `X`, em qualquer nível.
> 3. Corrija o teste das linhas 134 a 142 de `packages/api/test/skill-human-instruction-scope.test.ts`, que fixa os dois erros.
>
> **Restrições:** não mude skills, rules nem as relações existentes. Siga `.agents/rules/code-standards.md`. Não rode `db:migrate`, suíte completa nem e2e.
> **Verificação:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/skill-human-` · `pnpm --dir packages/api exec vitest run src/application/services/skill-human` · `pnpm --dir packages/api typecheck`.
> Registre cada correção em `docs/specs/motor-de-compreensao/reviews/correcoes-002.md`.

### Lote 3 — Exemplo reprovado e testes que faltam · test · medium

> Depois dos lotes 1 e 2, corrija I-7, M-2, M-4 e B-1 de `docs/specs/motor-de-compreensao/reviews/review-002.md`, nessa ordem. Os textos dos casos estão em "Testes atribuídos" de `task_01.md` a `task_04.md`, na pasta da spec.
> 1. **I-7**: completar os casos de limite, de conversão e o V-03d listados no achado.
> 2. **M-2**, `packages/api/src/infra/comprehension/examples.test.ts`: fixar os cinco painéis.
> 3. **M-4**: corrigir os IDs listados, sem mudar asserções.
> 4. **B-1**: rodar `pnpm --dir packages/api comprehension:example --id skill-flow-pull-request`, no máximo duas vezes, e atualizar a linha do exemplo em `relatorio.md`. Se as duas falharem, pare e relate.
>
> **Restrições:** este lote autoriza só essas duas gerações. Nunca edite o JSON de um exemplo à mão nem afrouxe o limite. Valores esperados saem da spec. Se um teste novo revelar defeito, corrija o código, não o teste. Não aumente `testTimeout` nem defina `TEST_DATABASE_URL`.
> **Verificação:** `pnpm --dir packages/api exec vitest run src/application/comprehension src/application/services/comprehension src/infra/comprehension` sem nenhuma falha · `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/comprehension- test/skill-human-` · `pnpm --dir packages/api typecheck`.
> Registre cada correção em `docs/specs/motor-de-compreensao/reviews/correcoes-002.md`.

### Lote 4 — Borda esmaecida e pasta de ferramenta · frontend · low

> Depois do lote 3, corrija M-1 e M-5 de `docs/specs/motor-de-compreensao/reviews/review-002.md`. Leia antes `apps/web/AGENTS.md` e `apps/web/DESIGN.md`.
> 1. **M-1**, `MapNode.tsx` e `JourneyStep.tsx`, em `apps/web/src/features/comprehension/components/modules/`: borda esmaecida em `ink-3`; `senseTokens.test.ts` mede o token da borda.
> 2. **M-5**: levar a exceção para `apps/web/.impeccable/config.json`, se ainda for necessária, e apagar `.impeccable/` da raiz.
>
> **Restrições:** nenhuma cor nova e nenhuma opacidade. Sem dependência nova.
> **Verificação:** `pnpm --dir apps/web exec vitest run src/features/comprehension src/features/comprehension-examples` · `pnpm --dir apps/web typecheck` · `pnpm --dir apps/web lint`. Por último, sozinhos: `pnpm --dir apps/web e2e:prepare` e `pnpm --dir apps/web test:e2e e2e/skill-human.spec.ts e2e/comprehension-examples.spec.ts e2e/comprehension-controls.spec.ts`.
> Registre cada correção em `docs/specs/motor-de-compreensao/reviews/correcoes-002.md`.
