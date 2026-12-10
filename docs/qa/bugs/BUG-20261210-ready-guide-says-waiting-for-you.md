# BUG-20261210-ready-guide-says-waiting-for-you: Instruções prontas, mas a aba diz "Aguardando você"

- **Status:** verified
- **Impact (user-side):** Friction
- **Severity:** Low · **Priority:** P2
- **Persona Affected:** Marina
- **Journey Step:** J-find-manual-test-instructions — Encontrar as instruções de teste prontas ao fim da execução, step 3
- **Scenarios:** TEST-guide-ready-after-last-task; TEST-generation-session-asks-operator; TEST-generation-fails-without-version
- **Found:** 2026-12-10 · **Report:** ../reports/2026-12-10-instrucoes-de-teste-manual-rodada-1.md

## Summary

Logo depois que as instruções ficam prontas, a aba "Teste manual" aparece com o círculo laranja e "Aguardando você", e a barra mostra "Ver terminal · Aguardando você". Ao mesmo tempo, a barra diz "Instruções prontas" e a sessão de geração já terminou: não há nada para Marina responder. Ela abre o terminal procurando uma pergunta que não existe. O estado se corrige sozinho alguns segundos depois e vira "Concluída / Encerrada"; depois de 30 s ele já tinha se corrigido. Com uma geração que falhou, aconteceu o mesmo: "A geração falhou: … · Ver terminal · Aguardando você".

## Reproduction

- **Charter:** CH-last-task-yields-test-guide · **Tour:** Money Tour
- **Environment:** laptop 1280 px / wifi-fast / pt-BR, ambiente E2E (porta 3100)

1. Num trabalho com 4 de 5 tarefas concluídas, executar o plano com a Tarefa 05.
2. Abrir a aba "Teste manual" assim que ela surge e esperar "Instruções prontas".
3. Olhar o rótulo da aba e o botão "Ver terminal".

**Expected:** com a geração pronta, a aba fica "Concluída" e o terminal "Encerrada" (§7.2 da spec). "Aguardando você" só deve aparecer quando a sessão pergunta algo.
**Actual:** por alguns segundos depois de pronta, a aba mostra "Aguardando você" e o terminal "Aguardando você". O mesmo acontece depois de responder a uma pergunta da sessão e numa geração que falhou.

## Evidence

![Instruções prontas com a aba Aguardando você](../evidence/2026-12-10-instrucoes-de-teste-manual-rodada-1/CH-last-task-yields-test-guide-02-teste-local.png)
![Mesma tela 30 s depois, já Concluída](../evidence/2026-12-10-instrucoes-de-teste-manual-rodada-1/CH-open-project-for-testing-00-aguardando-voce-pronta.png)

- Leitura independente: ao recarregar, a mesma geração aparece como "Concluída", com o terminal "Encerrada". O estado de espera é transitório: a sessão termina o turno, o relatório é guardado e só no passo seguinte do worker ela é encerrada.

## Fix

- **Root cause:** Ajuste no app web: a sessão de geração parada (`waiting`) aparece como em andamento (`presentedStatus` em `executionModel.ts`), sem alteração no backend.
- **Fix commit:** sem commit (árvore de trabalho não commitada da Issue #41)
- **Regression test:** `apps/web/src/features/issues/assigned-work/executionModel.test.ts`

## Verification

- **Retested:** 2026-12-10, mesma persona e jornada · **Report:** ../reports/2026-12-10-instrucoes-de-teste-manual-rodada-2.md
- **Result:** Amostrando a aba e a barra a cada 0,4 s por 6 s depois de pronta: só "Teste manual Concluída | Instruções prontas … Ver terminal · Encerrada". Também depois de responder a uma pergunta da sessão. Numa geração com falha, só "Falhou … Ver terminal · Encerrada". Com uma pergunta pendente, a aba continua "Aguardando você" e a barra "Precisa de você".

![Instruções prontas, aba Concluída e terminal Encerrada](../evidence/2026-12-10-instrucoes-de-teste-manual-rodada-2/CH-last-task-yields-test-guide-02-teste-local.png)
