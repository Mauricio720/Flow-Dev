# CH-route-switch-reviewer-choice: Escolher o revisor na troca de rota e ver a recusa de modelo fora do catálogo

```yaml
charter:
  id: CH-route-switch-reviewer-choice
  mission: "Conferir o campo do revisor no cartão de troca e a mensagem de modelo indisponível, porque são as outras portas de entrada do fluxo novo."
  mode: charter-with-tour
  persona:
    name: Marina
    device: laptop
    network: wifi-fast
    locale: pt-BR
  journey: J-direct-execution-self-review
  scenarios: [EXEC-route-switch-keeps-reviewer, EXEC-reviewer-model-left-catalog]
  tour: Feature Tour
  time_box_minutes: 30
  guidance:
    must_try:
      - "Cartão de troca PRD → Execução direta: campo presente com Mesmo modelo marcado"
      - "Confirmar com Outro modelo e ver a revisão aberta por esse agente"
      - "Modelo do revisor removido do catálogo: mensagem com da revisão e nenhuma sessão aberta"
    must_avoid:
      - "Trocar o catálogo direto no banco dev"
```
