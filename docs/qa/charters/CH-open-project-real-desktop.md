# CH-open-project-real-desktop: Abrir para testar no desktop de verdade

```yaml
charter:
  id: CH-open-project-real-desktop
  mission: "Confirmar no desktop da operadora que o clique abre um terminal real na pasta, roda os passos, abre o VS Code e leva o navegador à URL, e que um passo que falha deixa o shell aberto."
  mode: charter-with-tour
  persona:
    name: Marina
    device: laptop
    network: wifi-fast
    locale: pt-BR
  journey: J-open-project-for-testing
  scenarios: [TEST-open-project-real-desktop]
  tour: Feature Tour
  time_box_minutes: 30
  guidance:
    must_try:
      - "Rodar o servidor sem FLOW_DEV_E2E_DESKTOP_LAUNCHER_LOG e com display"
      - "Usar instruções com um passo que falha de propósito"
      - "Esperar o app responder depois de 40 s e ver o navegador abrir"
    must_avoid:
      - "Rodar sem display: vira blocked-verify, não falha"
```
