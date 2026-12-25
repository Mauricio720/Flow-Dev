---
status: completed
title: Conferências da leitura e da composição
type: backend
complexity: critical
---

# Task 02: Conferências da leitura e da composição

## Visão geral
Cria as funções puras que decidem o que da resposta da IA chega à tela. A primeira confere as afirmações contra a fonte. A segunda confere o plano e cada módulo, e aceita ou recusa a composição inteira. É a garantia de que nada inventado aparece como fato.

<critical>
- LEIA a spec (`spec.md`), o apêndice `contrato.md`, as restrições globais de `_tasks.md` e as regras do projeto (`AGENTS.md`, `.agents/rules/code-standards.md`) antes de começar. Leia também as skills indicadas em "Detalhes de implementação".
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO: cada mini-tarefa implementa os testes atribuídos a ela, seguindo a skill de testes do projeto (`software-testing`). Isso quer dizer: asserção sobre o efeito observável e específico, nada de `toBeTruthy` ou de só checar que não lança exceção; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e aleatoriedade controlados. Em bug, reproduza antes de corrigir.
- RODE SÓ OS TESTES INDICADOS, por arquivo. Não rode a suíte completa de nenhum pacote. Os e2e rodam uma vez, na mini-tarefa 10.4.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas: não a espere aqui, mas não marque nada que não tenha prova, porque ela vai conferir.
</critical>

## Requisitos
- REQ-004 e regra 7.2: severidade e situação só com evidência.
- REQ-005, REQ-006 e regra 7.3: força duvidosa e trechos com palavra de regra sem afirmação.
- REQ-010 a REQ-013: plano válido, e módulo só entra se responder a uma pergunta.
- REQ-014: pergunta de prioridade 1 sem módulo válido recusa a composição, com os motivos.
- REQ-035 e REQ-036: número sem evidência derruba o gráfico; código que não está na fonte é identificado.
- REQ-050, REQ-051 e regra 7.4: ilustração completa e cena segura; identidade da imagem.
- B-04, B-05 e B-06; apêndice §5 e §6; DEC-03 (módulo inválido sai inteiro).
- Não muda (§9): mais de 20% de afirmações descartadas continua sendo falha.

## Interfaces
- **Consome:** `contract/` (task 01); `verifyUnits`, `sourceSections`, `locateExcerpt` (existentes).
- **Produz:**

```ts
type ReadingCheck =
  | { kind: "accepted"; units: UnitV2[]; report: ExperienceReportV2 }
  | { kind: "low_fidelity"; requiredUnits: number; discardedUnits: number }
  | { kind: "empty" };
function verifyReading(input: { units: UnitV2[]; files: SourceFile[]; unread: UnreadReference[]; roles: string[]; reportsState: boolean }): ReadingCheck;

type CompositionCheck =
  | { kind: "accepted"; content: ExperienceContentV2; report: ExperienceReportV2 }
  | { kind: "refused"; refusals: string[] };
function verifyComposition(input: { output: unknown; units: UnitV2[]; report: ExperienceReportV2; files: SourceFile[] }): CompositionCheck;

function literalPanes(content: ExperienceContentV2, files: SourceFile[]): string[]; // `${moduleId}:${índice do painel}`
function illustrationIdentity(input: { sourceHash: string; purpose: string; scene: string; generator: string }): string; // sha256
function maskSecrets(value: string): string; // agora em application/comprehension/
```

## Mini-tarefas

- [x] **02.1 — Máscara no núcleo; severidade e situação só com evidência**
  - **Arquivos:** `src/application/comprehension/secretMask.ts` e `secretMask.test.ts` (mover de `services/skill-human/`), `reading/normalizeState.ts`, `reading/normalizeState.test.ts` (criar); importações em `guideBundle.ts` e `projectGuideCatalog.ts`
  - **Testes:** V-02a, V-02b, V-02c, V-02d
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run src/application/comprehension/secretMask.test.ts src/application/comprehension/reading/normalizeState.test.ts` passa
- [x] **02.2 — Palavras de regra e relatório da leitura**
  - **Arquivos:** `reading/ruleWords.ts`, `reading/uncoveredRules.ts`, `reading/verifyReading.ts`, `reading/ruleWords.test.ts`, `reading/verifyReading.test.ts` (criar)
  - **Testes:** V-02e, V-02f, V-02g, V-02h, V-02i, V-02j
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run src/application/comprehension/reading` passa
- [x] **02.3 — Plano, formato e afirmações de cada módulo**
  - **Arquivos:** `composition/checkPlan.ts`, `composition/checkShape.ts`, `composition/moduleUnitIds.ts`, `composition/checkPlan.test.ts`, `composition/checkShape.test.ts` (criar)
  - **Testes:** V-03a, V-03b, V-03c, V-03d
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run src/application/comprehension/composition` passa
- [x] **02.4 — Ligações internas de cada módulo e simulação ligada ao mapa**
  - **Arquivos:** `composition/checkLinks.ts`, `composition/checkSimulationLinks.ts`, `composition/checkLinks.test.ts` (criar)
  - **Testes:** V-03e, V-03f, V-03g
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run src/application/comprehension/composition/checkLinks.test.ts` passa
- [x] **02.5 — Números, código literal e cena da ilustração**
  - **Arquivos:** `composition/checkNumbers.ts`, `composition/literalPanes.ts`, `composition/checkScene.ts`, `composition/illustrationIdentity.ts`, um `.test.ts` por arquivo (criar)
  - **Testes:** V-03h, V-03i, V-04a, V-04b, V-04c
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run src/application/comprehension/composition` passa
- [x] **02.6 — Aceitar ou recusar a composição, com relatório**
  - **Arquivos:** `composition/verifyComposition.ts`, `composition/assembleSections.ts`, `composition/refusals.ts`, `composition/verifyComposition.test.ts` (criar)
  - **Testes:** V-03j, V-03k, V-03l, V-03m, V-03n
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run src/application/comprehension/composition src/application/comprehension/reading` passa; `pnpm --dir packages/api typecheck` sem erros

