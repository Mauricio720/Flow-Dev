# CH-switches-keyboard-screen-reader: Controlar os avisos só com teclado e leitor de tela

```yaml
charter:
  id: CH-switches-keyboard-screen-reader
  mission: "Usar os interruptores, o campo e a página de desativação só com teclado e leitor de tela, conferindo nomes, estados e anúncios."
  mode: charter-with-tour
  persona:
    name: Lia
    device: laptop
    network: wifi-fast
    locale: pt-BR
  journey: J-notification-preferences-control
  scenarios: [NOTI-group-switch-persists, NOTI-unsubscribe-from-footer]
  tour: Feature Tour
  time_box_minutes: 60
  guidance:
    must_try:
      - "Percorrer a página Notificações com Tab e mudar cada interruptor com Espaço"
      - "Conferir se Aguardando confirmação, E-mail confirmado e o aviso de falha são anunciados (role=status)"
      - "Desativar pelo link do rodapé e conferir o anúncio de Notificações desativadas"
      - "Recarregar e conferir os estados lidos pelo leitor de tela"
    must_avoid: []
```
