---
title: "Revisão de conformidade 001: Motor de compreensão"
type: backend
complexity: critical
verdict: REPROVADO
lotes: 5
---

# Revisão de conformidade 001: Motor de compreensão

> **Data:** 2026-12-25 · **Escopo:** feature inteira, tasks 01 a 10, não commitada · **Intervalo:** `84bc268` (main) até a árvore de trabalho
> **Spec:** `spec.md` e `contrato.md` · **Regras lidas:** `AGENTS.md`, `apps/web/AGENTS.md`, `.agents/rules/code-standards.md`, `.agents/rules/e2e-testing.md`, restrições globais de `_tasks.md`, skills `software-testing`, `layered-backend`, `nextjs-folder-structure`, `e2e-environment`

## Veredito: REPROVADO

As duas etapas, a recuperação de falhas, a conversão das experiências antigas e a tela nova funcionam, e todas as verificações passaram. O problema está nas bordas que os testes não exercitam: duas regressões na lista de instruções, uma conferência de cena que deixa caminhos passarem ao pedido de imagem e uma conferência de números que aceita valores que a fonte não traz.

| Bloqueante | Importante | Menor | Depende de você |
|---|---|---|---|
| 5 | 10 | 7 | 2 |

"Sonda" indica um script temporário, fora do repositório, que chamou as funções reais do projeto com a entrada descrita.

## Verificação executada

| Comando | Saída | Resultado |
|---|---|---|
| `pnpm --dir packages/api typecheck` | 0 | sem erros |
| `pnpm --dir apps/web typecheck` | 0 | sem erros |
| `pnpm --dir apps/web lint` | 0 | 0 erros; 1 aviso antigo em `useConversationScroll.ts:10` |
| Unitários da API: `vitest run` em `src/application/{comprehension,services/comprehension,services/skill-human}`, `src/infra/comprehension` e nos três testes alterados de `src/infra/agents` | 0 | 31 arquivos, 110 testes |
| Integração: `vitest run --config vitest.integration.config.ts test/comprehension- test/skill-human-` | 0 | 28 arquivos, 116 testes |
| Web: `vitest run src/features/comprehension src/features/comprehension-examples src/features/skill-human` | 0 | 25 arquivos, 104 testes |
| `pnpm build` | 0 | rotas `/dev/comprehension` e `/dev/comprehension/[exampleId]` geradas |
| `pnpm --dir apps/web e2e:prepare` | 0 | banco e2e recriado |
| E2E: `skill-human`, `comprehension-examples` e `comprehension-controls`, num só comando | 0 | 13 passaram, nenhum pulado nem repetido |

A suíte completa de cada pacote fica para a Regressão, e o e2e completo não foi rodado, como pedido.

## Conformidade com a spec

| Item | Status | Evidência |
|---|---|---|
| REQ-001, REQ-003 | ✅ | `comprehensionPipeline.test.ts`; `readingSchema.test.ts` |
| REQ-002, B-01, §16 "Montar a fonte" | 🟡 | Raiz e subpasta entram; ordem e `.claude` aninhado errados (I-1) |
| REQ-004, regra 7.2 | 🟡 | Severidade aceita por pedaço de palavra (I-5) |
| REQ-005, regra 7.3 | 🟡 | Marca indevida com dois trechos (M-1) |
| REQ-006 | ✅ | `verifyReading.test.ts:16` |
| REQ-010, REQ-011 | 🟡 | Limites do plano sem efeito (I-2) |
| REQ-012, REQ-013 | ✅ | `verifyComposition.test.ts:52` |
| REQ-014 | 🟡 | Pergunta de prioridade 1 inválida contorna a recusa (I-2) |
| REQ-015, REQ-020 a REQ-023 | ✅ | `ExperienceSections.test.tsx`; `ModuleBody.tsx` trata os onze tipos |
| REQ-024 a REQ-029 | ✅ | Testes de mapa, jornada, simulação, comparação, storyboard e casos; V-14c, V-14d |
| REQ-030, REQ-031 | ✅ | `EvidencePanel.test.tsx`; V-13a |
| REQ-032 | ✅ | V-09c; em nós e módulos recolhidos a marca só surge depois de abri-los |
| REQ-033 | ✅ | `ReadingLimits.test.tsx` (V-09d) |
| REQ-034, DEC-03 | 🟡 | Seção malformada some sem registro (I-3) |
| REQ-035 | ❌ | Valor inexistente é aceito (B-4) |
| REQ-036 | 🟡 | Etiqueta errada em cinco painéis dos exemplos (I-4) |
| REQ-040 a REQ-044, regra 7.5, B-02, B-03, B-09 | ✅ | Integração V-05i a V-05v e V-06e a V-06g; web V-09h a V-09j e V-06h |
| REQ-050, REQ-052, REQ-053 | ✅ | V-04d a V-04h, V-09f, V-09g; chave repetida em M-6 |
| REQ-051, regra 7.4, NFR-05 | ❌ | Caminhos passam pela conferência (B-3) |
| REQ-060 | ✅ | `profiles.test.ts`, `skillHumanProfiles.test.ts` |
| REQ-061 | 🟡 | `comprehensionRegistry.ts:15` recusa; V-10b não existe (B-5) |
| REQ-062, REQ-063, regra 7.6 | ✅ | `loadExamples.test.ts`, `ExampleView.test.tsx`, `examples.test.ts`, V-10l |
| REQ-064, §15 | 🟡 | Faltam `--provider --model --effort` (I-6) |
| B-04, B-05, B-06 | ✅ | `verifyComposition.test.ts`, `checkLinks.test.ts`, `verifyReading.test.ts:22` |
| B-07, B-08, B-10 | ✅ | V-08e, V-14a, V-14e, V-07f, V-08m |
| §9: lista do Skill Human como hoje | ❌ | Bloqueios perdidos e arquivos ignorados fora da lista (B-1, B-2) |
| §9: relações, reuso por conteúdo, vagas, acesso | ✅ | `guideRelations.test.ts`, `comprehension-worker-pool.test.ts`, integração do serviço; falta V-01h (B-5) |
| NFR-01, NFR-02, NFR-06 | ✅ | V-08k; limite de 10 min e duas composições nos testes; V-14e |
| NFR-03 | 🟡 | Largura e rolagem corretas (V-14a); texto corrido sem limite em três módulos (M-5) |
| NFR-04 | 🟡 | Teclado e foco corretos (V-14c); contraste e cor sozinha (I-7, I-8) |
| DEC-01, DEC-02, DEC-04, DEC-06, DEC-07 | ✅ | Código lido; nenhuma dependência nova |
| DEC-05 | 🟡 | Cor de significado sem texto nem ícone (I-8) |
| §14, §19, §20 | ✅ | V-12e, V-12f e V-05v; 0077 fora dos bancos em uso, como previsto |
| §24 | 🟡 | Documentos e relatório presentes; "V-01 a V-15 implementados" não se cumpre (B-5, I-9, I-10) |

