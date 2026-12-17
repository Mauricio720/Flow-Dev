# Decidir um bloqueio da revisão da execução

```mermaid
flowchart TD
  A[Rodada N termina com veredito bloqueada] --> B[Cartão rodada N · Bloqueada + Motivos do bloqueio por critério]
  B --> B1[Efeitos: aba da execução Aguardando você; aviso EV-24 no sino, uma vez por rodada]
  B1 --> C{Operadora decide}
  C -->|Orientar correção| D[Campo Orientação para a correção; Enviar orientação desabilitado vazio ou > 2.000]
  D --> E[Envia o texto]
  E --> F[Conversa mostra Orientação da operadora + pedido de correção; cartão Corrigindo]
  F --> G[Sessão corrige; nova rodada N+1 até aprovada ou novo bloqueio]
  C -->|Aceitar pendências| H[Cartão Pendências aceitas por <nome> em dd/mm hh:mm]
  H --> I[Efeitos: sessões encerradas, sem EV-23, instruções de teste manual pedidas]
  I --> J[Fim real: depois de recarregar, Publicação liberada e cartão com quem aceitou]
  C -->|segundo clique ou outra aba depois de decidido| K[Essa revisão já foi decidida.]
  B -.->|sai sem decidir| X1[Abandono: bloqueio continua; aba Aguardando você; aviso no sino leva de volta ao trabalho]
  B -.->|leitora abre o trabalho| L[Vê cartão e motivos, sem Aceitar pendências nem Orientar correção]
```

```yaml
journey:
  id: J-execution-review-blocked-decision
  name: Decidir um bloqueio da revisão da execução
  value_statement: "A operadora só é chamada quando o código não resolve: decide o bloqueio em um clique ou com uma orientação curta, e o laço continua sozinho."
  personas: [Caio, Lia, Bruno]
  entry_points:
    - url: /projects/<projectId>/work/<taskId> → conversa da sessão de execução
      origin: in-app-nav
    - url: sino de avisos → aviso "a revisão da execução encontrou bloqueio"
      origin: notification
  actions:
    - step: 1
      verb: vê o cartão Bloqueada
      expected_observable: motivo de cada critério bloqueado, "Aceitar pendências" e "Orientar correção"; aba "Aguardando você"
    - step: 2a
      verb: clica "Orientar correção" e envia um texto
      expected_observable: a conversa mostra o texto antes do pedido de correção; cartão volta a Corrigindo e depois nova rodada
    - step: 2b
      verb: clica "Aceitar pendências"
      expected_observable: "Pendências aceitas por <nome> em dd/mm hh:mm"; sessões encerradas
    - step: 3
      verb: vai para Publicação
      expected_observable: Publicar disponível
  goal:
    observable: bloqueio decidido e laço retomado ou encerrado
    side_effects: [decisão gravada com quem e quando, aviso EV-24 único por rodada, sem EV-23 em aceite]
  true_end_state: depois de recarregar, o cartão mostra a decisão (aceita ou a rodada seguinte) e a aba deixa de estar "Aguardando você"
  exit:
    natural: a operadora publica ou espera a rodada seguinte
  abandonment:
    - at_step: 1
      how: fecha a página sem decidir
      resume: o bloqueio espera; o aviso do sino leva de volta ao trabalho
  crosses: [cartão na conversa, router executionReview, worker de sessões, sino de avisos, Publicação]
```

## Cobertura da taxonomia

- Jornadas: aceitar (`EXEC-blocked-accept-pendencies`) e orientar (`EXEC-blocked-guide-fix`) até o fim real.
- Funcionais: decisão gravada, aba "Aguardando você", aviso EV-24 (`EXEC-bell-notices-review-outcome`).
- Experienciais: motivos legíveis no cartão; teclado e leitor de tela (`EXEC-review-card-keyboard-reader`).
- Borda e erro: texto vazio e acima de 2.000 (`EXEC-guidance-input-limits`), decisão repetida em dois cliques ou duas abas (`EXEC-blocked-decision-twice`).
- Transversais: permissão da leitora (`EXEC-reader-sees-card-only`). Sem mudança de layout responsivo: 375 px fora deste ciclo.
