# Aviso de agente trabalhando no chat — Issue #24

Rota: execução direta. Decisões da operadora (2026-11-28): o aviso aparece em todas as conversas, só no status `running`, como uma linha no fim do chat, e todos o veem.

## Critérios de aceite

- **CA-01** (Objetivo: indicação visual no chat): Uma sessão do Flow Dev está com status `running`. Ao abrir a conversa, aparece logo abaixo da última entrada a linha "<Agente> está trabalhando…", com o nome do agente da sessão ("Claude" ou "Codex") e três pontos animados.
- **CA-02** (Pendência "quais estados contam"): O aviso não aparece quando o status é `opening`, `asking`, `waiting`, `interrupted`, `unconfirmed`, `ended` ou `launch_failed`.
- **CA-03** (Pendência "quando aparece e some"): O aviso acompanha o status vindo do timeline durante o polling. Ele aparece quando a sessão passa para `running` e some quando ela sai de `running`, sem recarregar a página.
- **CA-04** (Pendência "em quais chats"): O aviso vale para toda conversa de sessão com runtime `flow_dev`, em qualquer etapa (finalidade da sessão), com Claude ou Codex. As sessões com runtime de terminal externo não mostram o aviso.
- **CA-05** (Quem vê): A operadora que controla a sessão e quem só a acompanha em modo leitura veem o aviso. O aviso não tem botão nem ação.
- **CA-06** (Acessibilidade): O texto do aviso fica numa região `role="status"` e é anunciado aos leitores de tela. Os pontos animados são decorativos (`aria-hidden`), e a animação não roda com `prefers-reduced-motion: reduce` (`motion-safe:`).
- **CA-07** (Comportamento que não muda): O status do topo ("Em andamento", "Precisa de você" e os demais), o campo de mensagem, os controles Interromper/Encerrar e os cartões de pergunta e de aprovação continuam como estão.

## Testes previstos

- SessionConversation.test.tsx: com o timeline em `running` e o agente Claude, mostra "Claude está trabalhando…" num `role="status"` depois da lista de entradas (CA-01, CA-06)
- SessionConversation.test.tsx: com o agente Codex em `running`, mostra "Codex está trabalhando…" (CA-01, CA-04)
- SessionConversation.test.tsx: com os status `opening`, `asking`, `waiting`, `interrupted`, `unconfirmed`, `ended` e `launch_failed`, um caso por status, o aviso não aparece (CA-02)
- SessionConversationPolling.test.tsx: o polling muda o status de `running` para `waiting` e o aviso some; muda de `waiting` para `running` e ele volta (CA-03)
- SessionConversation.test.tsx: em modo leitura (`canControl: false`) com `running`, o aviso aparece sem campo nem controles (CA-05)
- SessionConversation.test.tsx: os pontos animados têm `aria-hidden` e o aviso não tem nenhum botão (CA-05, CA-06)
- Os testes atuais de SessionConversation, SessionControls e SessionConnection continuam passando sem mudança (CA-07)
- SessionDialogPanel: uma sessão com runtime de terminal externo em `running` não mostra o aviso (CA-04)

## Fora do escopo

- Mostrar a ação atual do agente (por exemplo, "lendo arquivo X").
- Um aviso para `opening` ou um aviso diferente para `asking`.
- Sessões com runtime de terminal externo e o chat do Issue Author.
- Mudanças em backend, contrato tRPC, banco ou no intervalo de polling.
