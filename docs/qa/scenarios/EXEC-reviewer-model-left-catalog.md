---
id: EXEC-reviewer-model-left-catalog
area: EXEC
title: Ser avisada quando o modelo do revisor saiu do catálogo
persona: Marina
journey: J-direct-execution-self-review
expected: Com um revisor cujo modelo não está mais no catálogo, abrir a sessão mostra O modelo X não está mais disponível no <agente>. Troque o modelo da revisão. e nenhuma sessão abre.
entry_points: /projects/<projectId>/work/<taskId> → Iniciar sessão
qa_status: skipped
bug_ids:
fix_status:
retest_status:
fix_commits:
evidence:
last_report: reports/2026-12-17-revisao-simples-na-execucao-direta-rodada-1.md
overlaps:
---

Induzir pela troca do catálogo entre carregar o diálogo e clicar (ou duas abas). Se o ambiente E2E não permitir trocar o catálogo sem mexer no banco, registrar blocked-verify com o motivo.

Rodada 1 (2026-12-17): skipped. A interface pública não permite tirar um modelo do catálogo no ambiente E2E: o catálogo do Claude é fixo e o do Codex vem da CLI instalada. Escolher Codex como agente da sessão deixa a sessão "Interrompida" nesse ambiente. A mensagem é coberta por `packages/api/src/application/services/terminal/reviewerChoiceCheck.test.ts`.
