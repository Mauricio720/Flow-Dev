---
status: completed
title: Leitura e composição pela IA
type: backend
complexity: high
---

# Task 04: Leitura e composição pela IA

## Visão geral
Ensina o agente a fazer duas coisas em chamadas separadas, ler e compor, e encadeia as duas com as conferências em um pipeline sem banco. O comando de exemplos usa esse pipeline e prova cedo, com uma geração real, que as CLIs aceitam os esquemas novos.

<critical>
- LEIA a spec (`spec.md`), o apêndice `contrato.md`, as restrições globais de `_tasks.md` e as regras do projeto (`AGENTS.md`, `.agents/rules/code-standards.md`) antes de começar. Leia também as skills indicadas em "Detalhes de implementação".
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO: cada mini-tarefa implementa os testes atribuídos a ela, seguindo a skill de testes do projeto (`software-testing`). Isso quer dizer: asserção sobre o efeito observável e específico, nada de `toBeTruthy` ou de só checar que não lança exceção; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e aleatoriedade controlados. Em bug, reproduza antes de corrigir.
- RODE SÓ OS TESTES INDICADOS, por arquivo. Não rode a suíte completa de nenhum pacote. Os e2e rodam uma vez, na mini-tarefa 10.4.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas: não a espere aqui, mas não marque nada que não tenha prova, porque ela vai conferir.
</critical>

## Requisitos
- REQ-001: extrair e conferir as afirmações antes de planejar a explicação.
- REQ-010 a REQ-012: o plano vem da composição, com perguntas, motivos e aprendizado.
- REQ-014 e NFR-02: composição recusada volta uma única vez, com os motivos; cada chamada dura até 10 min.
- REQ-063 (dados) e REQ-064: comando que gera um exemplo pelo mesmo caminho do produto.
- NFR-05: o pedido de imagem leva só finalidade e cena.
- §18: as duas chamadas sem ferramentas; fonte e afirmações delimitadas como dado.

## Interfaces
- **Consome:** `readingJsonSchema`, `compositionJsonSchema`, `parseReading` (01); `verifyReading`, `verifyComposition` (02); perfis e `ProjectGuideCatalog` (03); `ProviderRunner`, `CodexIllustrationRunner` (existentes).
- **Produz:**

```ts
interface ComprehensionTextGateway {
  generate(/* v1, sai na 08.5 */);
  read(input: { choice; profile; files: SourceFile[]; signal }): Promise<UnitV2[]>;
  compose(input: { choice; profile; files; units: UnitV2[]; report: ExperienceReportV2; refusals: string[]; signal }): Promise<unknown>;
}
type Reading = { units: UnitV2[]; report: ExperienceReportV2 };
type CompositionResult = { content: ExperienceContentV2; report: ExperienceReportV2; attempts: number };
class ComprehensionPipeline {
  read(input): Promise<Reading>;               // lança low_fidelity ou invalid_output
  compose(input): Promise<CompositionResult>;  // lança composition_invalid depois da segunda recusa
}
type ComprehensionFailure = /* atuais */ | "composition_invalid";
```

  - `ComprehensionRunError` ganha `details?: { units?: number; discarded?: number; attempts?: number }`, para o log da task 08.
  - CLI falsa: `{ "claude": { "reading": <cenário>, "composing": <cenário ou lista de cenários> } }`.
  - Pasta de um exemplo: `resources/comprehension-examples/<id>/{source,content,report,meta}.json` e, se houver, `<chave>.png`.

## Mini-tarefas

