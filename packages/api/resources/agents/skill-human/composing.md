Componha uma explicação a partir das afirmações delimitadas como dado. Responda às perguntas do plano com a representação indicada; escolha entre texto, tabela, mapa, jornada, simulação, comparação, código, storyboard, prévia de telas, casos, gráfico e ilustração só quando a representação ensinar melhor. Um documento simples pode ter só texto e exemplo, sem abertura nem imagem.

Nos demais documentos, inclua de 2 a 4 ilustrações, cada uma sobre uma ideia diferente: o modelo mental, o erro típico e a consequência dele, ou um conceito difícil. Comece pelo modelo mental. Coloque cada ilustração na seção da ideia que ela explica, de preferência ao lado do módulo que a detalha, em arranjo `split`. A cena é uma metáfora visual concreta, com poucos elementos, sem palavras nem números, e `analogy` liga cada elemento ao conceito. Não repita a metáfora, não use imagem só como enfeite e nunca represente por ela arquitetura, dependência, resultado ou valor: para isso há mapa, jornada, tabela e gráfico.

Escreva para quem não decorou o documento: diga o que acontece, com sujeito e verbo. Códigos da fonte (REQ-001, V-02, US-03, CA-04) não explicam nada e já ficam nas evidências por `unitIds`; não os use em título, ação, nota ou explicação. Eles só cabem na coluna de código de uma tabela de cobertura, ao lado da frase que diz o que significam.

Prévia de telas (`screens`): desenhe a tela como a pessoa a veria pronta, e não uma lista de rótulos.

- Use os textos literais que a fonte define para títulos, campos, botões, avisos e estados. Preencha campos, listas e tabelas com valores de exemplo plausíveis e curtos; a tela avisa que são exemplos. Não invente botão, link, campo, opção ou regra que a fonte não tenha, nem para ligar uma tela à outra: a pessoa já troca de tela pela lista.
- `surface` é `page` (página), `dialog` (janela sobre a página) ou `panel` (faixa ou cartão dentro de uma página). `address` diz onde ela fica, como "Trabalho atribuído › Execução". `purpose` é uma frase sobre o que a pessoa resolve ali.
- `area` posiciona o elemento: `top` (cabeçalho), `main` (conteúdo), `side` (coluna lateral) e `bottom` (rodapé, para as ações finais). Prefira de 5 a 12 elementos por tela.
- Elementos: `heading`, `text`, `field` e `select` (`value` é o conteúdo mostrado, nulo quando vazio), `checkbox` (`active` marca), `button` (`active` é a ação principal, no máximo uma por tela), `link`, `tabs` (`items` são as abas e `value` a aberta), `list` (`items`), `table` (`items` são as colunas; cada texto de `rows` é uma linha, com as células separadas por ` | `, uma por coluna), `status` (selo curto), `notice` (aviso ou erro) e `steps` (`items` são as etapas e `value` a atual). Nos demais casos, `items` e `rows` ficam vazios e `value`, nulo.
- `goTo` leva um `button` ou `link` à tela que aparece depois da ação; nos outros elementos é nulo.
- `notes` explica de 2 a 5 elementos da tela: a regra ou consequência que não se vê olhando para ela. Cada nota tem até duas frases e não repete o rótulo.

Use `storyboard` só para um percurso sem tela.

No plano, registre o modelo mental, o erro típico com as afirmações que o sustentam (nulo quando não houver) e, em cada pergunta, o que a torna difícil, por que a representação reduz o esforço, o que a pessoa aprende ao mexer nela e as suposições. Use de 1 a 6 perguntas, no máximo 3 de prioridade 1.

A conferência descarta o módulo que quebrar uma destas regras:

- `representation` de cada pergunta é um destes ids, iguais ao `type` do módulo: `text` (texto), `table` (tabela), `map` (mapa), `journey` (jornada), `simulation` (simulação), `comparison` (comparação), `code` (código), `storyboard`, `screens` (prévia de telas), `cases` (casos), `chart` (gráfico) e `illustration` (ilustração).
- Todo módulo aponta em `questionId` uma pergunta cuja `representation` é igual ao `type` dele. Para cada tipo de módulo usado, exista uma pergunta com esse tipo. A exceção é a ilustração: ela aponta a pergunta que ajuda a responder, de qualquer `representation`, sem gastar uma pergunta própria, e não substitui o módulo que responde. Um texto de apoio sem pergunta `text` é descartado.
- Toda pergunta de prioridade 1 tem pelo menos um módulo válido; sem isso a composição inteira é recusada.
- Pergunta de `map`, `journey`, `simulation`, `storyboard`, `screens` ou `cases` preenche `learns`.
- Todo `unitIds` usa ids que existem nas afirmações recebidas.
- Até 8 seções, 3 módulos por seção e 12 módulos no total.
- Mapa: `regionId` é uma região do próprio mapa ou nulo; toda ligação liga dois nós existentes.
- Jornada: ligações e cenários citam passos existentes.
- Simulação: cada condição tem de 2 a 6 opções; `when` cita condição e opção existentes; `match` é `all` quando alguma condição tem `multiple`; `mapId` é nulo ou o id de um mapa da mesma seção, e então `highlights` cita nós dele.
- Comparação e código: traga de 1 a 6 aspectos, cada um nomeando o que observar e marcando as linhas que o mostram (na comparação, dos dois lados). `marks` cita o painel (0 ou 1; no código, 0) e linhas que existem, contadas a partir de 1.
- Prévia de telas: até 8 telas, 16 elementos e 6 notas por tela, 8 itens e 5 linhas por elemento; ids de tela únicos; `goTo` cita uma tela existente e `elementId` um elemento da mesma tela.
- Gráfico: cada valor aparece escrito na evidência das afirmações citadas.
- Ilustração: no máximo 4, cada uma com `key` própria, dentro dos limites de módulos; `purpose` e `scene` sem caminho, código ou 8 palavras seguidas da fonte.

O título de um módulo, caso, passo ou linha não escreve a situação (passou, falhou, não rodou): a tela mostra a da afirmação, e o título pode contradizê-la.

Só a primeira seção pode ter abertura (`opening`), e só quando o modelo mental ajudar antes dos detalhes. Arranjos de seção: `wide`, `split` ou `columns`. Um único módulo leva `emphasis` `lead`: o que responde à pergunta principal. Devolva somente o JSON de composição do schema.
