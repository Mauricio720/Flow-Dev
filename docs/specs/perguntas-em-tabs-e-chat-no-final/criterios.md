# Critérios — Issue #49: perguntas em tabs e chat sempre no final

Rota: Execução direta. Decisões da operadora (2026-12-17): tabs com status e avanço automático; pedidos respondidos também em tabs; ao rolar para cima a conversa deixa de acompanhar o final e mostra o botão de voltar.

## Critérios de aceite

### Parte 1 — Perguntas em tabs

- **CA-01** — Num pedido de perguntas, cada pergunta aparece numa tab própria (lista de tabs acessível, `role="tablist"`/`role="tab"`/`role="tabpanel"`), identificada pelo cabeçalho curto da pergunta (ou pelo número, quando não há cabeçalho). Só o painel da tab selecionada fica visível. Um pedido com uma única pergunta mostra a pergunta sem barra de tabs.
- **CA-02** — Num pedido pendente que a operadora pode responder, cada tab indica se a pergunta já tem resposta preenchida; o formulário abre na primeira pergunta sem resposta.
- **CA-03** — Ao escolher uma opção numa pergunta de escolha única, a seleção avança sozinha para a próxima pergunta ainda sem resposta; em escolha múltipla e no campo "Outra" não há avanço automático. A operadora pode trocar de tab a qualquer momento (clique e setas do teclado) sem perder o que já preencheu.
- **CA-04** — O botão de enviar respostas fica fora das tabs, sempre visível, e só é liberado com todas as perguntas respondidas; o envio continua mandando todas as respostas de uma vez, com o mesmo contrato de hoje. Se o envio falhar, o erro aparece e as respostas preenchidas são mantidas.
- **CA-05** — Pedidos respondidos, cancelados ou sem permissão de resposta também aparecem em tabs: cada painel mostra a pergunta e, se respondida, a resposta dada (segredo continua oculto); a situação do pedido ("Respondida", "Cancelada", "Aguardando…") aparece uma vez, fora das tabs.

### Parte 2 — Chat sempre no final

- **CA-06** — Ao abrir o Terminal de uma sessão, a conversa já aparece posicionada na mensagem mais recente, com o aviso "… está trabalhando" e o campo de mensagem visíveis sem rolagem manual.
- **CA-07** — Enquanto a operadora está no final, toda mensagem nova, o crescimento de uma mensagem existente e mudanças de tamanho da conversa (por exemplo, um pedido de perguntas que vira resumo ao ser respondido, ou a troca de tab) mantêm a conversa ancorada no final.
- **CA-08** — Se a operadora rolar para cima, a conversa deixa de acompanhar o final e aparece o botão "Novas mensagens"/"Ir para o fim"; ao clicar nele ou rolar de volta até o fim, o acompanhamento volta.

## Testes previstos

- `QuestionRequestCard.test.tsx` — pedido com três perguntas mostra três tabs e só o painel da primeira visível → CA-01
- `QuestionRequestCard.test.tsx` — pedido com uma pergunta não mostra barra de tabs → CA-01
- `QuestionRequestCard.test.tsx` — tab marcada como respondida depois de escolher uma opção; formulário abre na primeira sem resposta → CA-02
- `QuestionRequestCard.test.tsx` — escolha única avança para a próxima pendente; escolha múltipla e "Outra" não avançam → CA-03
- `QuestionRequestCard.test.tsx` — setas do teclado trocam de tab e a resposta preenchida é mantida ao voltar → CA-03
- `QuestionRequestCard.test.tsx` — enviar só liberado com todas respondidas e envia todas as respostas juntas; falha mostra o erro e mantém as respostas → CA-04
- `QuestionRequestCard.test.tsx` — pedido respondido mostra pergunta e resposta em cada tab, segredo oculto e a situação uma vez → CA-05
- `QuestionRequestCard.test.tsx` — pedido cancelado e pedido sem permissão de resposta mostram tabs sem formulário → CA-05
- `useConversationScroll.test.tsx` — ao montar com mensagens, a região fica rolada até o fim → CA-06
- `useConversationScroll.test.tsx` — no final, mensagem nova e mudança de tamanho do conteúdo ou da região mantêm o fim → CA-07
- `useConversationScroll.test.tsx` — rolada para cima, mensagem nova não move a região e mostra "Novas mensagens"; "Ir para o fim" volta a acompanhar → CA-08
- `e2e/session-conversation.spec.ts` — com uma sessão com várias mensagens e um pedido de duas perguntas, abrir o Terminal mostra a mensagem mais recente e o campo de mensagem; responder pelas tabs e enviar → CA-01, CA-04, CA-06

## Fora do escopo

- Mudanças no contrato, no backend, no worker de sessões ou na forma como as perguntas são gravadas e enviadas ao agente.
- Pedidos de permissão, troca de rota e critérios de aceite exibidos na conversa (continuam como estão).
- Sessões no terminal externo (runtime diferente do Flow Dev) e a lista de eventos delas.
- Redesenho do restante do modal Terminal (cabeçalho, seletor de sessões, consumo de tokens, anexos).
- Persistir respostas parciais entre aberturas do modal.
