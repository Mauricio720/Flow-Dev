---
status: completed
title: Chat do mapa
type: frontend
complexity: high
---

# Task 08: Chat do mapa

## Visão geral
Acrescenta o chat à tela do mapa: enviar pedidos, acompanhar, ver o que entrou e o que foi recusado, confirmar remoções e tentar de novo. Completa a edição do mapa pela tela.

<critical>
- LEIA a spec (`spec.md`) e as regras do projeto (AGENTS.md, `.agents/rules/`) antes de começar.
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Dividir um arquivo para respeitar o limite de 100 linhas é permitido. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO, seguindo a skill `software-testing`: asserção sobre o efeito observável e específico, nada de `toBeTruthy` ou de só checar que não lança exceção; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e aleatoriedade controlados.
- NÃO rode a suíte completa nem e2e nesta tarefa: só os arquivos de teste citados, o typecheck e o lint dos pacotes alterados. Os e2e rodam na 09.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas; não marque nada sem prova.
</critical>

## Requisitos
- REQ-004, REQ-005, REQ-007 (texto mantido), REQ-008 e REQ-009 (cartão), REQ-010, REQ-013 (tela), REQ-016, REQ-017, REQ-018 (tela).
- REQ-026: o mapa vazio orienta, com exemplos que preenchem o campo sem enviar.
- REQ-037: com o repositório arquivado, a conversa é legível e as ações ficam indisponíveis, com o motivo.
- B-02 e B-08. NFR-03: teclado, foco e anúncio do fim do pedido, em português.
- Spec §18: contexto visível, listas "Gravado" e "Não gravado" e layout por largura.

## Interfaces
- **Consome:** `RouterOutputs["applicationMap"]["chat"]` (06); `useMapView`, `useLevelNavigation`, `useMapSelection` e `MapScreen` (07).
- **Produz:** `apps/web/src/features/application-map/chat/`, com `useMapChat(projectId)` e `MapChat`.

## Mini-tarefas

- [x] **08.1 — Conversa e envio com contexto**
  - **Arquivos:** `chat/useMapChat.ts`, `chat/MapChat.tsx`, `chat/ChatMessages.tsx`, `chat/ChatComposer.tsx`, `chat/ChatExamples.tsx`, `chat/chatCopy.ts`, `chat/MapChat.test.tsx` (criar), `mapClient.ts`, `components/MapScreen.tsx`
  - **Testes:** V-12a, V-12i, V-12m, V-12p
  - **Pronto quando:** `pnpm --dir apps/web exec vitest run src/features/application-map/chat/MapChat.test.tsx` passa
- [x] **08.2 — Resposta com gravados, recusados e pergunta**
  - **Arquivos:** `chat/RequestResult.tsx`, `chat/RequestResult.test.tsx` (criar), `chat/ChatMessages.tsx`
  - **Testes:** V-12c, V-12d, V-12n
  - **Pronto quando:** `pnpm --dir apps/web exec vitest run src/features/application-map/chat/RequestResult.test.tsx` passa
- [x] **08.3 — Andamento, cancelamento e falha**
  - **Arquivos:** `chat/RequestProgress.tsx`, `chat/RequestFailure.tsx`, `chat/failureCopy.ts`, `chat/RequestProgress.test.tsx` (criar)
  - **Testes:** V-12b, V-12g, V-12h, V-12o
  - **Pronto quando:** `pnpm --dir apps/web exec vitest run src/features/application-map/chat/RequestProgress.test.tsx` passa
- [x] **08.4 — Cartão de remoção**
  - **Arquivos:** `chat/RemovalCard.tsx`, `chat/useRemoval.ts`, `chat/RemovalCard.test.tsx` (criar)
  - **Testes:** V-12e, V-12f
  - **Pronto quando:** `pnpm --dir apps/web exec vitest run src/features/application-map/chat/RemovalCard.test.tsx` passa
