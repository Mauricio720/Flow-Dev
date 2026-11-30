# CH-delivery-failure-date: Entender quando um e-mail não foi entregue

```yaml
charter:
  id: CH-delivery-failure-date
  mission: "Provocar uma recusa definitiva do provedor e ver se a página informa a falha com data e hora corretas no horário local e se o aviso some depois de uma entrega."
  mode: charter-with-tour
  persona:
    name: Caio
    device: laptop
    network: wifi-fast
    locale: pt-BR
  journey: J-notification-preferences-control
  scenarios: [NOTI-delivery-failure-notice]
  tour: Locale Tour
  time_box_minutes: 30
  guidance:
    must_try:
      - "Subir o worker com uma RESEND_API_KEY diferente da do Resend falso para receber 401"
      - "Ver a data com o navegador em America/Sao_Paulo e em outro fuso"
      - "Voltar a chave certa, provocar um envio e ver o aviso sumir"
    must_avoid:
      - "Esperar as três tentativas temporárias reais (1 min + 5 min); elas ficam com notification-dispatch-retry.test.ts"
```