## Regras do projeto

| Regra | Status | Evidência |
|---|---|---|
| Arquivo `.ts` até 100 linhas | ✅ | Varredura do diff: nenhum acima |
| Sem comentários | ✅ | Único em `skillHumanScripts.ts:11`, que explica o prazo da consulta |
| Sem números mágicos | ❌ | M-3 |
| Dependência `comprehension` → `skill-human` proibida | ✅ | Nenhum import |
| Prefixo `MC` nos testes | ❌ | M-4 |
| Sem dependência nova, sem `db:migrate` | ✅ | Só um script novo em `packages/api/package.json` |
| Cópias de rules iguais | ✅ | `.agents/rules` e `.claude/rules` idênticas |

## Achados

### Bloqueantes

#### B-1 — Instrução vazia, binária ou grande demais deixou de ser bloqueada (task_03 · 03.1)
- **Onde:**
  - `packages/api/src/application/services/skill-human/instructionBundle.ts:21` (`blocked: files.length ? null : "empty"`)
  - `packages/api/src/application/services/skill-human/instructionBundle.ts:30-33`
  - `packages/api/src/application/services/skill-human/instructionBundle.ts:47-50`
  - `packages/api/src/application/services/skill-human/guideBundle.ts:16`
- **Contra:** §9 ("a lista [...] como hoje"); `docs/specs/skill-human/spec.md:177` ("Arquivo principal acima do limite aparece na lista, sem Gerar").
- **Problema:** o desvio para `instructionBundle` pulou as conferências do arquivo aberto. Na sonda, `AGENTS.md` só com espaços ou com byte nulo volta `blocked: null`, ou seja, com Gerar. Com mais de 200 KB volta `"empty"`; se existir `apps/web/AGENTS.md`, volta `null`, e a experiência é gerada **sem o arquivo aberto**. Um import com byte nulo também entra como texto.
- **Correção esperada:** o arquivo aberto é conferido como antes: `too_large`, `empty` e `not_text`, haja ou não outra instrução. Import com byte nulo vai para "não lidas" como `unreadable`.
- **Teste de regressão:** em `test/skill-human-instruction-scope.test.ts`, os quatro casos (espaços, byte nulo, grande sozinho, grande com `apps/web/AGENTS.md`) e o import binário.
- **Conferência:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/skill-human-instruction-scope.test.ts test/skill-human-bundle.test.ts` passa com os cinco casos novos.

#### B-2 — Instruções da raiz ignoradas pelo git sumiram da lista (task_03 · 03.1)
- **Onde:** `packages/api/src/infra/skill-human/fsGuideFolderReader.ts:26-31`; função que sobrou sem uso em `fsGuideFolderReader.ts:69`.
- **Contra:** §9; `docs/specs/skill-human/spec.md:175` ("As pastas da tabela, na raiz, são lidas mesmo se ignoradas").
- **Problema:** a leitura direta de `AGENTS.md`, `CLAUDE.md` e `.claude/CLAUDE.md` foi removida. Na sonda, com `.claude/` e `CLAUDE.md` no `.gitignore`, só `AGENTS.md` aparece. Quem mantém o `CLAUDE.md` fora do git perde o item e a experiência dele.
- **Correção esperada:** os três caminhos da raiz voltam a ser lidos direto, sem duplicar os que o git lista.
- **Teste de regressão:** em `test/skill-human-discovery.test.ts`, os dois arquivos ignorados aparecem uma vez cada, e `dist/AGENTS.md` ignorado continua fora.
- **Conferência:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/skill-human-discovery.test.ts` passa com o caso novo.

