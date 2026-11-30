# CH-confirmation-garbage-input: Maltratar o campo de e-mail

```yaml
charter:
  id: CH-confirmation-garbage-input
  mission: "Tentar endereços malformados, longos, colados com espaços e pedidos repetidos para ver se o cadastro recusa com clareza e nunca envia nada indevido."
  mode: charter-with-tour
  persona:
    name: Marina
    device: laptop
    network: wifi-fast
    locale: pt-BR
  journey: J-notification-address-confirmation
  scenarios: [NOTI-invalid-address-rejected, NOTI-confirmation-resend-limit]
  tour: Garbage Tour
  time_box_minutes: 30
  guidance:
    must_try:
      - "Endereço sem domínio, sem ponto no domínio, com 255 caracteres, com espaços nas pontas e em maiúsculas"
      - "Clicar duas vezes rápido em Enviar link de confirmação"
      - "Pedir seis links na mesma hora e contar os e-mails no Resend falso"
    must_avoid: []
```