## Detalhes de implementação
Caminhos relativos a `packages/api`; `reading/` e `composition/` ficam em `src/application/comprehension/`. Skill: `layered-backend`.

- **Um motivo por descarte:** cada verificação devolve um motivo da tabela §5 ou `null`. `verifyComposition` percorre as verificações na ordem da tabela e registra o primeiro motivo.
- **Ordem que evita furo:** primeiro valide todos os módulos isoladamente; só depois a simulação ligada ao mapa. Se o mapa cair, a simulação que aponta para ele também sai, com `broken_link`.
- **Afirmação citada em qualquer nível conta:** nós, ligações, passos, cenários, regras, resultados, painéis, aspectos, quadros, casos, pontos, total, correspondências, `stateUnitId` e `mainUnitId`. Elemento com lista vazia onde o apêndice exige afirmação → `unknown_unit`.
- **Situação:** a severidade precisa aparecer literalmente em uma evidência da afirmação, sem diferenciar maiúsculas. Requisito e critério sem situação viram `unknown` nos perfis que a informam (7.2).
- **Palavras de regra:** compare palavra inteira, sem diferenciar maiúsculas nem acentos. Ignore blocos cercados e código em linha.
- **Números:** normalize os dois formatos antes de comparar por valor. `1.234` pode ser mil duzentos e trinta e quatro ou um vírgula dois: aceite se uma das leituras bater.
- **Cena:** 8 palavras seguidas iguais às de um arquivo da fonte; padrão de caminho ou de código; ou `maskSecrets(cena) !== cena`. Vale também para a finalidade.
- **Recusas:** frases curtas em português, com o título do módulo e o motivo, porque voltam para a IA. Nunca trechos da fonte.
- `verifyExperience.ts` e `pruneBlocks.ts` da v1 continuam em uso até a 08.5.

### Arquivos relevantes
- `src/application/comprehension/verifyUnits.ts`: localização dos trechos e limite de 20%, reaproveitados. Generalize o tipo da afirmação, sem duplicar a função.
- `src/application/comprehension/verifyExperience.ts`: `missingRoles` e `uncovered`, a reaproveitar.

### Arquivos afetados
- `src/application/services/skill-human/{guideBundle,projectGuideCatalog}.ts`: só a importação da máscara.

### Decisões relacionadas
- DEC-03 e DEC-04 (§17).

## Premissas
- **Restrição conta como obrigação** na comparação de força: a regra 7.3 só tem dois grupos de palavras.
- **Excesso de seções ou módulos:** os que passam do limite saem com `shape`, na ordem em que vieram; os primeiros ficam.
- **Abertura fora da primeira seção** deixa de ser abertura, sem descartar módulos: o apêndice limita a posição, mas não lista um motivo de descarte.

