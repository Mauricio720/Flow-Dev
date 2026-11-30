# BUG-20261130-phone-header-breadcrumb-collapsed: No celular, o cabeçalho do projeto espreme a trilha até virar só "\" quando aparecem "Contas de IA" e "Notificações"

- **Status:** verified
- **Impact (user-side):** Friction
- **Severity:** Medium · **Priority:** P2
- **Persona Affected:** Davi
- **Journey Step:** J-notification-address-confirmation, passo 1
- **Scenarios:** NOTI-register-and-confirm-address
- **Found:** 2026-11-30 · **Report:** ../reports/2026-11-30-notificacoes-por-email-rodada-1.md

## Summary

Em 375 px, a trilha "Projetos › <projeto>" some do cabeçalho do projeto e sobra só uma barra cortada ao lado dos dois botões de texto. Quem está no celular perde a indicação de onde está. O botão "Notificações" foi acrescentado nesta Issue ao lado de "Contas de IA". A sessão não comparou com o cabeçalho sem o botão novo.

## Reproduction

- **Charter:** CH-register-confirm-address · **Tour:** Feature Tour
- **Environment:** phone-small 375 × 812 / pt-BR; ambiente de QA da branch `flow/issue-32` (http://127.0.0.1:3100, Resend falso)

1. Entrar num projeto (`/projects/<id>`).
2. Reduzir a janela para 375 px de largura.

**Expected:** a trilha continua legível ou é recolhida de forma intencional (por exemplo num menu), e os botões cabem.
**Actual:** a trilha vira "\"; os dois botões de texto ocupam a linha.

## Evidence

- ![Cabeçalho do projeto em 375 px](../evidence/2026-11-30-notificacoes-por-email-rodada-1/CH-register-confirm-address-02-cabecalho-375.png)

## Fix

- **Root cause:** não registrado pela sessão de correção.
- **Fix commit:** sem commit; a correção está na árvore de trabalho da branch `flow/issue-32` (2026-11-30).
- **Regression test:** não informado pela sessão de correção; reteste documentado em ../reports/2026-11-30-notificacoes-por-email-rodada-2.md.

## Verification

- **Retested:** 2026-11-30, mesma persona e jornada (CH-register-confirm-address) · **Report:** ../reports/2026-11-30-notificacoes-por-email-rodada-2.md
- **Result:** em 375 px a trilha fica numa linha própria ("Contratos … › Visão geral") e os botões encolhem para "IA" e "E-mail", com os nomes acessíveis "Contas de IA" e "Notificações"; em 1366 px nada mudou.

![Cabeçalho em 375 px](../evidence/2026-11-30-notificacoes-por-email-rodada-2/CH-register-confirm-address-01-cabecalho-375.png)
