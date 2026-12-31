# Revisão da execução: arquitetura do Application Map

Issue #81 · Critérios: `docs/specs/application-map/criterios.md` (versão 1) · Rodada 2 · Data: 2026-12-30

veredito: aprovada

| Critério | Situação | Evidência ou motivo |
| --- | --- | --- |
| CA-01 | cumprido | `docs/specs/application-map/arquitetura.md` existe, com o inventário na seção 1 e as decisões na seção 2 |
| CA-02 | cumprido | `arquitetura.md`, seções 1.1 a 1.8: as sete áreas estão cobertas, e os 53 pontos do inventário trazem arquivo, linha, o que o código faz e a tarefa. A pendência da rodada 1 foi corrigida: `issues/03-issues-vinculadas-ao-mapa.md:53` cita `taskPublicationController.ts:22`, onde começa `publish` |
| CA-03 | cumprido | `arquitetura.md`, DEC-01 a DEC-07: todas têm escolha, alternativa descartada com motivo e consequência, e o conteúdo é o listado no critério |
| CA-04 | cumprido | `arquitetura.md`, DEC-09: ts-morph na AM-05; descartados a API do TypeScript e o oxc-parser, com motivo |
| CA-05 | cumprido | `arquitetura.md`, DEC-08: aviso, vínculo a qualquer momento, fluxo igual ao de hoje e por que a obrigação não a alcança. A AM-03 e a AM-04 dizem o mesmo |
| CA-06 | cumprido | Leitura do diff e busca em AM-02 a AM-12 e no `README.md`: nenhuma contradição nem pergunta já respondida em aberto. A seção 3 lista o que mudou por tarefa e as quatro iguais (AM-07 a AM-10), confirmadas com `git diff` |
| CA-07 | cumprido | `arquitetura.md`, seção 2 (origem das decisões, com a DEC-04 e as deduções marcadas como do agente) e seção 4 (aprovação final por uma pessoa) |
| CA-08 | cumprido | `git status --porcelain`: só arquivos de `docs/specs/application-map/`; a branch não tem commits próprios |

## Correções da rodada anterior

- **CA-02:** corrigido. A referência trocada foi a única mudança na frase, e a linha 27 não é mais citada em nenhuma tarefa nem na arquitetura.

## Verificação executada

- Script de referências: 63 referências distintas no documento, nas tarefas e no README, todas com arquivo e linha existentes e não vazios. Eram 64; a corrigida coincide com uma que já existia.
- Comparação de cada citação com a linha do código: nenhuma divergência.
- Script das decisões: as nove têm escolha, descartado e consequência.
- `git status --porcelain`, `git diff --stat` e `git diff --check`: sem mudanças fora da pasta e sem erros de espaço.
- Testes, typecheck, lint e e2e não se aplicam: nenhum pacote foi alterado.
