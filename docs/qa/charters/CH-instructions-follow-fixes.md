# CH-instructions-follow-fixes: Ver as instruções acompanharem as correções da Revisão e do QA

```yaml
charter:
  id: CH-instructions-follow-fixes
  mission: "Deixar ciclos de Revisão e de QA terminarem com e sem correção, com a aba aberta em duas abas do navegador, para ver se as instruções se refazem só quando devem e se a versão exibida é sempre a certa."
  mode: charter-with-tour
  persona:
    name: Caio
    device: laptop
    network: wifi-fast
    locale: pt-BR
  journey: J-instructions-follow-fixes
  scenarios: [TEST-regenerates-after-review-fix, TEST-no-regeneration-without-fix, TEST-failed-regeneration-keeps-version, TEST-regeneration-queue-single]
  tour: Multi-Tab Tour
  time_box_minutes: 90
  guidance:
    must_try:
      - "Manter a aba Teste manual aberta numa aba do navegador e a Revisão na outra enquanto o ciclo corrige"
      - "Terminar um QA aprovado sem correção e conferir que a data não muda"
      - "Fazer a nova geração falhar e conferir a frase com a versão anterior"
      - "Tentar dois términos de ciclo durante uma geração lenta"
    must_avoid:
      - "Mudar a regra de aba inicial ou das notificações (fora de escopo da spec)"
```
