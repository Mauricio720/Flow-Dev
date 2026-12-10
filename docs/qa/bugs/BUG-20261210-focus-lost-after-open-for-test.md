# BUG-20261210-focus-lost-after-open-for-test: Depois de "Abrir para testar" pelo teclado, o foco volta ao início da página

- **Status:** verified
- **Impact (user-side):** Friction
- **Severity:** Low · **Priority:** P3
- **Persona Affected:** Lia
- **Journey Step:** J-open-project-for-testing — Abrir o projeto pronto para testar, step 2
- **Scenarios:** TEST-tab-keyboard-screen-reader
- **Found:** 2026-12-10 · **Report:** ../reports/2026-12-10-instrucoes-de-teste-manual-rodada-1.md

## Summary

Lia navega só pelo teclado. Ela chega a "Abrir para testar" e aperta Enter. A mensagem "Terminal aberto. O navegador abre quando … responder." é anunciada, porque fica numa região de status. Mas o foco sai do botão e volta para o corpo da página. Se Lia quiser abrir de novo, ou seguir para "Ver terminal" ou para as sub-abas, precisa percorrer de novo a barra lateral e o cabeçalho com Tab.

## Reproduction

- **Charter:** CH-test-guide-keyboard-reader · **Tour:** Feature Tour
- **Environment:** laptop 1280 px, só teclado, pt-BR, ambiente E2E (porta 3100)

1. Com as instruções prontas, chegar pelas setas à aba "Teste manual" e apertar Enter.
2. Com Tab, chegar a "Abrir para testar" e apertar Enter.
3. Ver onde fica o foco depois da resposta.

**Expected:** o foco continua no botão (que volta a ficar habilitado) ou vai para a mensagem de resultado (NFR-04: foco por teclado).
**Actual:** `document.activeElement` passa a ser o `body`. O botão fica desabilitado durante o pedido (REQ-028), e o navegador tira o foco dele.

## Evidence

![Aba depois de abrir pelo teclado](../evidence/2026-12-10-instrucoes-de-teste-manual-rodada-1/CH-test-guide-keyboard-reader-01-teclado.png)

- Log da sessão: "foco após abrir" devolveu o texto do `body` (começa por "Flow Dev…"), não o botão. Repetido em duas sessões.

## Fix

- **Root cause:** O botão "Abrir para testar" usa `aria-disabled` durante o pedido em vez de `disabled`, e o foco fica nele.
- **Fix commit:** sem commit (árvore de trabalho não commitada da Issue #41)
- **Regression test:** `apps/web/src/features/issues/assigned-work/components/ManualTestOpenFocus.test.tsx`

## Verification

- **Retested:** 2026-12-10, mesma persona e jornada · **Report:** ../reports/2026-12-10-instrucoes-de-teste-manual-rodada-2.md
- **Result:** Durante o pedido, o foco ficou em "Abrir para testar" com `aria-disabled=true`. Depois da resposta, o foco continuou no botão. A mensagem "Terminal aberto…" foi anunciada numa região `status`. Um segundo Enter abriu de novo (2 chamadas, como B-03 prevê). O clique duplo pelo mouse continua gerando uma única chamada.

![Aba depois de abrir pelo teclado](../evidence/2026-12-10-instrucoes-de-teste-manual-rodada-2/CH-test-guide-keyboard-reader-01-teclado.png)
