# BUG-20261217-review-card-flashes-next-round: O cartão da revisão mostra por um instante "rodada 2 · Revisando" antes de "rodada 1 · Bloqueada"

- **Status:** verified <!-- open | fixed | verified | wont-fix | invalid -->
- **Impact (user-side):** Friction
- **Severity:** Low · **Priority:** P3
- **Persona Affected:** Lia
- **Journey Step:** J-execution-review-blocked-decision, passo 1 (a rodada 1 termina bloqueada)
- **Scenarios:** EXEC-blocked-guide-fix; EXEC-review-card-keyboard-reader
- **Found:** 2026-12-17 · **Report:** ../reports/2026-12-17-revisao-simples-na-execucao-direta-rodada-2.md
- **Origin:** —

## Summary

Enquanto a rodada 1 terminava bloqueada, o título do cartão passou por "Revisão da execução · rodada 2 · Revisando" e logo depois mostrou "Revisão da execução · rodada 1 · Bloqueada". Não houve rodada 2 nesse momento: a revisão estava parada, esperando a decisão. Para quem olha a tela, é um piscar enganoso. Para Lia, o problema é maior: desde a correção do BUG-20261217-review-status-change-not-announced, o título é uma região viva, então o leitor de tela pode anunciar uma "rodada 2 · Revisando" que nunca existiu antes do bloqueio. Apareceu em 1 de 5 execuções que passaram por um veredito. Severidade Low porque é intermitente e se corrige sozinho na leitura seguinte.

## Reproduction

- **Charter:** CH-blocked-review-decisions · **Tour:** Feature Tour
- **Environment:** laptop 1280 px, Chromium, pt-BR, ambiente E2E (revisor "Outro modelo" roteirizado: rodada 1 bloqueada; depois rodada 2 aprovada)

1. Iniciar uma sessão direta com "Revisão da execução: Outro modelo" e aprovar os critérios.
2. Com o terminal aberto, observar o título do cartão "Revisão da execução" até a rodada 1 terminar bloqueada. Para pegar o instante, leia o título a cada 0,3 s.
3. Repetir algumas vezes: o efeito é intermitente.

**Expected:** a sequência de títulos só avança: "Implementando" → "rodada 1 · Revisando" → "rodada 1 · Bloqueada". Nunca aparece uma rodada que ainda não começou.
**Actual:** sequência lida: "Revisão da execução · Implementando" → "Revisão da execução · rodada 2 · Revisando" → "Revisão da execução · rodada 1 · Bloqueada".

## Evidence

![Cartão no estado final correto (o instante errado não ficou na captura)](../evidence/2026-12-17-revisao-simples-rodada-2/CH-blocked-review-decisions-07-orientada-aprovada.png)

- Sequência amostrada: `guide.headings1` em `../evidence/2026-12-17-revisao-simples-rodada-2/observacoes.jsonl`. Nas outras quatro execuções desta rodada que passaram por um veredito, a sequência foi monotônica (`r.money.headings`, `same.headings`, `r2.switch.headings`, `r2.kb.headings`). Em `r.money.headings`, "rodada 1 · Pendente · Corrigindo" não chegou a ser amostrado, mas isso pode ser só a velocidade do roteiro falso.
- Para reproduzir de forma determinística, observe o título nos dois lados da gravação do veredito (registro da rodada e troca de estado). Quando esse momento existe, a tela pode montar o título com a rodada já registrada e o estado ainda em "Revisando".

## Fix

<!-- filled when status moves to fixed -->
- **Root cause:** não registrado pela sessão de correção (a correção mexeu em `packages/api/src/application/services/execution-review/executionReviewView.ts`)
- **Fix commit:** sem commit (árvore de trabalho da branch `flow/issue-50`)
- **Regression test:** `packages/api/src/application/services/execution-review/executionReviewView.test.ts` (alterado na correção)

## Verification

<!-- filled when status moves to verified -->
- **Retested:** 2026-12-17, mesma persona e jornada, 11 sessões (4 repetições da orientação depois do bloqueio) · **Report:** ../reports/2026-12-17-revisao-simples-na-execucao-direta-rodada-3.md
- **Result:** o título foi amostrado a cada 0,3 s em 14 vereditos (bloqueada, pendente e aprovada) e só andou para frente. Nas quatro repetições, a sequência até o bloqueio foi "Implementando" → ("rodada 1 · Revisando") → "rodada 1 · Bloqueada", e depois "rodada 1 · Bloqueada · Corrigindo" → ("rodada 2 · Revisando") → "rodada 2 · Aprovada". Nenhuma vez apareceu uma rodada que ainda não tinha começado. O defeito era intermitente (1 em 5 na rodada 2), então a ausência em 14 vereditos é uma prova forte, mas não absoluta.

![Cartão aprovado depois da orientação, repetição 4](../evidence/2026-12-17-revisao-simples-rodada-3/CH-blocked-review-decisions-rep4-07-orientada-aprovada.png)

![Cartão bloqueado com o título como região viva](../evidence/2026-12-17-revisao-simples-rodada-3/CH-execution-review-keyboard-reader-02-cartao-teclado.png)
