---
id: TEST-reader-sees-instructions-only
area: TEST
title: Ler as instruções como leitora, sem abrir o projeto
persona: Bruno
journey: J-find-manual-test-instructions
expected: Um membro do projeto que não opera o trabalho vê a aba e as duas sub-abas, mas não vê Abrir para testar e o terminal fica só leitura.
entry_points: /projects/<projectId>/work/<taskId> → Teste manual
qa_status: pass
bug_ids: BUG-20261210-generation-ended-reason-other
fix_status: fixed
retest_status: pass
fix_commits:
evidence: evidence/2026-12-10-instrucoes-de-teste-manual-rodada-2/CH-test-guide-keyboard-reader-02-leitora.png;evidence/2026-12-10-instrucoes-de-teste-manual-rodada-2/CH-test-guide-keyboard-reader-03-leitora-terminal.png
last_report: reports/2026-12-10-instrucoes-de-teste-manual-rodada-2.md
overlaps:
---

Entrar com `seed.user()` membro do projeto sem claim. Se der para chamar o procedimento de abrir direto, a recusa deve ser "Só a pessoa operadora pode abrir o projeto para testar." (sem expor o comando).

Rodada 2 (2026-12-10): correção retestada e aprovada; ainda sem commit (árvore de trabalho da Issue #41), por isso `fix_commits` está vazio.