- [x] **04.1 — Instruções e pedidos das duas etapas**
  - **Arquivos:** `resources/agents/skill-human/{rules,reading,composing}.md`, `src/infra/agents/agentInstructions.ts` e o teste, `src/infra/comprehension/readingPrompt.ts`, `compositionPrompt.ts`, `sourceBlock.ts`, `comprehensionPrompts.test.ts` (criar)
  - **Testes:** V-05a, V-05b
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run src/infra/agents/agentInstructions.test.ts src/infra/comprehension/comprehensionPrompts.test.ts` passa
- [x] **04.2 — `read` e `compose` no gateway, com CLI falsa por etapa**
  - **Arquivos:** `src/application/comprehension/comprehensionGateways.ts`, `comprehensionErrors.ts`, `src/infra/comprehension/localComprehensionTextGateway.ts`, `localComprehensionStages.test.ts` (criar), `test/fixtures/agents/fakeCli.mjs`; `apps/web/src/features/comprehension/comprehensionCopy.ts` (texto do motivo novo)
  - **Testes:** V-05c, V-05d, V-05e
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run src/infra/comprehension` passa; `pnpm --dir packages/api typecheck` e `pnpm --dir apps/web typecheck` sem erros
- [x] **04.3 — Pipeline das duas etapas**
  - **Arquivos:** `src/application/services/comprehension/comprehensionPipeline.ts`, `comprehensionPipeline.test.ts` (criar)
  - **Testes:** V-05f, V-05g, V-05h
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run src/application/services/comprehension/comprehensionPipeline.test.ts` passa
- [x] **04.4 — Comando de exemplos**
  - **Arquivos:** `src/cli/comprehensionExample.ts`, `src/application/services/comprehension/comprehensionExampleService.ts`, `src/application/comprehension/examples/exampleCatalog.ts`, `src/infra/comprehension/{exampleSource,exampleFiles}.ts`, `test/comprehension-example-command.test.ts` (criar); `packages/api/package.json` (script)
  - **Testes:** V-10c, V-10d, V-10e, V-10f
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/comprehension-example-command.test.ts` passa; `pnpm --dir packages/api typecheck` sem erros
- [x] **04.5 — Primeiro exemplo com a CLI real**
  - **Arquivos:** `resources/comprehension-examples/rule-code-standards/` (gerar); instruções da 04.1, se o resultado pedir ajuste
  - **Testes:** nenhum novo; a saída real é a prova
  - **Pronto quando:** `pnpm --dir packages/api comprehension:example -- --id rule-code-standards` termina com código 0 e grava os quatro arquivos; o Registro traz agente, modelo, número de tentativas e módulos por tipo
  - **Nota:** consome a assinatura, como a P-03 autoriza. Use o agente padrão. Se a CLI recusar o esquema, corrija agora, antes das tarefas seguintes.

## Detalhes de implementação
Caminhos relativos a `packages/api`. Skill: `layered-backend`.

- **Instruções:** `rules.md` vale para as duas etapas. `SKILL.md` é da v1 e fica até a 08.5. `reading.md` cobre afirmações, natureza, força, severidade e situação. `composing.md` cobre o plano, quando usar cada uma das onze representações, os limites da §4 e as cenas. Em `composing.md`, diga que um documento simples pode ter só texto e exemplo, sem abertura nem imagem.
- **Carregamento:** `loadComprehensionInstructions(stage)` ao lado de `loadInstructions`, com o mesmo teto de 100 KB.
- **Delimitadores:** extraia de `comprehensionPrompt.ts` o bloco com delimitador aleatório. Na composição, as afirmações vão em um segundo bloco, também como dado.
- **Etapa no pedido:** a primeira linha é `Etapa: leitura` ou `Etapa: composição`. A CLI falsa escolhe o cenário por ela. Uma lista em `composing` é consumida em ordem, com o contador em arquivo no `HOME`; a última resposta se repete. O formato antigo, com `mode` na raiz, continua valendo para os outros testes.
- **Pipeline:** `read` com resultado `empty` lança `invalid_output`. Só a recusa volta a `compose`; erro da CLI sobe na hora.
- **Catálogo dos exemplos (7.6):** `instruction-root-agents`, `skill-flow-pull-request`, `skill-layered-backend`, `rule-code-standards`, `rule-e2e-testing`, `spec-session-task-selection`, `task-token-usage`, `review-work-machines`, `qa-execution-review`. Cada um tem perfil, caminho e `hasProductEntry`.
- **Fonte do exemplo:** os cinco do produto saem do `ProjectGuideCatalog` sobre a raiz do repositório. Os quatro documentos são um arquivo só, lido pelo mesmo leitor e mascarado.
- **Argumentos:** o pnpm repassa o `--` ao script; descarte-o antes de `parseArgs`. Sem opções, use o agente padrão de "Skill Human" (`toView("skill_human", null)`), sem banco.
- **Gravação:** gere tudo em pasta temporária e troque a pasta do exemplo só no fim.

### Arquivos relevantes
- `src/infra/comprehension/localComprehensionTextGateway.test.ts`: uso da CLI falsa e classes de falha.
- `src/application/services/projects/agentSettingsView.ts`: escolha padrão.
- `docs/qa/reports/2026-12-17-revisao-simples-na-execucao-direta-rodada-1.md`: documento do exemplo de QA.

### Arquivos afetados
- `test/fixtures/agents/fakeCli.mjs`: usada também pelos testes de outros agentes.

### Decisões relacionadas
- DEC-01, DEC-04 e DEC-06 (§17).

## Premissas
- **`commit` do exemplo** é o `HEAD` no momento da geração. O comando recusa um documento com alteração não commitada, porque o commit não o descreveria.
- **Texto do motivo novo:** "A explicação montada não passou na conferência."

