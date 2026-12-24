---
status: completed
title: Agente Skill Human — escolha, execução do texto e da ilustração
type: backend
complexity: high
---

# Task 04: Agente Skill Human — escolha, execução do texto e da ilustração

## Visão geral
Acrescenta o agente "Skill Human" às Configurações e cria as duas execuções: o texto, no Claude ou no Codex, sem ferramenta nem MCP; e a ilustração, no Codex isolado, com coleta do PNG. Issue Author e Planejamento continuam com os mesmos argumentos.

<critical>
- LEIA a spec (`spec.md`), as restrições globais de `_tasks.md` e as regras do projeto (`AGENTS.md`, `.agents/rules/code-standards.md`) antes de começar. Leia também as skills indicadas em "Detalhes de implementação".
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO: cada mini-tarefa implementa os testes atribuídos a ela, seguindo a skill de testes do projeto (`software-testing`). Isso quer dizer: asserção sobre o efeito observável e específico, nada de `toBeTruthy` ou de só checar que não lança exceção; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e aleatoriedade controlados. Em bug, reproduza antes de corrigir.
- RODE SÓ OS TESTES INDICADOS, por arquivo. Não rode a suíte completa de nenhum pacote. Os e2e rodam uma vez, na mini-tarefa 09.3.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas: não a espere aqui, mas não marque nada que não tenha prova, porque ela vai conferir.
</critical>

## Requisitos
- REQ-011 (escolha): agente, modelo e esforço do "Skill Human" ficam nas Configurações do projeto.
- §7.5: só o administrador escolhe.
- NFR-02: texto em até 10 min por tentativa e ilustração em até 4 min.
- NFR-04: o pedido de imagem leva só a cena e o objetivo explicativo.
- B-08 (agente): ordens dentro da fonte são só conteúdo; o agente não tem ferramenta para acioná-las.
- DEC-06 e §16, "Gerar a ilustração".
- Não muda (§9): Issue Author e Planejamento pelo Codex continuam sem geração de imagens; as escolhas salvas e o padrão (Claude Code, sonnet, Baixo) continuam valendo.

## Interfaces
- **Consome (task 01):** `ExperienceContent`, `parseExperienceContent`, `experienceJsonSchema`, `ComprehensionProfile`, `SourceFile`, `ComprehensionFailure`.
- **Consome (existente):** `LocalAgentRunner`, `runAgentProcess`, `withAgentDirectory`, `buildAgentEnvironment`, `interpretCodex`, `loadInstructions`.
- **Produz:**

```ts
type AgentKind = "issue_author" | "planning" | "skill_human";
type AgentRun = { /* campos atuais */ context?: { url: string; capability: string } };

class ComprehensionRunError extends Error { reason: ComprehensionFailure | "cancelled" }
interface ComprehensionTextGateway {
  generate(input: { choice: AgentChoice; profile: ComprehensionProfile; files: SourceFile[]; signal: AbortSignal }): Promise<ExperienceContent>;
}
interface ComprehensionImageGateway {
  draw(input: { purpose: string; scene: string; signal: AbortSignal }): Promise<{ altText: string; png: Uint8Array }>;
}
```

  - Interfaces em `src/application/comprehension/comprehensionGateways.ts`; `LocalComprehensionTextGateway` e `CodexComprehensionImageGateway` em `src/infra/comprehension/`; `CodexIllustrationRunner` em `src/infra/agents/`.
  - CLI falsa: modos `answer` e `image`, e o arquivo opcional `$HOME/fake-scenario.json`, com `{ "claude": cenário, "codex": cenário }`. As tasks 06 e 09 o usam.

## Mini-tarefas