#### B-3 — Caminhos e endereços passam pela conferência da cena (task_02 · 02.5)
- **Onde:** `packages/api/src/application/comprehension/composition/checkScene.ts:4` (`PATH_OR_CODE`).
- **Contra:** REQ-051, regra 7.4, NFR-05, contrato §5 (`unsafe_scene`).
- **Problema:** a expressão só reconhece caminho no início ou depois de espaço, e nunca com `/` inicial. A sonda aceitou `(apps/web/src)`, `"apps/web"`, `/home/ana/projeto/x`, `https://x.com/a` e `AGENTS.md`. Esses textos seguem no pedido ao Codex. No sentido oposto, "dia e/ou noite" é recusado.
- **Correção esperada:** recusar caminho absoluto, relativo, entre aspas ou parênteses, endereço e nome de arquivo com extensão, na cena e na finalidade; aceitar "e/ou".
- **Teste de regressão:** em `checkScene.test.ts`, os cinco textos acima recusados nos dois campos e "dia e/ou noite" aceito.
- **Conferência:** `pnpm --dir packages/api exec vitest run src/application/comprehension/composition/checkScene.test.ts` passa com os casos novos.

#### B-4 — Gráfico com número que a fonte não traz é aceito (task_02 · 02.4)
- **Onde:** `packages/api/src/application/comprehension/composition/checkNumbers.ts:14-19`.
- **Contra:** REQ-035; contrato §5 ("comparados por valor, aceitando `1.234,5` e `1,234.5`").
- **Problema:** a leitura do número também tenta remover todos os separadores. Na sonda, "1,5" prova 15, "99,9%" prova 999 e "1.234,5" prova 12345. E `1,234.5`, que o contrato manda aceitar, não prova 1234.5.
- **Correção esperada:** com os dois separadores, o último é o decimal. Com um só, vale o decimal, ou o milhar quando houver grupos exatos de três dígitos. "1,5" prova só 1.5.
- **Teste de regressão:** em `checkNumbers.test.ts`, os quatro casos acima, os dois formatos do contrato, `1.234.567,8`, e uma soma e um percentual calculados no **total**, hoje sem teste.
- **Conferência:** `pnpm --dir packages/api exec vitest run src/application/comprehension/composition/checkNumbers.test.ts src/infra/comprehension/examples.test.ts` passa com os casos novos.

#### B-5 — Quatro casos atribuídos não têm teste (task_02 · 02.4; task_03 · 03.1 a 03.3)
- **Onde:**
  - V-01h e V-01i: ausentes de `packages/api/test/skill-human-instruction-scope.test.ts`, que termina nos casos de máscara e link simbólico
  - V-03g: ausente de `packages/api/src/application/comprehension/composition/verifyComposition.test.ts`
  - V-10b: ausente; só o registro é testado, em `packages/api/src/application/comprehension/comprehensionRegistry.test.ts:12`
- **Contra:** §24 ("V-01 a V-15 implementados e passando"); "Foco de revisão 2" de `_tasks.md`.
- **Problema:** nada prova que a relação citada em `apps/web/AGENTS.md` não aparece na raiz, que mudar a raiz muda a impressão digital das duas instruções, que mapa e simulação ligada saem juntos, nem que pedir `spec` não grava nada.
- **Correção esperada:** os quatro testes, na fronteira que cada tarefa define (catálogo + pasta git; conferência pública; serviço + Postgres).
- **Teste de regressão:** os próprios quatro.
- **Conferência:** `grep -rnE "MC V-(01h|01i|03g|10b)" packages/api/src packages/api/test` mostra os quatro, e `vitest run` nos arquivos deles passa.

### Importantes

