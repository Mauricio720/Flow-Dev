# BUG-20261210-generation-fails-when-agent-pauses: A geração falha quando o agente para o turno com uma pergunta em texto, e nem sempre do mesmo jeito

- **Status:** open
- **Impact (user-side):** Friction
- **Severity:** Medium · **Priority:** P2
- **Persona Affected:** Caio
- **Journey Step:** J-instructions-follow-fixes — Manter as instruções em dia depois das correções, step 2
- **Scenarios:** TEST-regenerates-after-review-fix
- **Found:** 2026-12-10 · **Report:** ../reports/2026-12-10-instrucoes-de-teste-manual-rodada-2.md

## Summary

Depois de uma correção da Revisão, a nova geração começa e o agente termina o turno com uma pergunta em texto: "Vou revisar as instruções depois das correções. Posso seguir?". Em segundos, a aba mostra "A geração falhou: A sessão terminou sem as instruções.". A sessão já está encerrada, sem caixa de mensagem para Caio responder, e a próxima versão só virá depois de outra correção. O mesmo roteiro, na rodada 1 da mesma tarde (backend igual), terminou "pronto" em cerca de 3 s, sem ninguém responder. O resultado depende de corrida: em 4 passagens, 1 chegou a "pronta" e 3 falharam.

A spec manda falhar quando a sessão termina "sem relatório" (REQ-008) e avaliar o relatório quando ela "termina o turno" (REQ-007). Já o §7.1 diz que as perguntas da sessão seguem o fluxo de "Aguardando você". Uma pergunta em texto no fim do turno fica entre as duas regras.

## Reproduction

- **Charter:** CH-instructions-follow-fixes · **Tour:** Multi-Tab Tour
- **Environment:** laptop 1280 px / wifi-fast / pt-BR, ambiente E2E (porta 3100), agente roteirizado

1. Num trabalho com instruções prontas, deixar a sessão de geração seguinte terminar o turno com texto e esperar uma mensagem antes de gravar o relatório.
2. Rodar uma Revisão que reprova, corrige uma vez e aprova na rodada 2.
3. Abrir a aba Teste manual numa segunda aba do navegador e ver o aviso "Gerando uma nova versão das instruções".
4. Esperar alguns segundos e abrir "Ver terminal".

**Expected:** uma regra só. Ou a aba fica "Aguardando você" e a operadora pode responder (como na rodada 1), ou a falha acontece sempre, com um motivo que diga que o agente parou para perguntar.
**Actual:** quase sempre falha na hora com "A sessão terminou sem as instruções.", sem caixa de mensagem no terminal. Às vezes segue sozinha e fica pronta.

## Evidence

![Nova geração já falhou poucos segundos depois do aviso](../evidence/2026-12-10-instrucoes-de-teste-manual-rodada-2/CH-instructions-follow-fixes-01-gerando-nova-versao.png)
![Rodada 1: o mesmo roteiro terminou com a versão nova](../evidence/2026-12-10-instrucoes-de-teste-manual-rodada-1/CH-instructions-follow-fixes-02-nova-versao.png)

- Rodada 2: 3 passagens (12:55, 13:02 e 13:04), todas `state=failed reason=A sessão terminou sem as instruções.` cerca de 2,1 s depois do início, com o terminal sem caixa de mensagem.
- Rodada 1 (12:01): `state=ready durationMs=3173`, com os passos novos depois de recarregar.

## Fix

- **Root cause:**
- **Fix commit:**
- **Regression test:**

## Verification

- **Retested:**
- **Result:**
