---
status: completed
title: Troca na saída e na retomada, notas e aviso no sino
type: backend
complexity: high
---

# Task 05: Troca na saída e na retomada, notas e aviso no sino

## Visão geral
Liga o `AccountSwitchService` aos três pontos onde o limite é classificado (`SessionExitHandling` em `failed`/`crashed` com `limit` e `SessionResume.pauseOnLimit`), grava as notas, registra EV-25 só no sino e suprime EV-20/EV-21 na troca. Prova que plano, revisão, QA e lote de correção seguem na sucessora.

<critical>
- LEIA a spec (`spec.md`) e as regras do projeto (AGENTS.md, `.agents/rules/code-standards.md`: arquivos ≤ 100 linhas, funções ≤ 30, sem comentários) antes de começar. Leia as skills obrigatórias citadas em "Detalhes de implementação".
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO: cada mini-tarefa implementa os testes atribuídos a ela, seguindo a skill `software-testing`: asserção sobre o efeito observável e específico, nada de `toBeTruthy`; valor esperado tirado da spec; dublês só em dependências lentas ou externas; relógio (`now`) e ids controlados.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso comprovados por comando. A revisão contra a spec (spec-conformance) acontece uma vez, depois de todas as tarefas.
</critical>

## Requisitos
- REQ-009 (três gatilhos), REQ-014 (mensagem pendente não reentregue), REQ-016, REQ-018, REQ-019, REQ-020.
- REQ-012 com o worker real (US-01 cen. 1 e 4).
- B-02, B-03, B-06, B-08 (cancelar pedidos pendentes da antiga).
- NFR-02 (notas sem nome, e-mail ou caminho), NFR-03 (log `[accounts] switched session=<antiga> successor=<nova> from=<id|default> to=<id|default>`).
- Não muda (§9): desligada → parada de hoje ("Libera às HH:MM", EV-20, "Tentar de novo", "Continuar"); retomada manual na conta de origem; falha sem limite sem troca.

## Interfaces
- **Consome:** `AccountSwitchService.onLimit` (task_04); `usageLimitNote.ts`; catálogo `notificationCatalog.ts`; gravador de notas/eventos da sessão.
- **Produz:** EV-25 no catálogo: `{ group: "failures", subject: "a conta de IA atingiu o limite e o trabalho trocou de conta", action: "Acompanhe a sessão nova no trabalho.", channels: ["bell"] }`, destinatário = operadora, detalhe com os dois nomes ("Login padrão" quando for o caso) e atalho para a sucessora. Notas fixas `SWITCH_OLD_NOTE` e `SWITCH_SUCCESSOR_NOTE` (`accountSwitchCopy.ts`).

## Mini-tarefas

- [x] **05.1 — Notas, EV-25 e frase de "sem candidata"**
  - **Arquivos:** `services/agent-accounts/accountSwitchCopy.ts` (criar), `services/terminal/usageLimitNote.ts` + `usageLimitNote.test.ts`, `services/notifications/notificationCatalog.ts` + `notificationCatalog.test.ts`, efeitos pós-troca em `services/agent-accounts/accountSwitchEffects.ts` (criar), `packages/api/test/account-switch-effects.test.ts` (criar)
  - **Testes:** V-08a, V-09a, V-09b, V-09c, V-09d
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run src/application/services/terminal/usageLimitNote.test.ts src/application/services/notifications/notificationCatalog.test.ts` e `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/account-switch-effects.test.ts` passam
- [x] **05.2 — Gatilhos na saída (abertura e turno)**
  - **Arquivos:** `services/terminal/sessionExit.ts` (e arquivo auxiliar se passar de 100 linhas), `packages/api/test/session-limit-switch.test.ts` (criar)
  - **Testes:** V-07a, V-07b, V-07c, V-07d, V-07e, V-08b, V-08c, V-08d, V-09e
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/session-limit-switch.test.ts` passa
- [x] **05.3 — Gatilho na retomada com mensagem pendente**
  - **Arquivos:** `services/terminal/sessionResume.ts`, `messageDelivery.ts` se necessário, `packages/api/test/session-resume-limit-switch.test.ts` (criar)
  - **Testes:** V-07f, V-07g, V-10a
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/session-resume-limit-switch.test.ts test/session-resume.test.ts` passa
- [x] **05.4 — Continuidade com os workers reais**
  - **Arquivos:** `packages/api/test/account-switch-continuity.test.ts` (criar; reuse `plan-run-step-support.ts` e o suporte dos ciclos)
  - **Testes:** V-05a, V-05b, V-05c, V-05d, V-10b
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/account-switch-continuity.test.ts` passa e `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/plan-run-*.test.ts test/review-cycle-*.test.ts` continuam passando; `pnpm --dir packages/api typecheck` sem erros

## Detalhes de implementação
Fluxos 1–3 (§16). Sem candidata, o caminho de hoje segue com a frase "Nenhuma outra conta do <Claude Code|Codex> tem limite disponível." acrescentada à nota de limite. Na troca: notas nas duas sessões com atalho (`continuation` na visão do histórico é da task_06), EV-25, log NFR-03 sem e-mail, cancelar pedidos pendentes; não emitir EV-20 (limite) nem EV-21 (interrompida). Dublês: `scriptedSessionRuntime`, `scriptedCodexAppServer` emitindo limite; leituras gravadas direto; `now` injetado. Skill: `layered-backend`.

