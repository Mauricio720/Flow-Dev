# CH-confirmation-interrupted-return: Retomar a confirmação depois de abandonar o e-mail

```yaml
charter:
  id: CH-confirmation-interrupted-return
  mission: "Abandonar a confirmação no meio, voltar por links antigos ou sem login e ver se a página explica o que houve e oferece o caminho de volta."
  mode: charter-with-tour
  persona:
    name: Caio
    device: laptop
    network: flaky
    locale: pt-BR
  journey: J-notification-address-confirmation
  scenarios: [NOTI-expired-or-replaced-link, NOTI-confirm-link-signed-out]
  tour: Interrupt Tour
  time_box_minutes: 60
  guidance:
    must_try:
      - "Pedir dois links e abrir o primeiro"
      - "Abrir o link num navegador sem login"
      - "Salvar endereços diferentes em duas abas e usar o link do primeiro"
      - "Usar Enviar novo link a partir da página de link inválido"
    must_avoid:
      - "Mover o relógio do banco para simular 24 h"
```
