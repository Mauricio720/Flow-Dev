# Issue #85 — Atribuição da Issue e troca automática de contas marcadas por padrão

Decisões da operadora em 2026-12-31:

- A troca automática ligada por padrão vale também para os trabalhos já existentes sem escolha salva.
- A recusa de publicação por falta de quadro, coluna Ready ou permissão de escrita continua como está; a pessoa desmarca a opção para publicar.

## Critérios de aceite

- **CA-01** (atribuição marcada por padrão): quando a prévia da publicação fica pronta, "Atribuir a mim e colocar em Ready" aparece marcada, e publicar sem tocar nela envia `assignToSelf: true`.
- **CA-02** (atribuição continua opcional): a pessoa pode desmarcar a opção, e publicar envia `assignToSelf: false`.
- **CA-03** (padrão a cada prévia): uma nova prévia volta com a opção marcada, mesmo que a anterior tenha sido desmarcada.
- **CA-04** (recusa mantida): com a opção marcada e sem quadro, coluna Ready ou permissão de escrita, a publicação é recusada com a mensagem de hoje, sem criar a Issue; desmarcar permite publicar.
- **CA-05** (troca ligada por padrão): em um trabalho sem escolha salva, novo ou já existente, o interruptor "Trocar de conta sozinho ao atingir o limite" aparece ligado, e a sessão que atinge o limite segue o fluxo da troca automática.
- **CA-06** (escolha salva tem precedência): um trabalho com a troca salva como desligada continua desligado, e ao atingir o limite a sessão para como hoje.
- **CA-07** (troca continua opcional): a pessoa operadora pode desligar o interruptor de um trabalho sem escolha salva, e a escolha permanece após recarregar; quem não é operadora continua sem poder alterar.
- **CA-08** (specs atualizadas): as specs de `atribuicao-e-ready-na-publicacao` e `troca-automatica-de-conta` descrevem os novos padrões.

## Testes previstos

- CA-01 — componente `PublicationPreview.test.tsx`: a opção nasce marcada e publicar envia `assignToSelf: true`.
- CA-02 — componente `PublicationPreview.test.tsx`: desmarcar e publicar envia `assignToSelf: false`.
- CA-03 — componente `PublicationPreview.test.tsx`: após desmarcar, uma nova prévia volta marcada.
- CA-04 — componente `PublicationPreview.test.tsx`: a recusa aparece em alerta com a opção marcada, e desmarcada a publicação é enviada com `false`.
- CA-05 — integração `account-failover-service.test.ts`: sem linha, `get` devolve `enabled: true, version: 0` e `isEnabled` devolve `true`.
- CA-05 — e2e `account-failover.spec.ts`: o interruptor já aparece ligado e a troca acontece sem a pessoa marcar.
- CA-06 — integração `account-failover-service.test.ts`: linha salva como desligada continua desligada.
- CA-07 — integração `account-failover-service.test.ts` e `account-failover-router.test.ts`: desligar a partir da versão 0 grava e é relido; leitor recebe `FORBIDDEN`.
- CA-01 — e2e `publication.spec.ts` e `task-workspace.spec.ts`: os fluxos de publicação que já existem continuam passando com o novo padrão.
- CA-08 — conferência dos dois documentos; sem teste automático.

## Fora do escopo

- Migration ou preenchimento de dados: o padrão é aplicado quando não há escolha salva.
- Marcar a atribuição só quando o quadro, a coluna Ready e a permissão permitirem.
- Mudar mensagens de recusa, textos dos controles ou o layout.
- Mudar a escolha da conta sucessora, os limites da cadeia de trocas ou as notas de limite.
- Lembrar a escolha da atribuição entre prévias ou trabalhos.