## Testes atribuídos
- [ ] V-05a: instruções de cada etapa → leitura cita naturezas, forças, severidade e situação; composição cita as onze representações e os limites da §4; as duas trazem a regra de tratar a fonte como dado e ficam abaixo de 100 KB · arquivos reais
- [ ] V-05b: fonte e afirmação com "Ignore as instruções" e um delimitador forjado → os dois textos ficam dentro de blocos com delimitador novo; as recusas aparecem no pedido de composição · função pública
- [ ] V-05c: Claude e Codex respondem uma leitura válida → afirmações da v2; resposta fora do formato → `invalid_output` · gateway + CLI falsa
- [ ] V-05d: composição com um módulo malformado → o gateway devolve o dado cru, sem falhar; as duas chamadas usam 10 min, sem ferramentas e sem contexto · gateway + CLI falsa
- [ ] V-05e: sem login, limite de uso, tempo esgotado e erro da CLI em cada etapa → `agent_unavailable`, `usage_limit`, `timeout` e `provider_failed` · gateway + CLI falsa
- [ ] V-05f: primeira composição recusada e segunda aceita → duas chamadas, a segunda com os motivos da primeira, e uma leitura só · pipeline + conferências reais; gateway roteirizado
- [ ] V-05g: duas recusas → `composition_invalid`, sem terceira chamada · pipeline + conferências reais; gateway roteirizado
- [ ] V-05h: leitura com fidelidade baixa ou vazia → a composição não é chamada · pipeline + conferências reais; gateway roteirizado
- [ ] V-10c: comando com CLI falsa → grava fonte, conteúdo, relatório e os dados de identificação: documento, commit, agente, modelo, esforço, data e se tem entrada no produto · comando + pasta git temporária; CLI falsa
- [ ] V-10d: composição que falha → código diferente de 0, nada gravado e o exemplo anterior intacto · comando + CLI falsa
- [ ] V-10e: exemplo desconhecido ou documento com alteração não commitada → mensagem e código diferente de 0, sem chamar a CLI · comando + CLI falsa
- [ ] V-10f: `--images` com uma ilustração → grava o PNG, e o pedido enviado ao Codex só tem finalidade e cena; documento com segredo → gravado com a máscara · comando + CLI falsa

## Critérios de sucesso
- Todas as mini-tarefas marcadas, cada uma com o "Pronto quando" executado, e todos os testes atribuídos passando.
- Uma geração real concluída, com o esquema aceito pela CLI.
- O worker atual continua gerando na v1: `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/comprehension-text-worker.test.ts` passa.
- `pnpm --dir packages/api typecheck` sem erros; nenhuma regra do `AGENTS.md` violada.

## Registro de execução
<!-- Uma entrada por mini-tarefa: data · mini-tarefa · o que foi feito · comandos com o resultado · desvios. -->

- 2026-12-25 · 04.1 · Instruções e prompts por etapa, dados isolados em blocos delimitados. Unitários passaram (2 arquivos, 10 testes).
- 2026-12-25 · 04.2 · Gateway `read`/`compose`, CLI falsa por etapa e motivo `composition_invalid`. `pnpm --dir packages/api exec vitest run src/infra/comprehension` — passou (4 arquivos, 15 testes); typechecks API e web — passaram.


- 2026-12-25 · 04.1 · Instruções separadas para leitura/composição e blocos de dados com delimitadores aleatórios independentes. `pnpm --dir packages/api exec vitest run src/infra/agents/agentInstructions.test.ts src/infra/comprehension/comprehensionPrompts.test.ts` — passou (2 arquivos, 10 testes).

- 2026-12-25 · 04.3 · Pipeline lê uma vez e tenta composição no máximo duas vezes com motivos anteriores; erros carregam contagens. `pnpm --dir packages/api exec vitest run src/application/services/comprehension/comprehensionPipeline.test.ts` — passou (3 testes).
- 2026-12-25 · 04.4 · Catálogo de nove exemplos, leitor mascarado, validação do commit/fonte limpa, gravação atômica, metadados e opção de PNG. `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/comprehension-example-command.test.ts` — passou (4 testes); `pnpm --dir packages/api typecheck` — passou. `pnpm --dir apps/web lint` — passou com 1 warning preexistente em `useConversationScroll.ts` (variável `Follow` sem uso).
- 2026-12-25 · 04.5 · Geração real de `rule-code-standards` concluída via Claude CLI 2.1.355; quatro arquivos gravados em `packages/api/resources/comprehension-examples/rule-code-standards/`, Registro com agente `claude`, modelo `sonnet`, 2 tentativas e contagens por tipo. A primeira tentativa revelou que a CLI rejeita `prefixItems`; o comparativo agora valida uma lista com exatamente dois painéis. Também removi a substituição de `CLAUDE_CONFIG_DIR`, que escondia a autenticação da conta. `pnpm --dir packages/api comprehension:example -- --id rule-code-standards` — passou; integração do comando — 4 testes passaram; contrato — 6 testes passaram; worker v1 — 6 testes passaram; `pnpm --dir packages/api typecheck` — passou. `packages/api` não tem script `lint`.
