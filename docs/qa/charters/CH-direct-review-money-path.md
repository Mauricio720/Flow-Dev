# CH-direct-review-money-path: Abrir a sessão direta com revisor e chegar à Publicação liberada sem iniciar nada

```yaml
charter:
  id: CH-direct-review-money-path
  mission: "Percorrer o caminho de valor da Issue #50 — escolher o revisor, aprovar critérios e ver a revisão corrigir e aprovar sozinha até a Publicação liberada que sobrevive a recarregar — porque é o pedido central e substitui a Revisão completa."
  mode: charter-with-tour
  persona:
    name: Marina
    device: laptop
    network: wifi-fast
    locale: pt-BR
  journey: J-direct-execution-self-review
  scenarios: [EXEC-reviewer-field-default-same, EXEC-other-reviewer-fixes-then-approves, EXEC-same-model-review-approves, EXEC-publication-waits-for-review, EXEC-qa-optional-after-review, TEST-guide-after-direct-execution]
  tour: Money Tour
  time_box_minutes: 90
  guidance:
    must_try:
      - "Abrir com Outro modelo, aprovar os critérios e não clicar mais nada até o cartão Aprovada"
      - "Abrir Ver relatório e conferir que bate com a tabela do revisao.md"
      - "Olhar a Publicação durante a rodada 1 e de novo depois da aprovação, recarregando"
      - "Repetir com Mesmo modelo da execução e conferir que o histórico não ganha sessão de revisão"
      - "Conferir a aba QA (Iniciar QA com agentes, sem Aguardando você) e a aba Teste manual gerada uma vez"
    must_avoid:
      - "Decisões de bloqueio (CH-blocked-review-decisions)"
      - "Publicar de verdade no GitHub"
```
