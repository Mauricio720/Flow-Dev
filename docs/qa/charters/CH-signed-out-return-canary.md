# CH-signed-out-return-canary: As páginas privadas continuam explicando o login depois da mensagem nova

```yaml
charter:
  id: CH-signed-out-return-canary
  mission: "Abrir sem sessão as páginas privadas que a correção não deveria mudar e o link de confirmação, para ver se cada uma explica o motivo do login e guarda a volta."
  mode: charter-with-tour
  persona:
    name: Caio
    device: laptop
    network: wifi-fast
    locale: pt-BR
  journey: J-return-after-signed-out
  scenarios: [AUTH-private-page-asks-login-with-reason]
  tour: Back-Button Tour
  time_box_minutes: 30
  guidance:
    must_try:
      - "Abrir sem sessão um projeto, a página Notificações e Contas de IA"
      - "Abrir sem sessão um link de confirmação"
      - "Voltar do login e abrir de novo"
    must_avoid: []
```