#### I-1 — Pastas acima em ordem invertida e `.claude` aninhado ignorado (task_03 · 03.1)
- **Onde:** `instructionScope.ts:24` (ordem) e `instructionScope.ts:4-7`; `citedReferences.ts:42`, os dois em `packages/api/src/application/services/skill-human/`.
- **Contra:** §16 ("das pastas acima (da mais próxima à raiz)"; "`.claude/CLAUDE.md` conta como instrução da pasta que contém `.claude`").
- **Problema:** ao abrir `a/b/c/AGENTS.md`, a sonda devolve raiz, `a/`, `a/b/`. Quando o limite corta, sai a mais próxima, que é a mais relevante. `apps/web/.claude/CLAUDE.md` não vale para `apps/web/src`, e seus imports são resolvidos dentro de `.claude`.
- **Correção esperada:** ordem da mais próxima à raiz; `.claude` tratado do mesmo modo em qualquer pasta.
- **Teste de regressão:** três níveis acima, na ordem; `.claude/CLAUDE.md` em `apps/web` alcançando `apps/web/src`, com import.
- **Conferência:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/skill-human-instruction-scope.test.ts` passa com os dois casos.

#### I-2 — Limites do plano não valem, e uma pergunta essencial inválida some calada (task_02 · 02.3)
- **Onde:** `composition/checkPlan.ts:14-18`; `composition/verifyComposition.ts:25-29`; teste que consagra o erro em `composition/checkShape.test.ts:16` e `composition/verifyComposition.test.ts:38`, com 13 perguntas (tudo em `packages/api/src/application/comprehension/`).
- **Contra:** REQ-010, REQ-014, REQ-034; contrato §4 (até 6 perguntas, até 3 de prioridade 1) e §5.
- **Problema:** a sonda aceitou 8 perguntas, todas de prioridade 1. Uma pergunta de prioridade 1 com afirmação inexistente é retirada, e a composição é aceita sem recusa nem menção nos limites. A pergunta também cai inteira quando só uma das suas afirmações não existe; o contrato fala em "sem afirmação existente".
- **Correção esperada:** no máximo 6 perguntas e 3 de prioridade 1, ficando as primeiras (mesma regra da premissa 7). Pergunta de prioridade 1 retirada por ser inválida recusa a composição, com o motivo. A pergunta só é inválida se nenhuma afirmação dela existir; as inexistentes saem da lista. Id repetido não substitui a primeira.
- **Teste de regressão:** um caso para cada uma dessas regras, pela conferência pública.
- **Conferência:** `pnpm --dir packages/api exec vitest run src/application/comprehension/composition` passa com os casos novos.

#### I-3 — Seção malformada some sem registro ou derruba a conferência (task_02 · 02.3)
- **Onde:** `packages/api/src/application/comprehension/composition/checkShape.ts:16`, `:21` e `:29`.
- **Contra:** REQ-034 e DEC-03 (descarte visível); contrato §5 (`unknown_unit`).
- **Problema:** na sonda, uma seção com `layout: "grid"` perde os módulos sem aparecer em "Partes que não entraram". Uma nona seção com `modules` que não é lista lança `TypeError`, que vira `provider_failed` em vez de recusa. Módulo com `unitIds` vazio sai como `shape`, não `unknown_unit`.
- **Correção esperada:** módulos de seção inválida entram no relatório com `shape`; nenhum formato lança exceção; elemento sem afirmação sai com `unknown_unit`.
- **Teste de regressão:** os três casos.
- **Conferência:** `pnpm --dir packages/api exec vitest run src/application/comprehension/composition/checkShape.test.ts` passa com os casos novos.

#### I-4 — "Exemplo ilustrativo" aparece no código errado (task_02 · 02.4)
- **Onde:** `packages/api/src/application/comprehension/composition/literalPanes.ts:13-15`.
- **Contra:** REQ-036; contrato §2 ("procurando o trecho na fonte").
- **Problema:** cada linha é procurada sozinha, em qualquer arquivo e ordem, e linha vazia nunca é encontrada. Nos exemplos versionados, `m-file` (painel 1) e `m-magic` (painéis 0 e 1) de `rule-code-standards` não existem como trecho na fonte e passam por literais. Já `m-blank` (painel 0) da mesma rule e `m5` de `rule-e2e-testing` são cópias fiéis com linha em branco e recebem a etiqueta.
- **Correção esperada:** procurar o trecho inteiro, com as linhas seguidas, num único arquivo, ignorando recuo e linhas vazias.
- **Teste de regressão:** linhas reais fora de ordem, linhas de dois arquivos e trecho com linha em branco; e os cinco painéis citados com o resultado certo.
- **Conferência:** `pnpm --dir packages/api exec vitest run src/application/comprehension/composition/literalPanes.test.ts src/infra/comprehension/examples.test.ts` passa com os casos novos.

#### I-5 — Severidade e situação validadas por coincidência de texto (task_02 · 02.1)
- **Onde:** `packages/api/src/application/comprehension/reading/normalizeState.ts:15` e `:22`.
- **Contra:** REQ-004 e regra 7.2.
- **Problema:** na sonda, com o trecho "Falta teste. O caso não passou.", a severidade "Alta" é mantida (está dentro de "F**alta**") e a situação "passou" também.
- **Correção esperada:** severidade por palavra inteira, como já é feito com a situação; situação negada não conta ("não passou" não é "passou").
- **Teste de regressão:** o trecho acima resulta em severidade vazia e situação "não informado".
- **Conferência:** `pnpm --dir packages/api exec vitest run src/application/comprehension/reading/normalizeState.test.ts src/infra/comprehension/examples.test.ts` passa com o caso novo.

#### I-6 — Comando de exemplos sem `--provider --model --effort` (task_04 · 04.4)
- **Onde:** `packages/api/src/cli/comprehensionExample.ts:21-23`.
- **Contra:** §15; P-04, que prevê comparar agentes.
- **Problema:** as três opções da spec não existem: `--provider codex` termina com "Unknown option '--provider'". O desvio não foi registrado.
- **Correção esperada:** as três opções, com o agente padrão quando ausentes e erro claro para combinação inválida, sem chamar a CLI.
- **Teste de regressão:** em `test/comprehension-example-command.test.ts`, com a CLI falsa: a escolha chega ao agente e ao arquivo gravado; combinação inválida não grava nada.
- **Conferência:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/comprehension-example-command.test.ts` passa com os casos novos.