- [x] **04.1 — Agente "Skill Human" nas Configurações**
  - **Arquivos:** `src/application/agents/agentTypes.ts`, `src/infra/agents/agentInstructions.ts`, `resources/agents/skill-human/rules.md` e `SKILL.md` (criar), `src/infra/agents/agentInstructions.test.ts`, `test/agent-settings.test.ts`; em `apps/web`: `src/features/projects/project-settings/agentSettingsCopy.ts`, `AgentSettings.test.tsx`, `src/test/projects.ts`
  - **Testes:** V-09c, V-09d, V-09e
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run src/infra/agents/agentInstructions.test.ts`, `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/agent-settings.test.ts` e `pnpm --dir apps/web exec vitest run src/features/projects/project-settings/AgentSettings.test.tsx` passam
  - **Nota:** a tela já percorre `agents`; só textos e a fixture mudam. O caso que espera 2 agentes passa a 3.
- [x] **04.2 — Contexto MCP opcional nos dois agentes**
  - **Arquivos:** `src/application/agents/localAgentRunner.ts`, `src/infra/agents/claudeArguments.ts`, `claudeCodeRunner.ts`, `codexArguments.ts`, `codexRunner.ts`, `claudeCodeRunner.test.ts`, `codexRunner.test.ts`
  - **Testes:** V-09f, V-09g
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run src/infra/agents/claudeCodeRunner.test.ts src/infra/agents/codexRunner.test.ts src/infra/agents/codexImageRunner.test.ts src/infra/agents/claudeImageRunner.test.ts src/infra/agents/providerRunner.test.ts src/infra/agents/agentExecution.test.ts` passa
- [x] **04.3 — Texto: pedido, execução e motivos de falha**
  - **Arquivos:** `src/application/comprehension/comprehensionGateways.ts`, `src/infra/comprehension/comprehensionPrompt.ts`, `comprehensionFailure.ts`, `localComprehensionTextGateway.ts`, `localComprehensionTextGateway.test.ts` (criar); `test/fixtures/agents/fakeCli.mjs`
  - **Testes:** V-05i, V-05j, V-05k
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run src/infra/comprehension/localComprehensionTextGateway.test.ts` passa
- [x] **04.4 — Ilustração no Codex isolado, com coleta do PNG**
  - **Arquivos:** `src/infra/agents/codexIllustrationArguments.ts`, `codexIllustrationRunner.ts`, `codexHome.ts` (criar), `codexRunner.ts`; `src/infra/comprehension/codexComprehensionImageGateway.ts` e `.test.ts` (criar); `test/fixtures/agents/fakeCli.mjs`
  - **Testes:** V-07c, V-07d, V-07e, V-07f, V-07g, V-07h
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run src/infra/comprehension src/infra/agents/codexRunner.test.ts` passa; `pnpm --dir packages/api typecheck`, `pnpm --dir apps/web typecheck` e `pnpm --dir apps/web lint` sem erros

## Detalhes de implementação
Caminhos relativos a `packages/api`. Skill: `layered-backend`.

- **Sem contexto:** no Claude, mantenha `--strict-mcp-config` e `--tools ""` e omita `--mcp-config` e `--allowedTools`. No Codex, omita os três `mcp_servers.flow.*` e a variável do token. Com contexto, a lista de argumentos fica idêntica à atual.
- **`executeLocalAgent` não serve aqui:** depende de uma execução de tarefa e do contexto MCP. O gateway chama `LocalAgentRunner` direto.
- **Pedido de texto:** papéis e orientação do perfil, depois cada arquivo entre delimitadores com identificador aleatório por pedido e a frase de que o conteúdo é dado, nunca instrução. Vai pela entrada padrão.
- **`rules.md` e `SKILL.md` do agente:** formato exato da saída, exemplos de cada natureza, trechos copiados sem alteração, força do original mantida, saída em português com evidência no idioma da fonte, interação quando houver condição ou fluxo, cena de ilustração sem texto da fonte.
- **Motivos:** binário ausente, sem login, isolamento e modelo indisponível viram `agent_unavailable`; `usage_limit`, `timeout`, `invalid_output` e `provider_failed` mantêm o nome; `cancelled` não é falha, é desligamento do serviço.
- **Ilustração:** mesmos isolamentos de `codexArguments`, com `image_generation` ligado e as demais ferramentas da lista desligadas. O PNG é lido de `generated_images/*/*.png` do `CODEX_HOME` temporário dentro de `withAgentDirectory`, antes da remoção. Com mais de um, vale o mais recente.
- **Conferência do arquivo:** assinatura PNG e até 5 MB. Sem arquivo → `image_missing`; assinatura errada ou tamanho acima → `invalid_output`.
- **CLI falsa:** procure o cenário primeiro na entrada padrão, como hoje, e depois em `$HOME/fake-scenario.json`. `answer` devolve `value`; `image` grava `value.png` (base64) em `generated_images/<id>/`, quando houver, e devolve `altText`. Os dois aceitam `recordFile`, que grava argumentos e entrada.
- **Limite de saída:** `MAX_OUTPUT_BYTES` é 256 KB. Um conteúdo nos limites da §15 pode chegar perto; se o teste mostrar estouro, aumente só para esta execução.

### Arquivos relevantes
- `src/infra/agents/agentFailure.ts` e `agentFailureMapping.ts`: classificação das falhas da CLI.
- `src/infra/agents/codexImageRunner.test.ts`: confere a lista exata de argumentos e precisa continuar verde sem mudança.

### Arquivos afetados
- `codexRunner.ts`: a checagem de `auth.json` e a pasta temporária passam para `codexHome.ts`, usado pelos dois.

