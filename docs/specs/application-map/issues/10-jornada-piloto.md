# Implementar uma jornada real a partir do mapa

## Contexto

Os recursos das fases anteriores precisam ser provados juntos, em uma entrega de verdade, antes de ampliar o mapa.

Tarefa AM-10 de 12 do Application Map. O Application Map é o mapa visual da aplicação dentro do Flow Dev: o System Design é a entrada, e cada figura abre a sua própria visão.

Depende de: AM-09 (Orientar a implementação pela Visual Spec e conferir o resultado).

## Objetivo

Levar uma jornada pequena do Flow Dev do desenho à PR usando só o fluxo do mapa.

Pronto quando:

- A jornada escolhida tem até três telas e utilidade real no produto.
- Ela passa por desenho, aprovação, issue, implementação, conferência visual e reconciliação.
- O registro final lista onde o fluxo travou, o que o agente ignorou da Visual Spec e o que foi feito à mão.
- Os problemas encontrados viram issues vinculadas ao mapa.
- Há uma decisão registrada de seguir, ajustar ou parar antes da AM-11 e da AM-12.

## Restrições

- Corrigir os recursos do mapa fica para as issues abertas a partir daqui.
- Seguir `docs/specs/application-map/arquitetura.md`, produzido na AM-01.

## Contexto relevante

- A publicação do trabalho abre uma sessão que faz commits, push e PR a partir de um prompt próprio. (packages/api/src/application/services/publication/publicationPrompt.ts:11)

## Considerações de produto

- A escolha da jornada piloto é da pessoa e deve acontecer antes de criar esta issue.
