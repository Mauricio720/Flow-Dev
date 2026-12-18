# CH-blocked-review-decisions: Decidir um bloqueio aceitando ou orientando e ver o laço seguir

```yaml
charter:
  id: CH-blocked-review-decisions
  mission: "Exercitar as duas decisões do cartão Bloqueada e os efeitos visíveis (aba Aguardando você, aviso no sino, nova rodada ou Publicação liberada), porque é o único ponto em que a operadora age no laço."
  mode: charter-with-tour
  persona:
    name: Caio
    device: laptop
    network: flaky
    locale: pt-BR
  journey: J-execution-review-blocked-decision
  scenarios: [EXEC-blocked-accept-pendencies, EXEC-blocked-guide-fix, EXEC-bell-notices-review-outcome]
  tour: Feature Tour
  time_box_minutes: 60
  guidance:
    must_try:
      - "Chegar ao bloqueio e conferir os motivos por critério e a aba Aguardando você"
      - "Orientar correção e achar o texto marcado como Orientação da operadora na conversa"
      - "Num trabalho novo, Aceitar pendências e conferir quem aceitou e quando depois de recarregar"
      - "Conferir no sino: bloqueio uma vez por rodada; aprovação gera EV-23; aceite não gera EV-23"
    must_avoid:
      - "E-mail/Telegram reais (blocked-verify)"
```