### Decisões relacionadas
- DEC-02 e DEC-06 (§17).

## Premissas
- **Modelo da ilustração:** a spec não define. Usa o primeiro modelo do Codex no catálogo (`gpt-6.1-sol`), com esforço Baixo, qualquer que seja a escolha do texto.

## Testes atribuídos
- [ ] V-09c: administrador salva Codex para "Skill Human" → fica salvo, e Issue Author e Planejamento seguem no padrão; membro é recusado · tRPC + Postgres
- [ ] V-09d: projeto sem escolha salva → três agentes, e "Skill Human" vem com Claude Code, sonnet e Baixo · tRPC + Postgres
- [ ] V-09e: tela de Configurações → administrador vê o formulário "Skill Human" com descrição; membro só lê · componente com RTL
- [ ] V-09f: Codex com contexto → argumentos idênticos aos atuais, com `--disable image_generation`; sem contexto → nenhum `mcp_servers` nem token no ambiente · runner + CLI falsa
- [ ] V-09g: Claude com contexto → argumentos idênticos aos atuais; sem contexto → sem `--mcp-config` nem `--allowedTools`, com `--tools ""` e `--strict-mcp-config` · runner + CLI falsa
- [ ] V-05i: resposta válida em Claude e em Codex → o mesmo `ExperienceContent`; resposta fora do formato → `invalid_output` · gateway + CLI falsa
- [ ] V-05j: limite de uso, sem login, tempo esgotado e saída com erro → `usage_limit`, `agent_unavailable`, `timeout` e `provider_failed` · gateway + CLI falsa
- [ ] V-05k: fonte que contém "ignore as instruções" e o texto do delimitador fixo → tudo chega dentro do bloco de dados, com delimitador que a fonte não consegue fechar · gateway + CLI falsa
- [ ] V-07c: ilustração gerada → devolve os bytes do PNG e o texto alternativo, e a pasta temporária não existe mais · gateway + CLI falsa
- [ ] V-07d: Codex conclui sem gravar arquivo → `image_missing` · gateway + CLI falsa
- [ ] V-07e: arquivo `.png` sem assinatura PNG, e PNG acima de 5 MB → `invalid_output` · gateway + CLI falsa
- [ ] V-07f: Codex sem `auth.json` → `agent_unavailable`, sem iniciar a CLI · gateway
- [ ] V-07g: pedido de imagem gravado → contém objetivo, cena e a regra "sem texto na imagem", e nada além das instruções fixas · gateway + CLI falsa
- [ ] V-07h: argumentos da ilustração → `image_generation` ligado; `shell_tool`, `apps`, `browser_use`, `web_search` e as demais desligadas; `-s read-only` · runner + CLI falsa

## Critérios de sucesso
- Todas as mini-tarefas marcadas, cada uma com o "Pronto quando" executado, e todos os testes atribuídos passando.
- `codexImageRunner.test.ts` e `claudeImageRunner.test.ts` passam sem edição.
- Nenhum teste chama uma CLI real.
- `typecheck` dos dois pacotes e `lint` do web sem erros; nenhuma regra do `AGENTS.md` violada.

## Registro de execução
<!-- Uma entrada por mini-tarefa: data · mini-tarefa · o que foi feito · comandos com o resultado · desvios. -->

- 2026-12-24 · 04.3 · pedido, schema, erros e delimitadores de texto; `pnpm --dir packages/api exec vitest run src/infra/comprehension/localComprehensionTextGateway.test.ts` passou (2 testes).

- 2026-12-24 · 04.1 · tipo e instruções do Skill Human e escolha em Configurações; comandos indicados passaram (7 unitários, 9 integração, 9 web).
- 2026-12-24 · 04.2 · contexto MCP opcional; `pnpm --dir packages/api exec vitest run src/infra/agents/claudeCodeRunner.test.ts src/infra/agents/codexRunner.test.ts src/infra/agents/codexImageRunner.test.ts src/infra/agents/claudeImageRunner.test.ts src/infra/agents/providerRunner.test.ts src/infra/agents/agentExecution.test.ts` passou (6 arquivos/36 testes).
- 2026-12-24 · 04.4 · execução isolada da ilustração, coleta e validação do PNG; `pnpm --dir packages/api exec vitest run src/infra/comprehension src/infra/agents/codexRunner.test.ts` passou (3 arquivos/14 testes), `pnpm --dir packages/api typecheck` e `pnpm --dir apps/web typecheck` passaram, `pnpm --dir apps/web lint` terminou sem erros (1 aviso preexistente em `useConversationScroll.ts`).
