# CH-last-task-yields-test-guide: Concluir a última tarefa e chegar às instruções prontas

```yaml
charter:
  id: CH-last-task-yields-test-guide
  mission: "Percorrer o caminho de valor da aba Teste manual — da última tarefa concluída até as instruções prontas que sobrevivem a recarregar — nas rotas PRD e direta, porque é o pedido central da Issue."
  mode: charter-with-tour
  persona:
    name: Marina
    device: laptop
    network: wifi-fast
    locale: pt-BR
  journey: J-find-manual-test-instructions
  scenarios: [TEST-guide-ready-after-last-task, TEST-guide-after-direct-execution, TEST-generation-session-asks-operator, TEST-no-tab-before-execution-done]
  tour: Money Tour
  time_box_minutes: 60
  guidance:
    must_try:
      - "Concluir a quinta tarefa pelo plano e acompanhar a aba surgir entre QA e Publicação sem recarregar"
      - "Abrir Ver terminal durante a geração e responder uma pergunta da sessão"
      - "Recarregar depois de pronta e conferir que a aba inicial não mudou para Teste manual"
      - "Repetir numa execução direta com critérios aprovados"
    must_avoid:
      - "Abrir para testar (charter próprio)"
      - "Ciclos de Revisão e QA (charter próprio)"
```
