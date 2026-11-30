# Ser avisado por e-mail e voltar ao trabalho

```mermaid
flowchart TD
  A[Operadora com e-mail confirmado sai da tela do trabalho] --> B[Transição do catálogo: pergunta do agente, review aprovada, execução terminou, publicação bloqueada...]
  B --> S0[Efeito: aviso registrado uma vez para a operadora do claim]
  S0 --> C{Na hora de enviar, 2 min depois}
  C -->|já resolvido na tela| C1[Descartado, nenhum e-mail]
  C -->|grupo ou geral desligado, sem endereço confirmado| C2[Descartado, nenhum e-mail]
  C -->|não é mais a operadora| C3[Descartado, nenhum e-mail]
  C -->|ainda relevante| D[Efeito: e-mail Flow Dev · #N Título: o que aconteceu]
  D --> E[Lê o e-mail: projeto, Issue, o que fazer agora, sem texto do agente]
  E --> F[Clica Abrir o trabalho]
  F -->|sem login| F1[Entra e volta ao trabalho]
  F1 --> G
  F --> G[Fim real: a tela do trabalho certo mostra o estado que o e-mail descreveu]
  B --> R[A etapa muda de estado igual a antes, com ou sem e-mail configurado]
  E -.->|ignora o e-mail| X1[Abandono: nenhum lembrete repetido; o trabalho continua esperando]
```

```yaml
journey:
  id: J-work-stage-email-alert
  name: Ser avisado por e-mail e voltar ao trabalho
  value_statement: "A operadora sabe, sem abrir o Flow Dev, que um trabalho espera por ela, terminou uma etapa ou falhou, e chega a ele com um clique."
  personas: [Marina, Davi]
  entry_points:
    - url: e-mail "Flow Dev · #N Título: ..." → botão "Abrir o trabalho"
      origin: email
  actions:
    - step: 1
      verb: provoca uma transição do catálogo na tela do trabalho e sai dela
      expected_observable: a etapa muda como antes da Issue #32
    - step: 2
      verb: espera 2 min sem resolver
      expected_observable: chega um e-mail com o assunto do catálogo (§7 da spec)
    - step: 3
      verb: lê o e-mail
      expected_observable: nome do projeto, número e título da Issue, o que aconteceu, o que fazer, rodapé com o motivo, link para Notificações e "Desativar estes e-mails"
    - step: 4
      verb: clica em "Abrir o trabalho"
      expected_observable: a tela do trabalho daquela Issue abre
  goal:
    observable: e-mail certo, uma vez, para a operadora certa, e o link abre o trabalho certo
    side_effects: [aviso-registrado, email-enviado, aviso-cancelado-quando-resolvido]
  true_end_state: a tela aberta pelo link é a do trabalho citado no assunto e mostra o estado que o e-mail descreveu
  exit:
    natural: a operadora age na tela do trabalho
  abandonment:
    - at_step: 3
      how: ignora o e-mail
      resume: não chega outro e-mail da mesma ocorrência; o trabalho continua no mesmo estado
  crosses: [serviços das etapas, fila notification_deliveries, worker de notificações, Resend, tela do trabalho]
```

## Cobertura da taxonomia

- Jornada: `NOTI-waiting-email-opens-work`.
- Funcional: `NOTI-email-content-metadata-only`, `NOTI-group-off-suppresses-event`.
- Experiencial: assunto e texto em português, versão em texto simples com o endereço por extenso, no `NOTI-email-content-metadata-only`.
- Borda e erro: `NOTI-resolved-before-delay-no-email`; o abandono (sem e-mail repetido) fica no corpo do `NOTI-waiting-email-opens-work`. Claim liberado, trabalho apagado e worker parado 3 h (B-01, B-03, B-05) ficam com os testes de integração, porque não há caminho de interface realista para provocá-los numa sessão.
- Transversal: regressão das etapas em `NOTI-stage-transition-unchanged`; e-mail aberto no celular no corpo do `NOTI-waiting-email-opens-work`; caixa de entrada real em `NOTI-real-inbox-delivery`.
- Não cobertos por sessão: os 16 eventos um a um. O ciclo anda por um evento de cada grupo (pergunta do agente, review aprovada ou execução concluída, publicação bloqueada ou review em falha); o catálogo completo é coberto pelos testes `notification-points-*`.