- [x] **08.5 — Painéis por largura e só leitura**
  - **Arquivos:** `components/MapPanels.tsx`, `components/MapPanels.test.tsx` (criar), `components/MapScreen.tsx`, `chat/ChatComposer.tsx`
  - **Testes:** V-11o, V-12j, V-12q
  - **Pronto quando:** `pnpm --dir apps/web exec vitest run src/features/application-map` passa; `pnpm --dir apps/web typecheck` e `pnpm --dir apps/web lint` sem erros

## Detalhes de implementação
- `requestKey` nasce uma vez por mensagem e é reaproveitada no reenvio por queda de rede. O campo só é limpo depois que o servidor aceita.
- Enquanto houver pedido ativo, a conversa e o mapa são consultados a cada 2 s. Quando ele termina, recarregue o mapa na hora.
- As listas vêm de `result`, acima do texto da IA. O texto da IA é exibido sem HTML.
- Textos de falha em `failureCopy.ts`, um por `MapRequestFailure`: o que aconteceu, qual agente e a saída. Agente deslogado explica como entrar; modelo indisponível aponta para as Configurações.
- O estado do texto digitado fica em `MapScreen` ou acima dos painéis, para sobreviver à troca de nível, de aba e ao aviso de nível removido.
- A partir de `xl`, inspetor e chat aparecem juntos; entre `lg` e `xl`, são abas; abaixo de `lg`, ficam em uma gaveta (`components/ui/sheet.tsx`).

### Arquivos relevantes
- `apps/web/src/hooks/useMediaQuery.ts` e `usePolling.ts`: prontos para uso.
- `apps/web/src/features/comprehension/components/RequestNotice.tsx`: andamento e falha de um pedido em fila.

### Decisões relacionadas
- Spec §22: a lista escrita pelo servidor vem acima do texto da IA.

## Premissas
- Os exemplos do mapa vazio são os pedidos dos cenários 1 e 2 de US-01.
- Enter envia, e Shift+Enter quebra a linha.

## Testes atribuídos
Fronteira: componentes com o cliente tRPC dublado e relógio controlado.
- [x] V-12a: mapa vazio → orientação com exemplos; clicar em um exemplo preenche o campo e não envia
- [x] V-12i: envio recusado porque já há um pedido → o texto digitado continua no campo, com o motivo; clique duplo → um só envio
- [x] V-12m: nível "Backend" com "Pedidos" selecionado → "Nível: Backend · Selecionado: Pedidos", e o envio leva os dois IDs
- [x] V-12p: recarregar durante um pedido → a conversa volta com o pedido em andamento e, depois, com o resultado
- [x] V-12c: resultado com 2 gravados e 1 recusado → listas "Gravado" e "Não gravado", com o motivo, antes do texto da IA
- [x] V-12d: resposta que é pergunta → mostra a pergunta, sem listas
- [x] V-12n: clicar em um item gravado de outro nível → abre o nível e seleciona o item
- [x] V-12b: na fila e em execução → estados distintos, e "Cancelar" chama o cancelamento
- [x] V-12g: cada motivo de falha → texto próprio e "Tentar de novo"; com o agente deslogado, diz qual agente e como entrar, e o mapa continua visível
- [x] V-12h: máquina que não responde → o nome dela; pedido em outra máquina → diz em qual ele roda
- [x] V-12o: o pedido termina → o resultado é anunciado em português em uma região viva, uma vez
- [x] V-12e: remoção de 6 itens → lista com os 6, "Remover 6 itens" e "Cancelar", acionáveis por teclado
- [x] V-12f: a lista mudou → o cartão mostra os 7 itens e avisa que nada foi removido
- [x] V-11o: o nível aberto é removido por outra pessoa → aviso de nível inexistente, e o texto digitado continua no chat
- [x] V-12j: repositório arquivado → conversa legível; enviar, confirmar e tentar de novo indisponíveis, com o motivo
- [x] V-12q: largura `xl` → inspetor e chat juntos; entre `lg` e `xl` → abas; abaixo de `lg` → gaveta; trocar de aba mantém o texto digitado

