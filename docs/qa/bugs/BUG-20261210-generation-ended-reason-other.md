# BUG-20261210-generation-ended-reason-other: O terminal da geração termina com "Encerrada: other"

- **Status:** verified
- **Impact (user-side):** Cosmetic
- **Severity:** Low · **Priority:** P3
- **Persona Affected:** Bruno
- **Journey Step:** J-find-manual-test-instructions — Encontrar as instruções de teste prontas ao fim da execução, step 2
- **Scenarios:** TEST-reader-sees-instructions-only; TEST-guide-ready-after-last-task
- **Found:** 2026-12-10 · **Report:** ../reports/2026-12-10-instrucoes-de-teste-manual-rodada-1.md

## Summary

Bruno abre "Ver terminal" na aba Teste manual para entender de onde vieram as instruções. A última linha da sessão "Instruções de teste manual" diz "Encerrada: other". Uma palavra em inglês, com cara de código interno, aparece numa tela toda em português, justamente quando a sessão terminou bem.

## Reproduction

- **Charter:** CH-test-guide-keyboard-reader · **Tour:** Feature Tour
- **Environment:** laptop 1280 px / wifi-fast / pt-BR, ambiente E2E (porta 3100)

1. Esperar uma geração terminar como "Instruções prontas".
2. Na aba Teste manual, clicar em "Ver terminal".
3. Ler a última linha da linha do tempo da sessão "Instruções de teste manual".

**Expected:** um motivo de encerramento em português (por exemplo "Encerrada: instruções guardadas"), ou só "Encerrada".
**Actual:** "Encerrada: other". Também aparece para a operadora, que vê o mesmo terminal.

## Evidence

![Terminal da geração com Encerrada: other](../evidence/2026-12-10-instrucoes-de-teste-manual-rodada-1/CH-test-guide-keyboard-reader-03-leitora-terminal.png)

- Visto em todas as gerações prontas desta rodada.

## Fix

- **Root cause:** O rótulo "Encerrada" deixou de mostrar o resumo interno da sessão (`executionCopy.ts`). A mudança vale para todas as sessões.
- **Fix commit:** sem commit (árvore de trabalho não commitada da Issue #41)
- **Regression test:** `apps/web/src/features/issues/assigned-work/executionModel.test.ts`

## Verification

- **Retested:** 2026-12-10, mesma persona e jornada · **Report:** ../reports/2026-12-10-instrucoes-de-teste-manual-rodada-2.md
- **Result:** No terminal da geração (operadora e leitora) e no da sessão do plano, a linha final diz "Encerrada", sem "other".

![Terminal da geração com Encerrada](../evidence/2026-12-10-instrucoes-de-teste-manual-rodada-2/CH-last-task-yields-test-guide-04-ver-terminal.png)
![Terminal visto pela leitora](../evidence/2026-12-10-instrucoes-de-teste-manual-rodada-2/CH-test-guide-keyboard-reader-03-leitora-terminal.png)