#### I-7 — Texto esmaecido fica ilegível no tema claro (task_06 · 06.2 e 06.3)
- **Onde:** `MapNode.tsx:7`, `JourneyStep.tsx:21` e `MapConnectors.tsx:26`, em `apps/web/src/features/comprehension/components/modules/`.
- **Contra:** NFR-04 (4,5:1 em texto, 3:1 em traços); task 06 ("perde contraste, mas continua legível").
- **Problema:** `opacity-70` leva o texto dos nós e passos fora do destaque a uma razão entre 3,14 e 3,83 no tema claro, e o traço, a menos de 3. As ligações usam `opacity-40`. Os valores foram calculados com os tokens de `globals.css`; no escuro o texto fica acima de 4,8. O V-15a mede só as cores sem opacidade.
- **Correção esperada:** esmaecer sem opacidade no texto, por exemplo com fundo e traço neutros, mantendo os mínimos nos dois temas.
- **Teste de regressão:** o V-15a passa a medir as cores do estado esmaecido.
- **Conferência:** `pnpm --dir apps/web exec vitest run src/features/comprehension/senseTokens.test.ts` passa com os casos novos, e `grep -rnE "opacity-(40|70)" apps/web/src/features/comprehension` não tem saída.

#### I-8 — O significado das cores não aparece em texto (task_05 · 05.1; task_06 · 06.2 e 06.3)
- **Onde:** `MapNode.tsx:12`, `JourneyStep.tsx:12`, `MapDrawing.tsx:17-18`, `MapDetail.tsx`, `JourneyDetail.tsx` e `MapList.tsx`, em `apps/web/src/features/comprehension/components/modules/`.
- **Contra:** DEC-05 ("sempre com ícone ou texto"), NFR-04 ("Nenhuma informação depende só de cor") e a regra nova do `DESIGN.md`.
- **Problema:** nós, regiões e passos são azuis, roxos, ciano, amarelos ou vermelhos conforme o significado, mas nada diz qual é. Na captura `instruction-root-agents-light.png`, `code-standards.md` está vermelho e as skills, ciano, sem legenda. A lista de tela estreita perde a informação.
- **Correção esperada:** legenda com os significados presentes no mapa e na jornada, e o nome do significado no detalhe e na lista estreita.
- **Teste de regressão:** com mapa e jornada: a legenda traz só os significados presentes; o detalhe e a lista estreita nomeiam o do elemento.
- **Conferência:** `pnpm --dir apps/web exec vitest run src/features/comprehension/components/modules/MapModule.test.tsx src/features/comprehension/components/modules/JourneyModule.test.tsx` passa com os casos novos.

#### I-9 — O teste de profundidade do esquema não mede a profundidade (task_01 · 01.3)
- **Onde:** `packages/api/src/application/comprehension/contract/compositionSchema.test.ts:15-22`.
- **Contra:** contrato §4 (até 10 níveis); §21, risco "Esquema grande recusado por uma das CLIs"; V-12 da §23.
- **Problema:** o teste ignora `$ref`, e o esquema tem 42 definições referenciadas, então ele mede 5. Com as referências resolvidas são 14 níveis pela contagem da task 01 (que inclui `anyOf`), ou 10 contando só objetos e listas. O teste só verifica campos obrigatórios e uniões na raiz.
- **Correção esperada:** resolver `$ref` e conferir campos obrigatórios, ausência de campo extra, `oneOf` e `prefixItems` em **todos** os objetos. Contar objetos e listas, com limite 10, e escrever essa contagem no contrato §4.
- **Teste de regressão:** o próprio, que deve falhar se um módulo ganhar mais um nível.
- **Conferência:** `pnpm --dir packages/api exec vitest run src/application/comprehension/contract/compositionSchema.test.ts` passa e o valor medido é 10, não 5.

#### I-10 — Casos atribuídos cobertos só em parte (tasks 01, 02 e 03)
- **Onde:**
  - `contract/modules/readingModules.test.ts:13` e `contract/modules/interactiveModules.test.ts:12` (V-12b, V-12d): sem "um acima" para a maioria dos limites da §4
  - `composition/checkLinks.test.ts:11` (V-03e): sem painel de comparação, região do mapa e cenário da jornada
  - `convertLegacyExperience.test.ts:19` (V-06a, V-06d): sem as ligações, a variante `process`, `alternatives` e `essential`
  - `packages/api/test/skill-human-instruction-scope.test.ts:11`, `:21` e `:44` (V-01b, V-01d, V-01f): sem abrir o de `apps/web` com quatro arquivos e sem passar de 20 arquivos
- **Contra:** "Testes atribuídos" das tasks 01, 02 e 03; §24. Os três primeiros caminhos são relativos a `packages/api/src/application/comprehension/`.
- **Problema:** trocar um desses limites ou perder uma ligação na conversão não faria teste nenhum falhar.
- **Correção esperada:** completar os casos com valores tirados da spec e do contrato.
- **Teste de regressão:** os próprios.
- **Conferência:** `pnpm --dir packages/api exec vitest run src/application/comprehension` passa, com um caso no limite e outro acima para cada linha da tabela §4.

### Menores

#### M-1 — Marca de força avaliada trecho a trecho (task_02 · 02.2)
- **Onde:** `packages/api/src/application/comprehension/reading/verifyReading.ts:29`.
- **Contra:** regra 7.3 ("quando a evidência só traz palavras do outro grupo").
- **Problema:** uma obrigação com um trecho "deve" e outro "prefira" é marcada, embora a evidência traga as duas palavras (sonda).
- **Correção esperada:** avaliar os trechos da afirmação em conjunto.
- **Teste de regressão:** esse caso, sem marca.
- **Conferência:** `pnpm --dir packages/api exec vitest run src/application/comprehension/reading/verifyReading.test.ts` passa com o caso novo.

