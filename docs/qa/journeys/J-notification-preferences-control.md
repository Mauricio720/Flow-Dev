# Escolher quais avisos receber e parar de recebê-los

```mermaid
flowchart TD
  A[Entrada: página Notificações com e-mail confirmado] --> B[Liga ou desliga o interruptor geral ou um grupo]
  B --> C[Fim real: a escolha continua igual depois de recarregar]
  C --> S1[Efeito: avisos ainda não enviados do grupo desligado são descartados]
  M[Entrada: link Desativar estes e-mails no rodapé de um e-mail] --> N[Página pergunta se quer parar, sem pedir login]
  N --> O[Confirma Desativar estes e-mails]
  O --> P[Notificações desativadas]
  P --> Q[Fim real: na página Notificações o interruptor geral está desligado e os grupos ficaram como estavam]
  N -->|token ausente ou inválido| N1[Este link expirou ou não é válido]
  O -->|erro do servidor| O1[Mensagem de falha, botão continua disponível]
  O1 --> O
  Q --> R[Religa as notificações]
  R --> R1[Abre de novo o mesmo link do rodapé: a página pergunta outra vez e desliga ao confirmar]
  F[Entrega falhou 3 vezes ou recusa definitiva] --> F1[Página mostra O último e-mail não foi entregue em dd/mm/aaaa hh:mm]
  F1 --> F2[Um envio seguinte é entregue e o aviso some]
  N -.->|fecha a aba sem confirmar| X1[Abandono: nada muda, os avisos continuam]
```

```yaml
journey:
  id: J-notification-preferences-control
  name: Escolher quais avisos receber e parar de recebê-los
  value_statement: "A pessoa recebe só os avisos que lhe servem e consegue parar com um clique a partir do e-mail."
  personas: [Lia, Davi, Caio]
  entry_points:
    - url: /settings/notifications
      origin: in-app-nav
    - url: /notifications/unsubscribe?token=<token>
      origin: email
  actions:
    - step: 1
      verb: desliga o grupo "Falhas"
      expected_observable: o interruptor fica desligado sem recarregar a página
    - step: 2
      verb: recarrega a página
      expected_observable: "Falhas" continua desligado, os outros grupos ligados
    - step: 3
      verb: abre "Desativar estes e-mails" no rodapé de um e-mail
      expected_observable: "Deseja parar de receber os e-mails do Flow Dev?" e o botão "Desativar estes e-mails"
    - step: 4
      verb: confirma
      expected_observable: "Notificações desativadas"
  goal:
    observable: preferências salvas e relidas; desativação pelo rodapé sem login
    side_effects: [preferencias-salvas, avisos-pendentes-descartados]
  true_end_state: na página Notificações, depois de recarregar, o interruptor geral está desligado e os grupos mantêm as escolhas anteriores
  exit:
    natural: a pessoa fecha a aba do link ou volta à página Notificações
  abandonment:
    - at_step: 3
      how: abre o link do rodapé e fecha sem confirmar
      resume: nada mudou; os avisos continuam chegando
  crosses: [interface web, router notifications, worker de notificações, Resend]
```

## Cobertura da taxonomia

- Jornada: `NOTI-group-switch-persists`, `NOTI-unsubscribe-from-footer`.
- Funcional: os mesmos dois cenários releem o estado depois de recarregar.
- Experiencial: rótulos, teclado e anúncios no `CH-switches-keyboard-screen-reader`; formato da data no `CH-delivery-failure-date`.
- Borda e erro: `NOTI-unsubscribe-link-after-reenable`, `NOTI-delivery-failure-notice`; link sem token entra no `NOTI-unsubscribe-from-footer`.
- Transversal: a página de desativação em 375 px no `CH-unsubscribe-from-phone`. Continuidade entre aparelhos (rodapé aberto no celular, página lida no laptop) entra no mesmo charter.
