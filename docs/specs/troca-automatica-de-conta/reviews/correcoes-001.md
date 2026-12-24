# Correções da revisão 001

| Achado | Status | Teste de regressão | Conferência |
|---|---|---|---|
| I-1 (lote 1) | corrigido: `SessionChainDao.idsFromRoot` e `ContinuationTranscriptSource.load` leem a cadeia inteira (raiz → atual), usam o `prompt.md` só da raiz e juntam a conversa para um único corte de 60.000 caracteres; na abertura (`launch_failed`) vale o prompt da própria sessão (`ownPrompt`) | `packages/api/test/account-switch-chain-prompt.test.ts` (falha no código antigo) e V-06h em `continuation-transcript.test.ts` | `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/account-switch-chain-prompt.test.ts test/account-switch-service.test.ts test/continuation-transcript.test.ts` → 3 arquivos, 11 testes passaram |
| I-2 (lote 1) | corrigido: as mensagens da pessoa depois da última resposta do agente saem da conversa (`splitUnanswered`) e vão uma vez só sob `CONTINUATION_PENDING_HEADING`, no turno e na retomada; a mensagem da retomada continua `undelivered` na sessão antiga | `packages/api/test/session-limit-switch-pending.test.ts` (casos a e b; falha no código antigo) | `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/session-limit-switch-pending.test.ts test/session-resume-limit-switch.test.ts test/continuation-transcript.test.ts` → 3 arquivos, 9 testes passaram; `pnpm --dir packages/api exec vitest run src/application/services/terminal/continuationPrompt.test.ts` → 4 testes passaram |
| I-3 (lote 2) | corrigido: só testes novos, sem mudança de código de produção; `AccountSwitchService` + `AccountCandidateSource` reais sobre o Postgres (o runtime roteirizado não é por agente), com contas Codex e catálogos gravados: "Pessoal" (sessão, esgotada), "Trabalho" (10%, catálogo sem `gpt-5.5`) e "Extra" (50%, com `gpt-5.5`); sucessora Codex `gpt-5.5` abre em "Extra"; sem conta que ofereça o modelo → `no_candidate`; abertura: `WorkAccountService.resolve({ agent: "codex", model: "gpt-5.5" })` com "Pessoal" esgotada devolve "Extra" | `packages/api/test/session-limit-switch-codex.test.ts` (+ `session-limit-switch-codex-support.ts`); com `catalogsOf` devolvendo `new Map()` os 3 casos falham | `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/session-limit-switch-codex.test.ts` → 1 arquivo, 3 testes passaram |
| M-1 (lote 2) | corrigido: só testes novos. Com a troca desligada e "Pessoal" esgotada, "Continuar" do plano (`terminal.open` com `plan_item` sobre o item interrompido) abre a sessão em "Pessoal" e "Tentar de novo" da revisão (`request retry`) segue em "Pessoal"; nenhuma sessão tem `continues_session_id` | `packages/api/test/account-switch-off-retry.test.ts` (2 testes); com a troca ligada os dois falham | `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/account-switch-off-retry.test.ts` → 1 arquivo, 2 testes passaram |
| M-2 (lote 3) | corrigido: só `spec.md`. §16 fluxo 1 passo 4 (sucessora `opening` com `prepared_at`), §15 (contrato de `onLimit` com `oldStatus`, `reason`, `fromLabel`/`toLabel` e os motivos de não trocar; nota de REQ-016 montada por `SessionExitHandling`), §7 (conta Codex sem catálogo lido não é excluída; vale P-02), US-02 cen. 1 (diálogo da sessão aberta), V-12 (sessão da rota; continuidade em V-05a) e linha no Histórico | não se aplica (achado só de documentação) | `grep -n "sucessora \`queued\`" docs/specs/troca-automatica-de-conta/spec.md` → nenhuma saída (exit 1); `grep -n "already_switched" docs/specs/troca-automatica-de-conta/spec.md` → 1 linha (231) |

## Verificação do lote 1

- `pnpm --dir packages/api typecheck` → exit 0.
- `pnpm --dir packages/api test` → 222 arquivos, 1369 testes passaram.
- `pnpm --dir packages/api test:integration` → 419 arquivos passaram, 2 pulados; 1695 testes passaram, 5 pulados. Na primeira execução, `session-limit-switch-fallback.test.ts` (V-09e) falhou uma vez sob carga paralela; ele passa isolado e na execução completa seguinte, e não toca o código alterado.
- `pnpm lint` → sem erros.
- Os testes novos foram confirmados vermelhos contra a leitura antiga (só a sessão atual, sem separar a mensagem sem resposta).

## Arquivos de apoio alterados

- `test/account-switch-support.ts`: `readPrompt` devolve o prompt gravado da sucessora; o resto da montagem recebe o `chain`.
- `test/continuation-transcript.test.ts`: a fonte recebe o `chain`.

## Verificação do lote 2

- `pnpm --dir packages/api typecheck` → exit 0.
- `pnpm lint` → 0 erros, 1 aviso antigo (`useConversationScroll.ts:10`, fora desta feature).
- Arquivos novos com até 46 linhas; nenhum código de produção alterado.
- O V-07 do Codex nas matrizes usa os nomes V-07a/V-07b (Codex) nos títulos, porque V-07g já existe em `session-resume-limit-switch.test.ts`.
- A suíte completa de integração não foi repetida neste lote: ele só adiciona arquivos de teste novos, e a suíte completa já foi rodada ao fim do lote 1.