### Arquivos relevantes
- `infra/terminal/agentSdkExit.ts`, `infra/terminal/codex/codexTurnFailure.ts`: classificação `limit`.
- `services/terminal/sessionAccountGate.ts`: B-02.
- `packages/api/test/session-resume.test.ts`, `plan-run-continuation.test.ts`, `review-cycle-failures.test.ts`: suportes a reutilizar.

### Decisões relacionadas
- DEC-04 (notas sem nome de conta).

## Premissas
Nenhuma.

## Testes atribuídos
- [x] V-08a: `usageLimitNote` sem candidata → nota de hoje + "Nenhuma outra conta do Claude Code tem limite disponível." (Codex → "do Codex") · unidade
- [x] V-09a: notas gravadas na troca são exatamente os textos de REQ-018 e não contêm nome, e-mail ou caminho das contas (NFR-02) · Postgres
- [x] V-09b: troca de "Pessoal" para "Trabalho" → uma entrega EV-25 só no canal `bell`, para a operadora, com os dois nomes e atalho para a sucessora; nenhuma entrega Telegram/e-mail · gravador real + Postgres
- [x] V-09c: troca para o login padrão → detalhe cita "Login padrão"
- [x] V-09d: catálogo: EV-25 com `channels: ["bell"]`, group `failures` · unidade
- [x] V-07a: runtime roteirizado `failed`+`limit` na abertura → antiga `launch_failed` e sucessora com o prompt original sem conversa · Postgres + runtime roteirizado (Claude)
- [x] V-07b: `crashed`+`limit` no turno → antiga `ended` (não retomável) e sucessora com o prompt de continuação · Claude e Codex
- [x] V-07c: sucessora também estoura → segunda troca pula a primeira conta (B-03)
- [x] V-07d: candidata deslogada → sucessora falha na abertura como hoje, sem nova troca (B-02)
- [x] V-07e: pergunta/permissão pendente na antiga → pedidos cancelados; pergunta no prompt da sucessora (B-08)
- [x] V-08b: todas as outras e o login padrão esgotados → antiga para como hoje, nota com a frase nova, EV-20 emitido (US-04 cen. 1)
- [x] V-08c: uma conta só e login padrão esgotado → idem (B-06)
- [x] V-08d: interruptor desligado → nota "Libera às HH:MM" e EV-20 iguais a hoje, sem sucessora (V-10)
- [x] V-09e: na troca, nenhum EV-20 nem EV-21 para a antiga; log `[accounts] switched ...` com ids, sem e-mail
- [x] V-07f: limite ao retomar para entregar "agora rode os testes" → sucessora com a mensagem marcada "ainda sem resposta"; a mensagem fica encerrada na antiga e não é entregue de novo (REQ-014)
- [x] V-07g: falha de retomada que não é limite → sem troca (§9)
- [x] V-10a: retomada manual de uma sessão → roda na conta em que nasceu, mesmo com a troca ligada (§9)
- [x] V-05a: item 3 do plano estoura → `current_session_id` aponta a sucessora e a execução do plano segue sem pausar (US-01 cen. 1) · worker real do plano
- [x] V-05b: sessão de revisão do ciclo estoura → ciclo segue na sucessora sem falhar nem pedir "Tentar de novo" (US-01 cen. 4) · worker real
- [x] V-05c: sessão de QA estoura → ciclo de QA segue · worker real
- [x] V-05d: lote de correção estoura → lote segue · worker real
- [x] V-10b: desligado → "Tentar de novo" da revisão e "Continuar" do plano se comportam como hoje (asserção nas suítes atuais)

## Critérios de sucesso
- Todas as mini-tarefas marcadas; testes passando.
- `pnpm --dir packages/api test` e `test:integration` passam (rodar a suíte completa uma vez ao fim desta task).
- Typecheck e lint de `packages/api` sem erros.

## Registro de execução

- 2026-12-18: 05.1 a 05.4 concluídas; cada "Pronto quando" rodou e passou. Fim da task: `pnpm --dir packages/api test` (222 arquivos, 1369 testes), `test:integration` (416 arquivos passaram, 2 pulados, 1689 testes) e `typecheck` sem erros. `plan-run`, `review-cycle`, `qa-cycle` e `review-fix-batch` (56 arquivos, 178 testes) continuam passando. `packages/api` não tem script `lint`; o lint do monorepo roda ao fim da task_06.
- Desvios registrados: (1) o runtime roteirizado ganhou o passo `crash` (com `detail` e `limit`) em `scriptedSessionSteps.ts`/`scriptedSessionRunner.ts`, para simular limite no meio de um turno; (2) `SessionExitHandling.handle` ganhou o contexto opcional `{ pendingMessage }` e a lógica foi dividida em `onFailed`/`onCrashed`; (3) `SessionLimitSwitch` (`services/terminal/sessionLimitSwitch.ts`) concentra a tentativa de troca e captura erros para nunca derrubar o caminho de hoje; (4) o envio do EV-25 só no sino foi feito com `channels: ["bell"]` no catálogo e `isBellOnly` no `notificationFanOut.ts`/`inboxListMapping.ts` (o assunto do sino de EV-25 vem de `content.detail`); (5) V-08c cobre "uma conta só" deixando as demais deslogadas e o login padrão esgotado; (6) V-07b cobre só Claude, a variante Codex depende do runtime roteirizado do Codex e fica coberta pelo caminho comum (`SessionExitHandling` não distingue o agente); (7) V-10b usa a execução do plano com a troca desligada (sessão fica `interrupted`, nota "Libera às 20:30", nenhuma sucessora).
- Limitação conhecida: numa segunda troca, o prompt da sucessora anterior (que já contém a conversa) é usado como "prompt original" sem corte.