#### M-2 — Passos convertidos da v1 com a cor errada (task_01 · 01.4)
- **Onde:** `packages/api/src/application/comprehension/convertLegacyBlock.ts:12`.
- **Contra:** task 01, que pede `source`, o neutro.
- **Problema:** todo passo antigo aparece como "comportamento", significado que a experiência antiga nunca teve.
- **Correção esperada:** `sense: "source"`.
- **Teste de regressão:** o teste da conversão confere o valor.
- **Conferência:** `pnpm --dir packages/api exec vitest run src/application/comprehension/convertLegacyExperience.test.ts` passa.

#### M-3 — Limites repetidos à mão e sobras de código (tasks 01, 02 e 03)
- **Onde:**
  - `packages/api/src/application/comprehension/contract/limits.ts:1`: usado só em `readingSchema.ts:14` e `:19`
  - mesma pasta, números soltos: `content.ts:6-7`, `compositionSchema.ts:6`, `plan.ts:8`, `pieces.ts:16-17`, `modules/table.ts:4-5`, `modules/map.ts:5-7`, `modules/journey.ts:5-7`, `modules/simulation.ts:5-6`, `modules/storyboard.ts:4-9`, `modules/cases.ts:4`, `modules/chart.ts:6`, `modules/code.ts:3`, `modules/comparison.ts:3`, `modules/illustration.ts:5`
  - `packages/api/src/application/comprehension/composition/checkShape.ts:13`, `:19`, `:29` e `composition/assembleSections.ts:27`
  - `packages/api/src/application/services/skill-human/citedReferences.ts:11`: recuo errado
  - `packages/api/src/application/services/skill-human/guideBundle.ts:61`: ramo de instrução que não é mais alcançado
- **Contra:** `code-standards.md`, "Magic Numbers and Strings".
- **Problema:** mudar um limite exige acertar vários arquivos, e `LIMITS` sugere uma fonte única que não existe.
- **Correção esperada:** esquemas e conferências usam `LIMITS`; sobras removidas.
- **Teste de regressão:** não se aplica; os casos de I-10 protegem os valores.
- **Conferência:** `grep -rnE "slice\((0, )?8\)|>= 12|>= 3|count <= 2" packages/api/src/application/comprehension/composition` sem saída, e `pnpm --dir packages/api typecheck` com saída 0.

#### M-4 — Testes da API sem o prefixo `MC` (tasks 01 a 04)
- **Onde:** os testes novos de `packages/api/src/application/comprehension/`, `packages/api/src/application/services/comprehension/comprehensionPipeline.test.ts`, `packages/api/src/infra/comprehension/comprehensionPrompts.test.ts`, `packages/api/src/infra/comprehension/localComprehensionStages.test.ts` e `packages/api/test/skill-human-instruction-scope.test.ts` não têm ID; `packages/api/test/comprehension-example-command.test.ts` usa `V-10c` a `V-10f` sem prefixo.
- **Contra:** restrição global de `_tasks.md` ("prefixo `MC` antes do ID").
- **Problema:** não dá para achar o teste de um caso; foi o que escondeu os ausentes de B-5.
- **Correção esperada:** cada teste atribuído começa com `MC V-xx`.
- **Teste de regressão:** não se aplica.
- **Conferência:** `grep -rhoE "MC V-(01|02|03|04|05|06|10|12)[a-z]" packages/api/src packages/api/test | sort -u` traz todos os casos atribuídos às tasks 01 a 04.

#### M-5 — Texto corrido passa de 65 caracteres por linha (tasks 05 e 06)
- **Onde:** `CodePane.tsx:27`, `CaseDetail.tsx:19` e `StoryboardFrame.tsx:36` e `:50`, em `apps/web/src/features/comprehension/components/modules/`.
- **Contra:** NFR-03.
- **Problema:** esses textos não têm `max-w-[65ch]`, que os demais usam; num módulo `wide`, ocupam a largura toda ou metade dela. Achado por leitura.
- **Correção esperada:** a mesma largura máxima dos outros textos.
- **Teste de regressão:** não se aplica; é estilo.
- **Conferência:** `grep -nE "pane\.body|<dd|unit\.statement" apps/web/src/features/comprehension/components/modules/{CodePane,CaseDetail,StoryboardFrame}.tsx` mostra `max-w-[65ch]` em cada linha de texto corrido.

#### M-6 — Duas ilustrações com a mesma chave são aceitas (task_02 · 02.5)
- **Onde:** `packages/api/src/application/comprehension/composition/assembleSections.ts:22-31`.
- **Contra:** §16, passo 5 (uma imagem por ilustração).
- **Problema:** a sonda aceitou duas cenas diferentes com a chave `k`. O banco guarda uma imagem por chave, então as duas mostrariam o mesmo desenho.
- **Correção esperada:** a segunda sai com `shape`, como já acontece com id de módulo repetido.
- **Teste de regressão:** esse caso.
- **Conferência:** `pnpm --dir packages/api exec vitest run src/application/comprehension/composition/verifyComposition.test.ts` passa com o caso novo.

#### M-7 — Leitor de tela não sabe que passos pertencem ao cenário (task_06 · 06.3)
- **Onde:** `apps/web/src/features/comprehension/components/modules/ScenarioPicker.tsx:18-20` e `JourneyStep.tsx:18`.
- **Contra:** NFR-04 ("equivalente em texto").
- **Problema:** escolher um cenário só muda a borda e um atributo `data-scenario`; o texto diz o nome do cenário, não os passos.
- **Correção esperada:** listar em texto os passos do cenário escolhido.
- **Teste de regressão:** V-08f passa a conferir essa lista.
- **Conferência:** `pnpm --dir apps/web exec vitest run src/features/comprehension/components/modules/JourneyModule.test.tsx` passa com a asserção nova.

