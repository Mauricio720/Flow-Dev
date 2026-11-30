# Cadastrar e confirmar o e-mail de notificações

```mermaid
flowchart TD
  A[Entrada: botão Notificações no cabeçalho do projeto] --> B[Página Notificações sem e-mail]
  A2[Entrada: URL /settings/notifications] --> B
  B -->|servidor sem envio configurado| B0[Aviso: envio não configurado, cadastro desabilitado]
  B --> C[Informa o endereço e envia o link de confirmação]
  C -->|formato inválido ou mais de 254 caracteres| C1[Informe um e-mail válido, campo preservado, nada enviado]
  C1 --> C
  C -->|mais de 5 links em 1 h| C2[Muitos envios. Tente de novo em alguns minutos]
  C --> D[Aguardando confirmação + Enviamos um link para o endereço]
  D --> S1[Efeito: e-mail de confirmação sai em até 15 s]
  S1 --> E[Abre o link do e-mail]
  E -->|sem login| E1[Entra e volta ao link]
  E1 --> F
  E -->|expirado, usado, substituído ou de outra conta| E2[Este link expirou ou não é válido + Enviar novo link]
  E2 --> C
  E --> F[E-mail confirmado]
  F --> G[Ir para Notificações]
  G --> H[Fim real: após recarregar, mostra Os e-mails serão enviados para o endereço e os interruptores ligados]
  H --> I[Troca para outro endereço]
  I --> I1[Até a confirmação, os e-mails continuam indo para o endereço antigo]
  D -.->|não abre o e-mail| X1[Abandono: volta dias depois, link vencido, pede um novo]
  B -.->|fecha sem salvar| X2[Abandono: nada muda, página continua sem e-mail]
```

```yaml
journey:
  id: J-notification-address-confirmation
  name: Cadastrar e confirmar o e-mail de notificações
  value_statement: "A pessoa passa a ter um endereço confirmado para onde os avisos dos trabalhos dela vão."
  personas: [Bruno, Caio, Marina, Davi]
  entry_points:
    - url: /projects/<id> → botão "Notificações" no cabeçalho
      origin: in-app-nav
    - url: /settings/notifications
      origin: direct
    - url: /settings/notifications/confirm?token=<token>
      origin: email
  actions:
    - step: 1
      verb: abre Notificações pelo cabeçalho do projeto
      expected_observable: título Notificações, texto explicando o que os e-mails levam, campo "E-mail para notificações"
    - step: 2
      verb: informa o endereço e clica em "Enviar link de confirmação"
      expected_observable: "Aguardando confirmação" e "Enviamos um link de confirmação para <endereço>"
    - step: 3
      verb: abre o link recebido por e-mail
      expected_observable: "E-mail confirmado" com o link "Ir para Notificações"
    - step: 4
      verb: volta à página Notificações
      expected_observable: "Os e-mails serão enviados para <endereço>." e os quatro interruptores ligados
  goal:
    observable: endereço confirmado e interruptores ligados, inclusive depois de recarregar
    side_effects: [email-de-confirmacao-enviado, link-anterior-invalidado]
  true_end_state: após recarregar, a página mostra o endereço confirmado; o link usado não confirma de novo
  exit:
    natural: página Notificações ou "Voltar aos projetos"
  abandonment:
    - at_step: 3
      how: não abre o e-mail e volta mais de 24 h depois, ou abre um link antigo depois de pedir outro
      resume: vê "Este link expirou ou não é válido" e "Enviar novo link"; o endereço segue não confirmado
    - at_step: 2
      how: fecha a aba sem salvar
      resume: nada mudou
  crosses: [interface web, router notifications, fila notification_deliveries, worker de notificações, Resend]
```

## Cobertura da taxonomia

- Jornada: `NOTI-register-and-confirm-address`.
- Funcional: `NOTI-invalid-address-rejected`, `NOTI-change-confirmed-address`, `NOTI-confirmation-resend-limit`.
- Experiencial: textos de estado e foco no `CH-register-confirm-address`; leitor de tela fica no `CH-switches-keyboard-screen-reader` da jornada de preferências, que compartilha a página.
- Borda e erro: `NOTI-expired-or-replaced-link`, `NOTI-confirm-link-signed-out`, `NOTI-server-without-email-config`.
- Transversal: o botão novo no cabeçalho do projeto em 375 px e a regressão do botão "Contas de IA" ao lado ficam no `CH-register-confirm-address`; a página aberta pelo link no celular entra no `NOTI-confirm-link-signed-out`.
