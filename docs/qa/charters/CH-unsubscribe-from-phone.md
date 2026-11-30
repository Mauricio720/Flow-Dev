# CH-unsubscribe-from-phone: Desativar os avisos pelo celular a partir do e-mail

```yaml
charter:
  id: CH-unsubscribe-from-phone
  mission: "Abrir no celular o link de desativar do rodapé e usar voltar e avançar para ver se a página nunca desativa sem confirmação nem fica num estado confuso."
  mode: charter-with-tour
  persona:
    name: Davi
    device: phone-small
    network: 4g
    locale: pt-BR
  journey: J-notification-preferences-control
  scenarios: [NOTI-unsubscribe-link-after-reenable, NOTI-unsubscribe-from-footer]
  tour: Back-Button Tour
  time_box_minutes: 30
  guidance:
    must_try:
      - "Abrir o link em 375 px por toque"
      - "Voltar depois de Notificações desativadas e confirmar de novo"
      - "Religar no laptop e abrir de novo o mesmo link no celular"
    must_avoid: []
```