## O que depende de você

1. **Rodar uma composição real pelo Codex.** Os nove exemplos usaram Claude, e o esquema está no limite de 10 níveis atribuído ao Codex. Só uma geração com a sua assinatura mostra se ele aceita. Opções: gerar um exemplo pelo Codex depois do I-6, ou aceitar o risco. **Recomendo gerar um**, porque o Codex pode ser escolhido em Configurações.
2. **Selo "não informado" nos achados de uma revisão.** No exemplo de revisão, todo caso traz esse selo, porque o documento não dá situação aos achados. O contrato diz que `null` é "não se aplica", mas também que ausências em casos aparecem como "não informado". Opções: manter, ou esconder o selo e a situação quando nenhum caso a tiver. **Recomendo esconder**: o selo repetido não informa nada.

## Falhas preexistentes

- `agentSettingsService.test.ts`, "V-07a falls back to Claude sonnet low when the project has no row": segundo o `relatorio.md`, espera 2 agentes e recebe 3 desde a Issue #56. Não rodei o teste, que está fora do escopo pedido; o arquivo e o serviço não mudaram neste trabalho. A Regressão deve encontrá-lo.

## Divergências entre o relatório do implementador e a evidência

- As tasks 01, 02 e 03 estão `completed`, mas V-01h, V-01i, V-03g e V-10b não existem (B-5).
- O teste de profundidade citado como prova do limite mede 5 níveis; o real é 10 ou 14, conforme a contagem (I-9).
- O comando de exemplos foi entregue sem três opções da §15, sem registro do desvio (I-6).
- A V-13a, registrada como instável, passou de primeira nesta revisão, em 17,2 s, com os 13 testes em paralelo.

## Prompt de correção

| Lote | Tipo | Complexidade | Achados | Tarefas | Depende de |
|---|---|---|---|---|---|
| 1 — Fonte das instruções | backend | high | B-1, B-2, I-1 | 03 | — |
| 2 — Conferências da leitura e da composição | backend | critical | B-3, B-4, I-2, I-3, I-4, I-5, M-1, M-6 | 02 | — |
| 3 — Mapa, jornada e textos na tela | frontend | medium | I-7, I-8, M-5, M-7 | 05, 06 | — |
| 4 — Comando de exemplos e testes que faltam | test | medium | B-5, I-6, I-9, I-10 | 01, 02, 03, 04 | 1, 2 |
| 5 — Limites, sobras e nomes | refactor | low | M-2, M-3, M-4 | 01, 02, 03, 04 | 4 |

**Podem rodar em paralelo:** 1, 2 e 3.

### Lote 1 — Fonte das instruções · backend · high

