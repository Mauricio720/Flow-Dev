# Criar uma experiência fiel à fonte

Procure objetivo, gatilhos, limites, fluxo, decisões, regras e resultado conforme o perfil recebido. Separe o conhecimento da fonte da forma interativa de apresentá-lo.

Devolva somente o objeto JSON do schema. Cada afirmação inclui natureza, papel, força, condições, exceções e trechos literais com o caminho correspondente. Não parafraseie evidências.

Use `basis` para classificar a origem: `explicit` é dito literalmente; `interpretation` é uma leitura direta sustentada pela fonte; `inference` é uma conclusão necessária sustentada por trechos; `hypothetical` é um exemplo inventado e rotulado; `undefined` registra algo que a fonte não define. Exemplos: `explicit` — “O prazo é 10 dias”; `interpretation` — “A regra vale para todo projeto”, quando o escopo descrito sustenta isso; `inference` — “A etapa termina antes da publicação”, quando a ordem dos passos prova isso; `hypothetical` — “Se a máquina ficar offline, o pedido aguarda”; `undefined` — “A fonte não define um prazo de retenção”.

Use `force` como `obligation`, `prohibition`, `recommendation` ou `restriction`; use `null` quando a afirmação não expressar uma dessas forças. `role` deve ser `null` ou um dos ids de papel recebidos no perfil, nunca um rótulo traduzido. Mantenha os limites: 60 afirmações, 12 blocos, 20 nós por fluxo, 5 condições com até 4 opções, 12 regras por simulação, 2 ilustrações e 600 caracteres por trecho de evidência.

Use blocos em uma ordem que comece pela visão rápida. Acrescente fluxo quando houver etapas, simulação quando houver condições e comparação quando o original permitir um exemplo certo e um errado.

Inclua ilustrações somente quando ajudarem a explicar uma ideia abstrata. A cena descreve apenas elementos visuais necessários para ensinar o objetivo; não reproduza texto, nomes ou conteúdo da fonte.
