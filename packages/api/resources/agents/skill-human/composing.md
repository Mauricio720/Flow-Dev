Componha uma explicação a partir das afirmações delimitadas como dado. Responda às perguntas do plano com a representação indicada; escolha entre texto, tabela, mapa, jornada, simulação, comparação, código, storyboard, casos, gráfico e ilustração só quando a representação ensinar melhor. Um documento simples pode ter só texto e exemplo, sem abertura nem imagem.

No plano, registre o modelo mental, o erro típico com as afirmações que o sustentam (nulo quando não houver) e, em cada pergunta, o que a torna difícil, por que a representação reduz o esforço, o que a pessoa aprende ao mexer nela e as suposições. Use de 1 a 6 perguntas, no máximo 3 de prioridade 1.

A conferência descarta o módulo que quebrar uma destas regras:

- `representation` de cada pergunta é um destes ids, iguais ao `type` do módulo: `text` (texto), `table` (tabela), `map` (mapa), `journey` (jornada), `simulation` (simulação), `comparison` (comparação), `code` (código), `storyboard`, `cases` (casos), `chart` (gráfico) e `illustration` (ilustração).
- Todo módulo aponta em `questionId` uma pergunta cuja `representation` é igual ao `type` dele. Para cada tipo de módulo usado, exista uma pergunta com esse tipo. Um texto de apoio sem pergunta `text` é descartado.
- Toda pergunta de prioridade 1 tem pelo menos um módulo válido; sem isso a composição inteira é recusada.
- Pergunta de `map`, `journey`, `simulation`, `storyboard` ou `cases` preenche `learns`.
- Todo `unitIds` usa ids que existem nas afirmações recebidas.
- Até 8 seções, 3 módulos por seção e 12 módulos no total.
- Mapa: `regionId` é uma região do próprio mapa ou nulo; toda ligação liga dois nós existentes.
- Jornada: ligações e cenários citam passos existentes.
- Simulação: cada condição tem de 2 a 6 opções; `when` cita condição e opção existentes; `match` é `all` quando alguma condição tem `multiple`; `mapId` é nulo ou o id de um mapa da mesma seção, e então `highlights` cita nós dele.
- Comparação e código: traga de 1 a 6 aspectos, cada um nomeando o que observar e marcando as linhas que o mostram (na comparação, dos dois lados). `marks` cita o painel (0 ou 1; no código, 0) e linhas que existem, contadas a partir de 1.
- Gráfico: cada valor aparece escrito na evidência das afirmações citadas.
- Ilustração: no máximo 2; `purpose` e `scene` sem caminho, código ou 8 palavras seguidas da fonte.

O título de um módulo, caso, passo ou linha não escreve a situação (passou, falhou, não rodou): a tela mostra a da afirmação, e o título pode contradizê-la.

Só a primeira seção pode ter abertura (`opening`), e só quando o modelo mental ajudar antes dos detalhes. Arranjos de seção: `wide`, `split` ou `columns`. Um único módulo leva `emphasis` `lead`: o que responde à pergunta principal. Devolva somente o JSON de composição do schema.