## Testes atribuídos
- [ ] V-02a: achado com severidade "Alta" escrita no trecho → mantida; severidade ausente do trecho → nula · conferência pública
- [ ] V-02b: situação "passou" com natureza inferência → não informado; com natureza explícita → mantida · conferência pública
- [ ] V-02c: skill que ensina a revisar, com severidade e situação na resposta → as duas nulas, porque o perfil não informa situação · conferência pública
- [ ] V-02d: requisito sem situação na resposta, em perfil que a informa → não informado · conferência pública
- [ ] V-02e: evidência só com "recomenda-se" e força obrigação → afirmação listada como força duvidosa; evidência com "deve", ou sem nenhuma palavra → não listada · conferência pública
- [ ] V-02f: "must" só dentro de um bloco de código e "indeveria" no meio de outra palavra → não contam · conferência pública
- [ ] V-02g: linha "Nunca publique sem revisão" sem afirmação → aparece com arquivo e posição; com afirmação apoiada nela → não aparece · conferência pública
- [ ] V-02h: ponto ambíguo com natureza "não definido" e sem trecho → mantido como não definido, sem contar como descarte · conferência pública
- [ ] V-02i: 20% de trechos inexistentes → aceita com 20% descartados; acima disso → fidelidade baixa · conferência pública
- [ ] V-02j: nenhuma afirmação válida → vazia; papel do perfil sem afirmação → listado como não encontrado · conferência pública
- [ ] V-03a: pergunta sem afirmação existente, sem motivo ou com representação desconhecida → sai do plano junto com o módulo que dependia dela · conferência pública
- [ ] V-03b: módulo apontando para pergunta inexistente → `no_question`; os outros ficam · conferência pública
- [ ] V-03c: mapa, jornada, simulação, storyboard e casos cuja pergunta não diz o que se aprende → `no_learning`; tabela na mesma situação → fica · conferência pública
- [ ] V-03d: um nó cita afirmação inexistente → o mapa sai inteiro com `unknown_unit`, sem perder só o nó; o texto ao lado fica · conferência pública
- [ ] V-03e: ligação, passo, cenário, quadro, linha destacada, painel ou opção inexistente → `broken_link`, um caso por tipo · conferência pública
- [ ] V-03f: simulação que destaca nó inexistente ou usa mapa de outra seção → sai; o mapa fica · conferência pública
- [ ] V-03g: mapa descartado com simulação ligada a ele → as duas saem, cada uma com seu motivo · conferência pública
- [ ] V-03h: valor 1234.5 com "1.234,5" na evidência → aceito; soma ou percentual calculado, no ponto ou no total → gráfico inteiro descartado com `unproven_number` · conferência pública
- [ ] V-03i: painel com trecho que existe na fonte, com outro recuo → literal; trecho com uma palavra diferente → não literal · conferência pública
- [ ] V-03j: pergunta de prioridade 1 respondida só por módulo de outra representação → recusada, com o motivo; a mesma falta em prioridade 2 → aceita e listada como pergunta sem resposta · conferência pública
- [ ] V-03k: resposta que não é objeto, sem plano ou com todos os módulos inválidos → recusada, com os motivos · conferência pública
- [ ] V-03l: terceira ilustração → sai com `too_many`; seção que ficou sem módulo → some · conferência pública
- [ ] V-03m: 13 módulos → 12 ficam e um sai com `shape`; dois módulos com o mesmo id → o segundo sai · conferência pública
- [ ] V-03n: composição válida → relatório mantém os dados da leitura e acrescenta título, tipo e motivo de cada descarte · conferência pública
- [ ] V-04a: cena com 7 palavras seguidas iguais às da fonte → aceita; com 8 → `unsafe_scene` · conferência pública
- [ ] V-04b: cena ou finalidade com caminho, código ou segredo → `unsafe_scene` · conferência pública
- [ ] V-04c: mesma fonte, finalidade, cena e gerador → mesma identidade; mudar qualquer um dos quatro → outra · função pura

## Critérios de sucesso
- Todas as mini-tarefas marcadas, cada uma com o "Pronto quando" executado, e todos os testes atribuídos passando.
- Nenhuma conferência altera o conteúdo de um módulo para salvá-lo.
- `pnpm --dir packages/api typecheck` sem erros; nenhuma regra do `AGENTS.md` violada.

## Registro de execução
<!-- Uma entrada por mini-tarefa: data · mini-tarefa · o que foi feito · comandos com o resultado · desvios. -->

- 2026-12-25 · 02.1 · Máscara movida ao núcleo; normalizeState confere evidência explícita e reportsState. `pnpm --dir packages/api exec vitest run src/application/comprehension/secretMask.test.ts src/application/comprehension/reading/normalizeState.test.ts` — passou (2 arquivos, 9 testes).
- 2026-12-25 · 02.2 · Conferência de força, regras sem afirmação, fidelidade e relatório v2. `pnpm --dir packages/api exec vitest run src/application/comprehension/reading` — passou (3 arquivos, 10 testes).

- 2026-12-25 · 02.3 · Validação isolada do plano, descarte de perguntas inválidas, limites de forma e extração de referências. `pnpm --dir packages/api exec vitest run src/application/comprehension/composition` — passou (2 arquivos, 5 testes).
- 2026-12-25 · 02.4 · Conferências de ligações em mapas, jornadas, simulações, storyboards, painéis e vínculo de mapa na mesma seção. `pnpm --dir packages/api exec vitest run src/application/comprehension/composition/checkLinks.test.ts` — passou (2 testes).
- 2026-12-25 · 02.5 · Validação de números, painéis literais, cenas seguras e identidade determinística da ilustração. `pnpm --dir packages/api exec vitest run src/application/comprehension/composition` — passou (7 arquivos, 13 testes).
- 2026-12-25 · 02.6 · Orquestração de plano e módulos, descarte por primeiro motivo, recusa de prioridade 1 e relatório preservado. `pnpm --dir packages/api exec vitest run src/application/comprehension/composition src/application/comprehension/reading` — passou (11 arquivos, 29 testes); `pnpm --dir packages/api typecheck` — passou.
