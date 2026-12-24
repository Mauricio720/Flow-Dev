---
status: completed
title: Prompt de continuação com a conversa
type: backend
complexity: medium
---

# Task 03: Prompt de continuação com a conversa

## Visão geral
Cria o `ContinuationPrompt`, que monta o primeiro pedido da sucessora: pedido original, conversa em texto, mensagem pendente marcada e instrução de continuar do estado atual dos arquivos, com corte em 60.000 caracteres. Independe do interruptor e pode rodar em paralelo às tasks 01–02.

<critical>
- LEIA a spec (`spec.md`) e as regras do projeto (AGENTS.md, `.agents/rules/code-standards.md`: arquivos ≤ 100 linhas, funções ≤ 30, sem comentários) antes de começar. Leia as skills obrigatórias citadas em "Detalhes de implementação".
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO: cada mini-tarefa implementa os testes atribuídos a ela, seguindo a skill `software-testing`: asserção sobre o efeito observável e específico, nada de `toBeTruthy`; valor esperado tirado da spec; dublês só em dependências lentas ou externas; relógio (`now`) e ids controlados.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso comprovados por comando. A revisão contra a spec (spec-conformance) acontece uma vez, depois de todas as tarefas.
</critical>

## Requisitos
- REQ-013, REQ-014 (parte do texto: marcação "ainda sem resposta"), REQ-015.
- B-05: anexos citados pelo nome, imagens não reenviadas.
- B-08: pergunta pendente entra na conversa.
- Fluxo 2 (§16): limite na abertura → só o prompt original, sem conversa.

## Interfaces
- **Consome:** mensagens da sessão (`SessionMessageDao` / `drizzleSessionMessageDao.ts`), pedidos pendentes (`drizzleSessionRequestDao.ts`), anexos (`drizzleTerminalAttachmentDao.ts`), prompt original (`terminalPromptSource.ts`).
- **Produz:** `packages/api/src/application/services/terminal/continuationPrompt.ts`: `buildContinuationPrompt(input: { originalPrompt: string | null; transcript: ContinuationEntry[]; pendingMessage?: string }): string` (puro) e `ContinuationTranscriptSource.load(sessionId): Promise<{ originalPrompt; transcript }>`. Constantes `CONTINUATION_MAX_CHARS = 60_000`, `CONTINUATION_OMITTED_NOTICE = "Parte inicial da conversa omitida"`.

## Mini-tarefas

- [x] **03.1 — Montagem pura e corte**
  - **Arquivos:** `packages/api/src/application/services/terminal/continuationPrompt.ts` (criar), `continuationPromptCopy.ts` (criar, textos), `continuationPrompt.test.ts` (criar)
  - **Testes:** V-06a, V-06b, V-06c, V-06d
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run src/application/services/terminal/continuationPrompt.test.ts` passa
- [x] **03.2 — Leitura da conversa no banco**
  - **Arquivos:** `packages/api/src/application/services/terminal/continuationTranscriptSource.ts` (criar), DAO de leitura em `infra/database/dao/terminal/` se necessário, `packages/api/test/continuation-transcript.test.ts` (criar)
  - **Testes:** V-06e, V-06f, V-06g
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/continuation-transcript.test.ts` passa; typecheck sem erros

## Detalhes de implementação
O corte mantém o FIM da conversa (últimos 60.000 caracteres) e prefixa o aviso. A mensagem pendente vai depois da conversa e não conta para o corte de forma a ser perdida. Gere conversas de tamanho exato nos testes. Skill: `layered-backend`.

### Arquivos relevantes
- `services/terminal/launchSessionInput.ts`, `directPromptCopy.ts`: padrão de cópia de prompt.
- `services/terminal/answerMapper.ts`: como pergunta/resposta são gravadas.

## Premissas
- P-03: a conversa vai como texto.

## Testes atribuídos
- [x] V-06a: transcript com pergunta do agente e resposta "Opt-in por trabalho" → prompt contém ambas, em ordem, e a instrução de continuar do estado atual dos arquivos (US-03 cen. 1)
- [x] V-06b: conversa de 200.000 caracteres → prompt contém exatamente os últimos 60.000 da conversa, precedidos de "Parte inicial da conversa omitida"; com 60.000 exatos → sem aviso
- [x] V-06c: `pendingMessage: "agora rode os testes"` → aparece no fim, marcada "ainda sem resposta"
- [x] V-06d: sem conversa (limite na abertura) → prompt = pedido original + instrução, sem bloco de conversa
- [x] V-06e: mensagens gravadas no Postgres fora de ordem de inserção → transcript ordenado pela ordem da sessão
- [x] V-06f: mensagem com imagem anexada → transcript cita o nome do anexo, sem conteúdo binário (B-05)
- [x] V-06g: pergunta pendente sem resposta → entra no transcript (B-08)

## Critérios de sucesso
- [x] Todas as mini-tarefas marcadas; testes passando.
- [x] Typecheck de `packages/api` sem erros.

## Registro de execução

- 03.1 (2026-12-18): `continuationPromptCopy.ts`, `continuationPrompt.ts` (`buildContinuationPrompt`, `formatTranscript`, tipos `ContinuationEntry`/`ContinuationInput`) e `continuationPrompt.test.ts`. A conversa é `Rótulo: texto` por entrada, separada por linha em branco; o corte guarda os últimos 60.000 caracteres da conversa formatada e põe "Parte inicial da conversa omitida" antes; a mensagem pendente e os anexos ficam fora do corte. `pnpm --dir packages/api exec vitest run src/application/services/terminal/continuationPrompt.test.ts` → 4 passaram.
- 03.2: não existe `terminalPromptSource` com o prompt da sessão (o arquivo de mesmo nome é de Issue/rota); o pedido original vem de `SessionContextBuilder.readPrompt` (arquivo `prompt.md` da sessão). Criados `application/database/dao/continuationTranscriptDao.ts`, `infra/database/dao/terminal/drizzleContinuationTranscriptDao.ts` e `services/terminal/continuationTranscriptSource.ts` (`load(sessionId)` → `{ originalPrompt, transcript, attachmentNames }`). Mensagens `system` e perguntas canceladas ficam fora; perguntas respondidas/pendentes entram como pares pergunta/resposta ("ainda sem resposta"). Como as imagens são vinculadas à sessão (não à mensagem), os anexos vão como lista de nomes (`attachmentNames`). Observação: numa segunda troca, o `prompt.md` da sucessora já contém a conversa anterior e entra inteiro como "pedido original" (sem corte). `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/continuation-transcript.test.ts` → 3 passaram; typecheck sem erros.