## Critérios de sucesso
- Mini-tarefas marcadas, com o "Pronto quando" executado, e testes atribuídos passando.
- Pela tela, dá para pedir, acompanhar, cancelar, confirmar uma remoção e tentar de novo.
- Typecheck e lint de `apps/web` sem erros.

## Registro de execução
<!-- Uma entrada por mini-tarefa: data · mini-tarefa · o que foi feito · comandos e resultado · desvios. -->
- 2026-12-30 · 08.1 · Conversa, envio com o contexto e exemplos do mapa vazio; `chat/useChatReading.ts`, `useChatActions.ts`, `chatOutcome.ts` e `chatContext.ts` separados para o limite de 100 linhas. · `pnpm --dir apps/web exec vitest run src/features/application-map`: 32 passaram. · Desvios: `chat/RequestProgress.tsx` (previsto na 08.3) entrou aqui porque a V-12p exige o pedido em andamento na conversa; a V-11i e a V-12k foram ajustadas porque o chat acrescenta um `role="status"` e o mapa passa a ser relido na hora em que o pedido termina.
- 2026-12-30 · correções em 03 a 06 necessárias para o chat e o inspetor (fora dos arquivos desta tarefa): a conversa devolve pedidos, pedido ativo e remoção pendente com os tipos usados pela tela; o histórico traz o nome do autor; o worker grava o agente assumido, para a falha dizer qual agente; "Tentar de novo" sempre falhava porque a mensagem era procurada pelo ID do pedido novo; a lista de remoção que mudou agora é persistida (spec §16); "Tentar de novo" passou a exigir escrita (REQ-037). · `test/application-map-recovery.test.ts`: 3 falhavam antes e passam depois; integração `test/application-map*`: 19 arquivos, 38 testes passaram.
- 2026-12-30 · 08.2 · Listas "Gravado" e "Não gravado" acima do texto da IA; item gravado abre o nível e é selecionado; pedido cancelado aparece na conversa. · `pnpm --dir apps/web exec vitest run src/features/application-map/chat`: 7 passaram. · Desvio: `MapChat.tsx`, `MapScreen.tsx` e `chatCopy.ts` também mudaram para ligar o clique ao mapa.
- 2026-12-30 · 08.3 · Andamento com cancelamento, um texto de falha por motivo com o agente e a saída, e link para as Configurações. · `pnpm --dir apps/web exec vitest run src/features/application-map/chat`: 22 passaram. · Desvio: `MapChat.tsx` e `MapScreen.tsx` mudaram para mostrar a falha.
- 2026-12-30 · 08.4 · Cartão de remoção com a lista, "Remover N itens" e "Cancelar"; aviso quando a lista mudou; `failureMessage.ts` separado para o cartão e o envio. · `pnpm --dir apps/web exec vitest run src/features/application-map/chat`: 24 passaram. · Desvio: `MapChat.tsx` e `MapScreen.tsx` mudaram para mostrar o cartão e recarregar o mapa.
- 2026-12-30 · 08.5 · Inspetor e chat juntos a partir de `xl`, abas entre `lg` e `xl`, gaveta abaixo; repositório arquivado desabilita enviar, confirmar e tentar de novo, com o motivo (cancelar e descartar continuam, porque só exigem leitura no servidor). · `pnpm --dir apps/web exec vitest run src/features/application-map`: 57 passaram; `pnpm --dir apps/web typecheck` limpo; `pnpm --dir apps/web lint` 0 erros (1 aviso antigo em `useConversationScroll.ts`). · Desvios: `MapScreen` dividido em `useMapWorkspace`, `MapWorkspace`, `mapNavigation`, `PanelTabs` e `chat/ChatFeed.tsx` para os limites de tamanho; a região viva do anúncio saiu do chat para continuar ativa com o painel fechado; a V-11r foi ajustada porque o motivo agora aparece também no chat.
