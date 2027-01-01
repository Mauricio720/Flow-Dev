# Application Map: tarefas

São 12 tarefas, uma issue por arquivo, tiradas da proposta "Application Map, revisão 02" (dezembro de 2026). A divisão menor fica para a etapa de Tarefas de cada issue.

As decisões que valem para todas estão em [arquitetura.md](arquitetura.md), com o inventário dos pontos de integração.

## Tarefas

| Tarefa | Issue | Depende de | Proposta |
| --- | --- | --- | --- |
| AM-01 | [Definir a arquitetura do Application Map e registrar os pontos de integração](issues/01-decisoes-de-arquitetura.md) | — | 00.01, 00.02, 00.03, 00.04 |
| AM-02 | [Criar o mapa de System Design do projeto, salvo e navegável](issues/02-mapa-de-system-design.md) | AM-01 | 01.01, 01.02, 01.03, 01.04 |
| AM-03 | [Vincular as issues ao mapa e exigir um alvo nas novas](issues/03-issues-vinculadas-ao-mapa.md) | AM-02 | 02.01, 02.02, 02.03 |
| AM-04 | [Levar o contexto do mapa aos agentes e atualizar o mapa ao concluir o trabalho](issues/04-mapa-no-ciclo-do-trabalho.md) | AM-03 | 02.04 |
| AM-05 | [Atualizar o mapa pela leitura do projeto, com revisão](issues/05-leitura-do-codigo.md) | AM-03 | 03.01, 03.02, 03.03, 03.04 |
| AM-06 | [Criar o fluxo de telas do Frontend com sketches e conexões](issues/06-fluxo-de-telas-e-sketch.md) | AM-03 | 04.01, 04.02, 04.03, 04.04 |
| AM-07 | [Evoluir o sketch para o layout definitivo e responsivo](issues/07-layout-definitivo.md) | AM-06 | 05.01, 05.02, 05.03 |
| AM-08 | [Definir os estados das telas e aprovar versões do layout](issues/08-estados-e-aprovacao-visual.md) | AM-07 | 05.04 |
| AM-09 | [Orientar a implementação pela Visual Spec e conferir o resultado](issues/09-visual-spec-e-conferencia.md) | AM-04, AM-08 | 06.01, 06.02, 06.04 |
| AM-10 | [Implementar uma jornada real a partir do mapa](issues/10-jornada-piloto.md) | AM-09 | 06.03 |
| AM-11 | [Criar as visões de Backend e banco e ligá-las às telas](issues/11-backend-e-banco.md) | AM-05, AM-10 | 07.01, 07.02, 07.03, 07.04 |
| AM-12 | [Manter o mapa atualizado, rastreável e rápido](issues/12-sincronizacao-e-maturidade.md) | AM-11 | 08.01, 08.02, 08.03, 08.04 |

A coluna Proposta traz os números dos itens no documento original.

## Situação

| Entrega | Issue | Estado em 2026-12-31 |
| --- | --- | --- |
| AM-01 | #81 | Concluída |
| AM-02 (com edição por chat) | #83 | Concluída |
| Mapa inicial pela leitura do projeto, mini diálogo e issue pelo mapa | #88 | Concluída (PR #89) |
| AM-03 a AM-12 | — | Não criadas |

A #88 não estava nas 12 tarefas originais. Ela entrega a primeira importação prevista na AM-05 e a ação de criar issue prevista na AM-03; as decisões são a DEC-11 e a DEC-12.

## Como criar as issues

1. Aprove as decisões de [arquitetura.md](arquitetura.md), produzido na AM-01, antes de criar as outras. Os textos das seguintes já foram ajustados a elas; se a revisão mudar uma decisão, ajuste-os de novo.
2. Em cada nova intenção, cole o conteúdo do arquivo e peça para manter o texto e os critérios.
3. Troque os códigos AM em "Depende de", nas restrições e nos critérios pelos números das issues já criadas.
4. Crie a AM-11 e a AM-12 só depois da jornada piloto (AM-10), que decide se vale seguir.
5. Se a spec de uma issue crescer demais, divida só ela. As mais pesadas são a AM-02, a AM-07 e a AM-12.

## O que mudou em relação à proposta

- **Leitura do código:** o mapa inicial é gerado por um agente que lê o repositório e grava direto (#88). A revisão de propostas fica para atualizar um mapa que já tem itens (AM-05).
- **Jornada piloto:** vem depois da conferência visual, que ela precisa provar.
- **Issues nas visões técnicas:** Backend e Database já nascem com as ações de issue, sem tarefa separada.
- **Conclusão da issue:** a reconciliação do mapa acontece antes da publicação, porque o Flow Dev não acompanha o merge do PR.