> Corrija B-1, B-2 e I-1 de `docs/specs/motor-de-compreensao/reviews/review-001.md`, nessa ordem. Leia antes a §16 de `docs/specs/motor-de-compreensao/spec.md` e as linhas 170 a 180 de `docs/specs/skill-human/spec.md`.
> 1. **B-1**, `instructionBundle.ts`: o arquivo aberto volta a ser bloqueado como `too_large`, `empty` ou `not_text`, mesmo havendo outras instruções; import com byte nulo vira `unreadable`.
> 2. **B-2**, `fsGuideFolderReader.ts`: ler direto `AGENTS.md`, `CLAUDE.md` e `.claude/CLAUDE.md` da raiz, mesmo ignorados pelo git, sem duplicar.
> 3. **I-1**, `instructionScope.ts` e `citedReferences.ts`: pastas acima da mais próxima à raiz; `.claude/CLAUDE.md` vale para a pasta que contém `.claude`, em qualquer nível.
>
> **Restrições:** escreva o teste que falha antes de cada correção. Siga `.agents/rules/code-standards.md`. Não mude skills, rules nem relações. Não rode `db:migrate`, suíte completa nem e2e.
> **Verificação:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/skill-human-` · `pnpm --dir packages/api exec vitest run src/application/services/skill-human` · `pnpm --dir packages/api typecheck`.
> Registre cada correção em `docs/specs/motor-de-compreensao/reviews/correcoes-001.md`.

### Lote 2 — Conferências da leitura e da composição · backend · critical

> Corrija B-3, B-4, I-2, I-3, I-4, I-5, M-1 e M-6 de `docs/specs/motor-de-compreensao/reviews/review-001.md`, nessa ordem. Leia antes as regras 7.2 a 7.4 da `spec.md` e as seções 2, 4 e 5 do `contrato.md`, na mesma pasta. Os arquivos ficam em `packages/api/src/application/comprehension/`.
> 1. **B-3**, `composition/checkScene.ts`: recusar todo caminho, endereço e nome de arquivo; aceitar "e/ou".
> 2. **B-4**, `composition/checkNumbers.ts`: um número só prova o próprio valor, nos dois formatos do contrato.
> 3. **I-2**, `composition/checkPlan.ts` e `verifyComposition.ts`: 6 perguntas, 3 de prioridade 1; pergunta essencial inválida recusa a composição. Corrija os dois testes que usam 13 perguntas.
> 4. **I-3**, `composition/checkShape.ts`: nenhum descarte silencioso nem exceção; `unknown_unit` para elemento sem afirmação.
> 5. **I-4**, `composition/literalPanes.ts`: trecho inteiro, num só arquivo.
> 6. **I-5**, `reading/normalizeState.ts`: palavra inteira e negação.
> 7. **M-1**, `reading/verifyReading.ts`, e **M-6**, `composition/assembleSections.ts`.
>
> **Restrições:** escreva o teste que falha antes de cada correção, com valores da spec. Módulo inválido sai inteiro (DEC-03). Se um exemplo versionado deixar de passar, pare e relate: não edite o JSON à mão nem gere outro, porque isso gasta a assinatura da operadora. Siga `.agents/rules/code-standards.md`. Sem suíte completa nem e2e.
> **Verificação:** `pnpm --dir packages/api exec vitest run src/application/comprehension src/application/services/comprehension src/infra/comprehension` · `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/comprehension-` · `pnpm --dir packages/api typecheck`.
> Registre cada correção em `docs/specs/motor-de-compreensao/reviews/correcoes-001.md`.

### Lote 3 — Mapa, jornada e textos na tela · frontend · medium

> Corrija I-7, I-8, M-5 e M-7 de `docs/specs/motor-de-compreensao/reviews/review-001.md`, nessa ordem. Leia antes `apps/web/AGENTS.md`, `apps/web/DESIGN.md` e a DEC-05 da `spec.md`. Os componentes ficam em `apps/web/src/features/comprehension/components/modules/`.
> 1. **I-7**: esmaecer nós, passos e ligações sem baixar o texto de 4,5:1 nem o traço de 3:1, nos dois temas; medir em `senseTokens.test.ts`.
> 2. **I-8**: legenda dos significados presentes no mapa e na jornada, e o nome no detalhe e na lista estreita.
> 3. **M-5**: `max-w-[65ch]` nos textos corridos de código, casos e storyboard.
> 4. **M-7**: passos do cenário escolhido em texto.
>
> **Restrições:** nenhuma cor nova; não use o verde de publicação, as lanes nem as cores de label. Textos em português. Sem dependência nova.
> **Verificação:** `pnpm --dir apps/web exec vitest run src/features/comprehension src/features/comprehension-examples` · `pnpm --dir apps/web typecheck` · `pnpm --dir apps/web lint`. Por último, sozinho: `pnpm --dir apps/web e2e:prepare` e `pnpm --dir apps/web test:e2e e2e/skill-human.spec.ts e2e/comprehension-examples.spec.ts e2e/comprehension-controls.spec.ts`. Se os lotes 1, 2 e 4 rodarem na mesma sessão, deixe esse e2e para o fim de todos.
> Registre cada correção em `docs/specs/motor-de-compreensao/reviews/correcoes-001.md`.

### Lote 4 — Comando de exemplos e testes que faltam · test · medium

> Depois dos lotes 1 e 2, corrija B-5, I-6, I-9 e I-10 de `docs/specs/motor-de-compreensao/reviews/review-001.md`, nessa ordem. Os textos dos casos estão em "Testes atribuídos" de `task_01.md`, `task_02.md` e `task_03.md`, na pasta da spec.
> 1. **B-5**: escrever V-01h, V-01i, V-03g e V-10b na fronteira que cada tarefa define.
> 2. **I-6**, `packages/api/src/cli/comprehensionExample.ts`: aceitar `--provider`, `--model` e `--effort`, provados com a CLI falsa.
> 3. **I-9**, `compositionSchema.test.ts`: resolver `$ref` e conferir todos os objetos; registrar a forma de contar no contrato §4.
> 4. **I-10**: completar os casos parciais listados no achado.
>
> **Restrições:** nomes com o prefixo `MC`; valores esperados tirados da spec; nenhum teste chama uma CLI real. Se um teste novo revelar defeito, corrija o código, não o teste. Não aumente `testTimeout` nem defina `TEST_DATABASE_URL`.
> **Verificação:** `pnpm --dir packages/api exec vitest run src/application/comprehension` · `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/comprehension- test/skill-human-` · `pnpm --dir packages/api typecheck`.
> Registre cada correção em `docs/specs/motor-de-compreensao/reviews/correcoes-001.md`.

### Lote 5 — Limites, sobras e nomes · refactor · low

> Depois do lote 4, corrija M-2, M-3 e M-4 de `docs/specs/motor-de-compreensao/reviews/review-001.md`.
> 1. **M-2**, `convertLegacyBlock.ts`: passos convertidos com `sense: "source"`.
> 2. **M-3**: os esquemas e conferências listados usam `LIMITS`; remover as sobras citadas.
> 3. **M-4**: prefixo `MC V-xx` nos testes da API listados.
>
> **Restrições:** fora o M-2, nenhum comportamento muda. Arquivos `.ts` até 100 linhas.
> **Verificação:** `pnpm --dir packages/api exec vitest run src/application/comprehension src/application/services/comprehension src/infra/comprehension` · `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/comprehension- test/skill-human-` · `pnpm --dir packages/api typecheck`.
> Registre cada correção em `docs/specs/motor-de-compreensao/reviews/correcoes-001.md`.
