# CH-register-confirm-address: Cadastrar e confirmar o endereço a partir do cabeçalho do projeto

```yaml
charter:
  id: CH-register-confirm-address
  mission: "Percorrer o cadastro e a confirmação do e-mail como alguém que só quer ser avisado, a partir do botão novo no cabeçalho, até ver o endereço confirmado depois de recarregar."
  mode: charter-with-tour
  persona:
    name: Bruno
    device: laptop
    network: wifi-fast
    locale: pt-BR
  journey: J-notification-address-confirmation
  scenarios: [NOTI-register-and-confirm-address, NOTI-change-confirmed-address, NOTI-server-without-email-config]
  tour: Feature Tour
  time_box_minutes: 60
  guidance:
    must_try:
      - "Entrar pelo botão Notificações do cabeçalho do projeto e voltar por Voltar aos projetos"
      - "Conferir o cabeçalho do projeto em 375 px com Contas de IA e Notificações lado a lado"
      - "Trocar o endereço confirmado e conferir para onde vai o aviso seguinte"
      - "Subir o servidor sem RESEND_API_KEY e NOTIFICATION_EMAIL_FROM e ver o aviso de envio não configurado"
    must_avoid:
      - "Medir o vencimento de 24 h do link"
```
