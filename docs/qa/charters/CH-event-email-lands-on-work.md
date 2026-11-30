# CH-event-email-lands-on-work: O aviso de etapa chega uma vez, à pessoa certa, e leva ao trabalho certo

```yaml
charter:
  id: CH-event-email-lands-on-work
  mission: "Verificar que um aviso de etapa chega uma única vez à operadora, só com dados do trabalho, e que Abrir o trabalho leva à tela certa, porque esse é o valor central da Issue #32."
  mode: scenario-based
  persona:
    name: Marina
    device: laptop
    network: wifi-fast
    locale: pt-BR
  journey: J-work-stage-email-alert
  scenarios: [NOTI-waiting-email-opens-work, NOTI-resolved-before-delay-no-email, NOTI-group-off-suppresses-event, NOTI-email-content-metadata-only, NOTI-stage-transition-unchanged, NOTI-real-inbox-delivery]
  tour: Feature Tour
  time_box_minutes: 90
  guidance:
    must_try:
      - "Um evento de cada grupo: pergunta do agente (Esperando você), review aprovada ou execução concluída (Etapa concluída), publicação bloqueada ou review em falha (Falhas)"
      - "Resolver uma pendência antes dos 2 min e confirmar que nenhum e-mail sai"
      - "Ler HTML e texto simples no Resend falso (GET http://127.0.0.1:3198/__emails) e procurar qualquer texto do agente"
      - "Clicar Abrir o trabalho e conferir que a tela mostra o estado descrito no assunto"
    must_avoid:
      - "Usar o next dev da porta 3000, que pode ser de outro checkout"
      - "Provocar B-01, B-03 e B-05 pelo banco; eles ficam com os testes de integração"
```
