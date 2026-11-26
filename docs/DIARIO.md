# Diário de aprendizagem — 12 Notas

> **Como usar este diário:** ele registra o que foi construído e os conceitos
> estudados em cada sprint. A escrita abaixo é um **rascunho inicial**, feito a
> partir das explicações dadas durante o projeto. Ajuste as frases para refletir
> o que você realmente entendeu, o que ainda confunde e o que quer praticar.
>
> Uma boa entrada responde a três perguntas:
> 1. O que eu entendi bem?
> 2. O que ainda me deixou dúvida?
> 3. O que eu faria diferente ou quero aprender depois?

---

## Sprint 1 — Fundação e dados

**O que construí:** o modelo de dados, o salvamento no navegador, a navegação
principal e a tela de primeiro uso.

### Conceitos que aprendi

- **Objeto e array:** um objeto guarda informações com nome (`titulo`,
  `duracao`); um array é uma lista ordenada de coisas. Uma rotina é um objeto
  com uma lista de exercícios dentro.
- **`id` único:** cada rotina e cada sessão recebem um código próprio. Serve
  para o app saber exatamente qual item editar ou excluir, mesmo que dois
  tenham o mesmo nome.
- **`localStorage`:** é um “caderninho” que o navegador guarda no aparelho. Os
  dados não vão para a nuvem e continuam lá depois de fechar a aba.
- **JSON:** é o formato de texto usado para guardar e transportar esses dados.
  `JSON.stringify` transforma objeto em texto; `JSON.parse` faz o caminho de
  volta. É o mesmo formato do arquivo de backup.
- **`try/catch`:** é uma rede de proteção. O código tenta fazer algo dentro do
  `try`; se der erro, o `catch` assume em vez de quebrar a tela.
- **Componente e estado:** a interface é montada por peças reaproveitáveis
  (componentes). O estado é a memória que muda enquanto o app está aberto.
- **Primeira execução:** uma condição no estado (`onboardingDone`) decide se o
  app mostra a tela de boas-vindas ou a tela normal.

### Dúvidas que apareceram (e respostas curtas)

- **Se os dados ficam no navegador, eles somem se eu limpar o cache?**
  Sim. Por isso existe o backup manual em `.json`.
- **Por que guardar uma versão do formato (`version: 1`)?**
  Para que, no futuro, o app saiba ler dados antigos e convertê-los sem perder
  nada.
- **O que acontece se o JSON estiver corrompido?**
  O `try/catch` evita que o app quebre; ele começa com dados vazios e avisa.

### Como isso aparece no app

O nome digitado no primeiro uso aparece na saudação; a rotina de exemplo pode
ser editada ou excluída; ao recarregar, tudo continua no lugar.

**Próximo passo na época:** aprender a listar e editar rotinas.

---

## Sprint 2 — Rotinas

**O que construí:** a lista de rotinas, o editor com catálogo de exercícios,
duplicar/arquivar/excluir e a tela de detalhe.

### Conceitos que aprendi

- **`map`:** percorre uma lista e transforma cada item em um pedaço de tela.
  É assim que uma lista de rotinas vira uma lista de cartões.
- **`filter`:** cria uma lista nova só com os itens que passam em uma condição.
  É usado para separar rotinas ativas das arquivadas.
- **Props:** são os “parâmetros” que um componente recebe. A lista de rotinas
  recebe os dados e os avisos de clique de quem está acima dela.
- **Formulário controlado:** o valor do campo fica no estado do React. O que
  aparece na tela e o que o app sabe são sempre a mesma coisa.
- **Validação:** antes de salvar, o app confere título e pelo menos um
  exercício. Sem isso, não avança.
- **Imutabilidade:** em vez de alterar a lista original, criamos uma lista
  nova. Isso evita efeitos colaterais difíceis de rastrear.
- **Cópia profunda:** ao duplicar uma rotina, os exercícios também precisam ser
  copiados. Se só copiássemos a “capa”, as duas rotinas compartilhariam os
  mesmos itens.
- **Confirmação:** excluir não pode ser silencioso. A pessoa precisa confirmar
  e saber que o histórico continua.

### Dúvidas que apareceram (e respostas curtas)

- **Por que cada exercício guarda `exerciseId` e também o nome?**
  O `id` liga o item ao catálogo; o nome garante que a rotina continue legível
  mesmo se o catálogo mudar.
- **Arquivar é o mesmo que excluir?**
  Não. Arquivar esconde da lista principal, mas mantém tudo. Excluir remove a
  rotina; as sessões antigas continuam no histórico.
- **Por que o editor precisa de confirmação ao cancelar?**
  Porque alterações não salvas seriam perdidas sem aviso.

### Como isso aparece no app

Criar “Aquecimento 15 min” com três exercícios, duplicar, editar o título,
arquivar, desarquivar e excluir — sempre com retorno visual.

**Próximo passo na época:** transformar a rotina em uma sessão cronometrada.

---

## Sprint 3 — Sessão de prática

**O que construí:** iniciar sessão, cronômetro por exercício, salvar a sessão,
anotação e saída com confirmação.

### Conceitos que aprendi

- **`useState`:** guarda valores que mudam e fazem a tela se atualizar, como o
  tempo decorrido e o exercício atual.
- **`useRef`:** guarda um valor entre renderizações sem provocar nova
  renderização. Foi usado para o último instante do cronômetro e para evitar
  concluir a sessão duas vezes.
- **`useEffect`:** executa algo depois que a tela mudou. O cronômetro usa um
  efeito para ligar o `setInterval`.
- **Limpeza de efeito:** todo `setInterval` precisa ser desligado no `return`
  do efeito. Sem isso, vários cronômetros poderiam rodar ao mesmo tempo.
- **Timestamp em vez de contador:** em vez de somar “1 segundo” a cada
  segundo, o app compara o horário real. Se o navegador atrasar, o próximo
  cálculo compensa a diferença.
- **Arredondamento:** o total da sessão é arredondado para minutos inteiros,
  mas o tempo por exercício é guardado em segundos.
- **Persistência:** concluir a sessão grava um objeto novo no histórico e
  atualiza os totais.
- **Confirmação de saída:** sair no meio descarta o tempo; por isso o app
  pergunta antes.

### Dúvidas que apareceram (e respostas curtas)

- **Por que não usar só um contador que soma 1?**
  Porque ele atrasa quando a aba fica em segundo plano ou o aparelho economiza
  bateria. O horário real não atrasa.
- **O que acontece se eu concluir com menos de 1 minuto?**
  O app pergunta se você quer salvar assim mesmo ou continuar praticando.
- **Por que o último exercício duplicava ao continuar e concluir de novo?**
  Porque o resultado era guardado antes de saber se a sessão seria salva.
  Corrigimos para gravar uma única vez.

### Como isso aparece no app

Praticar, pausar, retomar, avançar, escrever uma anotação e concluir. O detalhe
mostra o total, os exercícios, o tempo de cada um e o BPM usado.

**Próximo passo na época:** usar os dados salvos para mostrar progresso real.

---

## Sprint 4 — Progresso real

**O que construí:** métricas do Hoje, ofensiva, gráfico semanal, histórico com
filtros e detalhe da sessão.

### Conceitos que aprendi

- **`reduce`:** percorre uma lista e acumula um resultado. É usado para somar
  minutos e contar sessões.
- **Derivação de estado:** os números do painel não ficam salvos à parte; eles
  são calculados a partir das sessões. Assim, nunca ficam “desatualizados”.
- **Filtro por data:** comparar datas em texto (`AAAA-MM-DD`) é simples e
  confiável para separar 7 dias, 30 dias ou tudo.
- **Ofensiva (streak):** conta dias consecutivos com pelo menos uma sessão.
  A regra precisa considerar hoje ou ontem para não “quebrar” antes da prática
  do dia.
- **Agregação:** o gráfico semanal soma os minutos de cada dia da semana.
  Dias sem prática aparecem como zero.
- **Biblioteca de gráfico:** o `recharts` desenha as barras; ainda assim,
  mantemos texto e rótulos para acessibilidade.
- **Dados retrocompatíveis:** sessões antigas não têm tempo por exercício.
  Em vez de fingir que têm, o detalhe mostra “Tempo não registrado”.

### Dúvidas que apareceram (e respostas curtas)

- **Por que o total é arredondado e o tempo por exercício não?**
  Porque o total é uma leitura rápida (“25 min”); o detalhe precisa de
  precisão para mostrar onde o tempo foi gasto.
- **A ofensiva conta o dia de hoje mesmo sem praticar?**
  A regra foi definida para não punir quem ainda vai praticar no dia.
- **Por que o histórico não guarda o nome do exercício só uma vez?**
  Porque ele guarda uma cópia do nome no momento da sessão. Se a rotina mudar
  depois, o histórico continua fiel ao que foi praticado.

### Como isso aparece no app

Praticar em dias diferentes e ver ofensiva, recorde, gráfico e histórico
coerentes. Abrir uma sessão antiga e encontrar os nomes sem os tempos.

**Próximo passo na época:** somar metrônomo, backup e polimento.

---

## Sprint 5 — Metrônomo, backup e polimento

**O que construí:** metrônomo com memória por rotina, exportar/importar backup,
responsividade, avisos padronizados e o checklist final.

### Conceitos que aprendi

- **Web Audio API:** o navegador consegue gerar som sem arquivo de áudio. O
  metrônomo cria cliques curtos e agenda os próximos com antecedência para não
  falhar.
- **Lookahead:** em vez de tocar “na hora”, o motor agenda alguns cliques à
  frente. Isso deixa o ritmo estável mesmo se a tela engasgar.
- **Memória por rotina:** os ajustes de BPM, compasso e volume são salvos na
  sessão. A próxima sessão da mesma rotina começa com eles; a prática livre tem
  memória própria.
- **`Blob` e download:** o backup é montado como um arquivo de texto na
  memória e entregue ao navegador para baixar.
- **Validação de importação:** antes de substituir tudo, o app confere o
  formato, a versão e mostra quantas rotinas e sessões existem no arquivo.
- **Responsividade:** a mesma tela se adapta a 390 px, 768 px e paisagem. O
  alvo de toque mínimo é 44 px, porque dedo não é ponteiro de mouse.
- **Toast:** aviso rápido e padronizado, com ícone, título, explicação e botão
  de fechar. Verde é sucesso, azul é informação e vermelho é erro.
- **Confirmação própria:** no lugar da janelinha cinza do navegador, o app tem
  uma janela com foco em “Cancelar”, Esc para fechar e Tab preso dentro dela.
- **Lint:** revisor automático de código. Aponta padrões suspeitos; um aviso
  não é necessariamente um erro.
- **Build:** empacota e otimiza o app para publicação. “Build concluído”
  significa que o site final foi montado sem erro.
- **Console do navegador:** painel técnico (F12 → Console) que mostra erros,
  avisos e mensagens. “Nenhum erro no console” significa que nada quebrou
  silenciosamente no roteiro testado.
- **Git e commit:** o commit é uma foto do projeto em um momento, com
  mensagem. Arquivo “fora do commit” continua salvo no disco, mas não entra no
  histórico oficial.

### Dúvidas que apareceram (e respostas curtas)

- **Por que não usar arquivos de som no metrônomo?**
  Porque gerar o som no navegador evita downloads, direitos autorais e
  variação de qualidade entre aparelhos.
- **Se eu trocar de celular, os dados vão junto?**
  Não automaticamente. O caminho é exportar o backup e importar no novo
  aparelho.
- **Importar backup substitui tudo?**
  Sim. Por isso o app mostra o que será substituído e pede confirmação.
- **O que é o aviso de lint em `src/App.jsx`?**
  É uma sugestão técnica sobre atualizar estado dentro de um efeito. O app
  funciona; é uma melhoria para depois.
- **Por que o arquivo de ideias ficou fora do commit?**
  Porque são anotações pessoais de uma fase futura. Misturar com o checklist
  final deixaria o histórico confuso.

### Como isso aparece no app

O metrônomo lembra o andamento da rotina; o backup protege os dados; o app
funciona no celular; e nenhuma ação importante acontece sem aviso.

**Próximo passo:** usar o app por alguns dias antes de planejar a Fase 2.

---

## Fechamento da Fase 1

**O que ficou pronto:** um app pessoal que registra treinos, mostra progresso,
guarda backup e funciona no celular e no computador, sem login e sem nuvem.

**O que aprendi de mais importante:**

1. Dados bem definidos evitam problemas em todas as telas.
2. Salvar no navegador é simples, mas backup continua necessário.
3. Tempo deve ser medido com horário real, não com contador.
4. A interface precisa avisar, confirmar e explicar — não só funcionar.
5. Testar no tamanho real do celular revela problemas que o desktop esconde.
6. Documentar o que foi feito ajuda a lembrar o porquê das decisões.

**Dúvidas que ainda quero explorar:**

- Como seria usar o app em um tablet apoiado no piano?
- Quais exercícios do catálogo realmente uso mais?
- O metrônomo ajuda no estudo ou atrapalha no começo?
- Que informações do histórico eu olho de verdade?

**Ideias guardadas para depois:** partitura, teclado estilo Synthesia, MIDI,
professor e comunidade estão em `docs/IDEIAS-FUTURO.md`. Elas só entram depois
de o núcleo estar estável e de uso real.

**Próximo passo do projeto:** praticar com o app por alguns dias, anotar o que
funciona e o que incomoda, e só então planejar a Fase 2.

---

## Sprint 6 — Repertório, levadas e anexos locais

**O que construí:** catálogo de 10 peças, meu repertório, anexo local de
PDF/imagem, catálogo de 30 levadas, prática de levada com metrônomo, vínculo
entre peça, rotina e sessão, e tempo por peça no Progresso.

### O que funcionou

- Separar o catálogo (somente leitura) da peça pessoal. Ao adicionar, o app cria
  uma cópia com id novo; mudanças futuras no catálogo não alteram o histórico.
- Tratar direitos autorais como regra de produto: domínio público pode ter
  notação em texto; obra protegida entra só como metadados, link legal e arquivo
  pessoal.
- Migrar a versão 1 para a versão 2 com teste de backup antigo, em vez de
  confiar que “provavelmente vai funcionar”.
- Guardar anexos no IndexedDB e deixar o backup JSON só com os metadados.

### O que travou

- O `runTransaction` do IndexedDB devolvia o pedido (`IDBRequest`) em vez do
  registro lido. O `URL.createObjectURL` recebia um objeto errado e o arquivo
  não abria. A correção foi desembrulhar `request.result`.
- A peça excluída e adicionada de novo ganha outro id. Sessões antigas apontam
  para o id antigo e não aparecem em “Tempo por peça” — comportamento correto,
  mas que confundiu no teste manual.
- A árvore de acessibilidade do navegador de teste não expõe o conteúdo de
  `main`; foi preciso ler `document.body.innerText` e clicar por texto.

### O que aprendi

- **IndexedDB:** é o cofre do navegador para arquivos binários. O `localStorage`
  não serve para um PDF de vários megabytes.
- **Transação assíncrona:** abrir o banco, executar e fechar leva tempo. Por isso
  as funções de anexo devolvem `Promise` e a tela precisa de estado de “abrindo”.
- **`File` e `DataTransfer`:** ajudam a testar upload sem depender do seletor de
  arquivos do sistema.
- **Direitos autorais:** a restrição não atrapalha o produto; ela deixa o modelo
  mais honesto. O app organiza o estudo, e o aluno traz o material que já tem.
- **Vínculo por id:** guardar o id da peça no item da rotina e no resultado da
  sessão é o que permite somar o tempo depois, sem duplicar nomes.
- **Fallback e aviso:** quando o IndexedDB não está disponível, o núcleo do app
  continua funcionando; só o anexo fica indisponível, com mensagem clara.

### Como isso aparece no app

A Biblioteca ganhou catálogo, repertório e levadas. Uma peça pode ser vinculada
a um bloco da rotina; ao terminar a sessão, o Progresso mostra “Tempo por peça”
e o detalhe da peça mostra o tempo acumulado. O backup avisa que arquivos
anexados não entram no JSON.

**Próximo passo:** Fase 3 — prática e teoria.

---

## Fechamento da Fase 2

**O que ficou pronto:** repertório pessoal com três caminhos de conteúdo,
anexos locais, catálogo de levadas e tempo por peça no histórico.

**O que aprendi de mais importante:**

1. Modelo de dados claro continua sendo a base de tudo.
2. Direitos autorais se resolvem no desenho, não no improviso.
3. Arquivos grandes pedem armazenamento próprio e aviso de backup.
4. Um vínculo por id vale mais do que repetir nomes em textos.
5. Testar com dados antigos revela problemas que o estado novo esconde.
6. O roteiro manual em 390 px, 768 px e desktop pega o que o teste unitário não vê.

**Correções depois da revisão de código:**

- O repertório ganhou “Criar peça própria”, para partituras que não estão no
  catálogo, e o detalhe da peça ganhou “Baixar arquivo”, já que o backup JSON
  não carrega o conteúdo do anexo.
- Importar um backup ou usar “Apagar tudo” agora limpa o cofre inteiro de
  anexos, inclusive arquivos órfãos de operações anteriores.
- Vínculos com peças passam por uma normalização: `null` e `undefined` não viram
  mais as strings `"null"` e `"undefined"`, que criariam vínculos fantasmas.
- O filtro de nível das levadas mostra apenas níveis que existem no catálogo, e
  cada card exibe o compasso.

**Dúvidas que ainda quero explorar:**

- Como será a partitura renderizada sem perder a leveza do app?
- Vale a pena importar MIDI ou começar por backing tracks?
- Como o professor vai acompanhar o repertório sem transformar o app em rede social?

**Ideias guardadas para depois:** partitura renderizada, notas caindo, backing
tracks, teoria e comunidade continuam em `docs/IDEIAS-FUTURO.md`.

**Próximo passo do projeto:** Fase 3 — prática e teoria, começando por backing
tracks e exercícios guiados.

---

## Fase 3 — Prática e teoria (08–09/11/2026)

**O que construí:** backing tracks com seis baterias CC0, transporte com BPM,
contagem de entrada, loop e volumes; upload de áudio local com nome, BPM e modo
de reprodução; ciclo das quintas com as 12 tonalidades; campos harmônicos maior
e menor natural; e quiz de teoria com temas, níveis, desafio do dia e
explicação em cada resposta.

### Decisão B2 — amostras CC0 sequenciadas ao vivo

Em vez de loops completos já gravados, o app dispara amostras reais de bumbo,
caixa, ride, hi-hat e crash no tempo do motor. Assim qualquer BPM de 40 a 220
funciona sem esticar o áudio e sem mudar o tom. O custo é que a levada é
programada: ela precisa de camadas e pequenas variações para não soar robótica.

As amostras vêm do **Swirly Drums** e do **Virtuosity Drums**, ambos CC0. CC0
significa que posso usar, modificar e distribuir sem pedir licença; mesmo assim,
os créditos aparecem no rodapé da tela.

### O que aprendi

- **Um único relógio:** o `MetronomeEngine` continua dono do `AudioContext` e
  agenda clique e bateria no mesmo instante. A bateria não cria um segundo
  relógio, então mudar o BPM ou parar não desalinha os dois.
- **`playbackRate` + `preservesPitch`:** para o áudio enviado, o elemento
  `<audio>` acelera ou desacelera sem mudar o tom. O app só liga esse modo
  quando o navegador oferece o recurso; se não oferece, explica e desabilita
  “seguir o metrônomo”.
- **IndexedDB compartilhado:** o áudio usa o mesmo banco `12notas`, agora na
  versão 2, com um store próprio. Metadados ficam no estado e no backup JSON; o
  Blob nunca entra no backup. Ao importar, a faixa aparece com o aviso “O áudio
  desta faixa não está neste aparelho” e um botão para reenviar.
- **PRNG semeado:** o quiz usa um gerador determinístico (FNV-1a + mulberry32).
  A mesma semente devolve as mesmas perguntas, o que permite repetir o desafio
  do dia e testar o gerador sem depender do acaso.
- **Enarmonia de verdade:** F# e Gb são a mesma altura, mas têm escalas
  diferentes. Por isso o campo de F# maior termina em `E#°` e o de Gb maior em
  `F°`, em vez de um acorde enarmônico errado.
- **Acessibilidade da roda:** são botões reais, com foco visível, setas,
  Home/End e `aria-label` completo. Abaixo de 360 px a roda vira uma grade de
  chips para nada sumir.
- **Nível e tema do quiz:** o nível 1 só tem armações, relativas e quintas. A
  interface agora mostra apenas os temas que o gerador realmente aceita; antes,
  “Campos” e “Qualidades” podiam ser escolhidos e eram trocados em silêncio.

### O que travou

- A árvore de acessibilidade do navegador de teste não expõe o conteúdo de
  `main`. A conferência foi feita com `document.body.innerText` e com um iframe
  de 390 px para medir alvos e rolagem horizontal.
- A roda tem 320 px e precisa caber sem card com padding largo em 390 px. A
  solução foi deixá-la direto no painel, com o fallback de chips abaixo de
  360 px.

### Como isso aparece no app

A Biblioteca ganhou Backing tracks e Teoria. Em Backing tracks, o aluno ouve
uma bateria, envia a própria faixa e usa as duas na sessão e na prática de
levada. Em Teoria, percorre o ciclo, confere F#/Gb, estuda o campo maior e o
menor natural e responde o desafio do dia com explicação imediata.

**Próximo passo:** F3-01 restante (tap tempo, subdivisões, sons e tela cheia),
F3-02, F3-07, F3-09 e F3-10.

---

## Fase 4 — jogo de teoria (09–10/11/2026)

**O que mudou:** o quiz de teoria virou um jogo com progresso: cinco assuntos
(Armações → Relativas → Quintas → Campos → Qualidades), estrelas por domínio,
XP cosmético, sequência de dias, desafio do dia, revisão de erros e um cartão
no Hoje.

**Decisões:**

1. O domínio é por assunto e as estrelas são **derivadas** dos últimos 10
   resultados: não existe campo “estrelas” para ficar desatualizado.
2. A dificuldade vem das estrelas (0–1★ nível 1; 2–3★ nível 2; 4–5★ nível 3),
   e o gerador aceita tema explícito em qualquer nível.
3. XP é cosmético: não abre assunto nem muda pergunta; serve para mostrar
   evolução e comemorar a subida de nível.
4. Campos e Qualidades abrem com 10 respostas e 2★ nos assuntos anteriores.
   Depois de abertos, nunca fecham.
5. O desafio do dia congela o plano no primeiro clique; refazer usa a mesma
   semente e as mesmas 10 perguntas, e o bônus de 50 XP só sai uma vez.
6. Erradas entram numa fila de revisão (máx. 30, sem repetir enunciado).
   Acertar remove; errar mantém. Revisão conta como domínio e não cria
   entradas novas.
7. O estado ganhou `quiz` na versão 4, com migração e backup; áudio continua
   só com metadados no JSON.

**O que aprendi:** derivar estrelas, nível e sequência do histórico evita
estado duplicado e bugs de sincronização. A migração v3 → v4 mostrou que
`normalizeState` é o lugar certo para preencher campos novos, e que validar
`quiz` de leve no `isValidState` protege o carregamento sem engessar o formato.

**Como isso aparece no app:** o Hoje mostra o cartão “Jogo de teoria” com
nível, XP, estrelas, sequência e o desafio do dia. A Teoria abre na aba Quiz,
com o lobby da trilha, a revisão e o resultado da rodada.

**Próximo passo:** F3-01 restante (tap tempo, subdivisões, sons e tela cheia),
F3-02, F3-07, F3-09 e F3-10.

---

## Resumo dos conceitos por sprint

| Sprint | Conceitos principais |
|---|---|
| 1 | Objeto, array, `id`, `localStorage`, JSON, `try/catch`, componente, estado |
| 2 | `map`, `filter`, props, formulário controlado, validação, imutabilidade |
| 3 | `useState`, `useRef`, `useEffect`, `setInterval`, timestamp, persistência |
| 4 | `reduce`, derivação de estado, datas, ofensiva, agregação, retrocompatibilidade |
| 5 | Web Audio API, `Blob`, importação validada, responsividade, toast, Git, lint, build |
| 6 | Migração de dados, catálogo somente leitura, IndexedDB, `Promise`/transação, licenças, vínculo por `id` |
| 7 | Web Audio agendado, amostras CC0, `playbackRate` + `preservesPitch`, IndexedDB compartilhado, PRNG semeado, enarmonia, acessibilidade de roda e quiz |
| 8 | Estado derivado (estrelas, nível, sequência), migração v3 → v4, plano diário congelado, fila de revisão, acessibilidade de jogo |

---

## Planejamento do próximo ciclo (06/11/2026)

**O que mudou:** o roadmap antigo colocava "biblioteca", "teoria" e "MIDI" como
blocos soltos. O novo plano (`docs/PLANO-DESENVOLVIMENTO.md`) começa por
**repertório e levadas**, porque é isso que liga a prática diária à música que
quero tocar.

**Decisões do dia:**

1. O piloto terá duas peças: "Ode à Alegria" (domínio público, com notação
   embutida) e "Yesterday" (protegida; só metadados, link legal e arquivo
   pessoal).
2. Conteúdo protegido não é embutido no app. Nem partitura, nem áudio.
3. Três levadas completas no piloto: pulsos de semínima, baixo e acorde
   (oom-pah) e blues básico de 12 compassos.
4. Cinco exercícios do catálogo atual entram no roteiro do piloto.
5. O nível é escolhido pelo aluno, não inferido.

**O que aprendi:** a restrição de direitos autorais não atrapalha o produto —
ela força um modelo mais honesto, em que o app organiza o estudo e o aluno
traz o material que já tem.

**Próximo passo:** aprovar o plano e transformar a Fase 2 em tarefas
executáveis (`F2-01` a `F2-09`) no `docs/BACKLOG.md`.

---

## Fase 6 concluída (16/11/2026)

**O que mudou:** o aluno abre um `.mid` do aparelho pela Biblioteca
("Abrir MIDI"); o app cria uma **peça pessoal** no repertório com o
arquivo anexado (IndexedDB, só no aparelho, não entra no backup) e o move
para a tela de partitura do motor — com pentagrama, notas caindo, grade,
teclado e as mãos filtráveis (Ambas / Só direita / Só esquerda).

**Decisões do dia:**

- Parser SMF próprio (`midiFile.js`), sem dependência nova; `midiToPattern.js`
  converte no momento de tocar (nada pré-codifica o padrão).
- Arquivos pessoais do aluno continuam na regra 3: nunca no backup JSON,
  nunca em dependências externas.
- Saída 'MIDI' no anexo de peça permite tocar na mesma tela de partitura
  do motor (Pattern).

**O que aprendi:** o SMF não é difícil (~300 linhas), mas exige atenção a
nibble-nibble; um bug silencioso de nibble virou 0 notas no primeiro teste.

**Estado da suíte:** 351 testes passam; lint limpo (2 avisos pré-existentes);
build OK. A Fase 6 está ativa no app.

---

## Piloto de partituras tocáveis (16/11/2026)

**O que mudou:** os exercícios e as levadas do piloto viraram algo
palpável — cada um mostra a partitura curta (4 compassos, em Dó, cifras de
acorde) direto no detalhe da rotina, com um botão "Ouvir exemplo" ao lado
(sintetizador do app, `createPatternTransport` em `play`). Nenhuma
navegação extra: a partitura vive no card do exercício.

**Decisões do dia:**

- Piloto de 12 itens aprovado pelo dono: 6 exercícios (`tec-escala-maior`
  já existia como `esc-c-maior`; os outros 5 ganharam Patterns novos de
  técnica em `src/data/patterns/tecnica.js`) + 6 levadas (todas já tinham
  Pattern desde a Fase 2/6).
- Nova família "Técnica" (`tecnica`) no catálogo de Partituras — os 5
  patterns de técnica aparecem lá também.
- `ExerciseScore` (componente novo) resolve o padrão por `patternId`
  (exercício via `item.exerciseId`, levada via `item.levadaId`), desenha
  com o `ScoreView` existente e descarta o transporte ao desmontar.
- Fora do escopo neste piloto: `SessionScreen`, `PartituraScreen`,
  teclado/notas caindo, modo "esperar", MIDI (pausado pelo dono).
- Execução nativa com ledger em `.superpowers/sdd/`; um smoke SSR por
  componente (RED → GREEN) na falta de testing-library no repo.

Spec: `docs/superpowers/specs/2026-11-16-exercicios-partitura-pilto-design.md`.
Plano: `docs/superpowers/plans/2026-11-16-piloto-exercicios-partitura.md`.

**Estado da suíte:** 364 testes passam; lint limpo (2 avisos
pré-existentes em App.jsx/PartituraScreen.jsx); build OK.

---

## Pós-piloto — partitura malformada e a levada de blues (16/11/2026)

**O dono reportou:** a levada "Blues básico 12 compassos" mostrava
pentagrama de 2 compassos com cifras e sons que não correspondiam ao
conteúdo do exercício, e a partitura estava mal formada — notas da clave
de sol sem coincidir com as da clave de fá.

**Causa raiz (engine):** `construirVoz` no `ScoreView` montava as vozes em
fila e deixava o `Formatter` distribuir — o `step` de cada nota nunca era
usado. Acordes (mesmo `step`) eram enfileirados e espalhados como arpejo;
lacunas entre notas sumiam; nada alinhava entre os pentagramas.

**Correção:** a grade agora é absoluta — cada voz inclui pausas nos vazios
(`decomporPassos` em `scoreViewConversion.js`, com testes) e acorde é UM
`StaveNote` com várias alturas (o empilhamento do VexFlow). Efeito: mapeia
verdade para o tempo e alinha as mãos na mesma coluna; pausas aparecem no
desenho (também técnica e Brasil de Raiz).

**Conteúdo:** a levada de blues passou a ser a forma completa — 12
compassos, I–IV–V em C7/F7/G7 com swing 0.66, cifras C G F na ordem
clássica; escrita à mão em `src/data/patterns/levadas.js`.

**Verificação:** 367 testes verdes; lint limpo; build OK; rodagem headless
(Playwright) com os 12 compassos desenhados (2040 px, rolável), acordes
empilhados, colunas alinhadas, sem erros no console.

## Pós-piloto — barras sobre as notas e o acorde do blues (16/11/2026)

**O dono reportou:** a barra de compasso da clave de fá sobrepunha notas
(no Alberti), e havia "um símbolo de pausa" pendurado sob o acorde do
blues.

**Correções:**

- Barras de compasso internas agora ficam no ponto médio do intervalo
  vazio entre o fim do último tickable anterior e o início do primeiro
  seguinte — nunca mais sobre as cabeças de nota.
- Os acordes do Blues básico passaram de colcheias para semínimas
  (tempo reto, `swing: 0`): elimina o entalhe-bandeira sob o acorde;
  a forma I–IV–V em C7–F7–G7 em 12 compassos permanece.

**Verificação:** 367/367 testes, lint limpo, build ok; rodagem headless
confirma acorde como um único StaveNote (HTML sem bandeiras), pausas em
colunas alternadas e barras nos vãos.

## Pós-piloto — a pausa que "grudava" no acorde (16/11/2026)

**O dono reportou de novo:** o símbolo de pausa continua aparecendo
debaixo do acorde do Blues, se misturando nos trechos.

**Causa raiz (definitiva):** as pausas da **mão esquerda** estavam
posicionadas na altura de `b/4` na clave de fá — a posição que o VexFlow
resolve para a pausa de semínima caía exatamente no vazio entre os dois
pentagramas, na mesma coluna que o acorde da mão direita. Em outras
palavras: a pausa era legítima, mas estava no lugar errado, e cada acorde
parecia ter um ornamento pendurado.

**Correção:** as pausas da voz grave agora usam `d/3` (a linha central da
clave de fá) e as das duas vozes ficam em cinza-ardósia — o silêncio
ensina, mas não compete com a figura. Verificação ampliada + DOM: cada
acorde contém exatamente cabeça+cabeça+cabeça+cabeça+haste+ligadura;
pausas ficam na linha central correta de cada clave.

## Pós-piloto — barra de finalização e a valsa em 3/4 (16/11/2026)

**O dono reportou:** tanto a Valsa quanto a Levada de marcha fazem
"mais notas sendo tocadas do que expostas na partitura" e "a partitura
acaba do nada"; e toda partitura precisa de uma barra de finalização
ou repetição.

**Diagnóstico:** o conversor automático escalava 4/4 → 3/4 por fator
0,75, gerando colcheias e pausas pontuadas ilhumináveis para o aluno
(a Valsa); a marcha já estava 1:1 entre som e desenho, só faltava o
sinal de fim.

**Correção:**

- Toda partitura do app termina com barra dupla de finalização
  (thin+gross, `Stave.setEndBarType(Barline.type.END)`).
- A Valsa foi reescrita à mão em 3/4 (Fá maior, I–IV–V–I, baixo na 1
  e tríade nos 2 e 3), com teste que trava os 4 compassos e a cifra.
- A Levada de marcha, que já estava correta, herdou só a barra final.

**Verificação:** 368/368 testes, lint limpo, build ok; rodagem headless
confirma barra dupla à direita das duas claves (Alberti e Vals).

## Pós-piloto — conteúdo cortado fora do SVG (16/11/2026)

**O dono reportou (terceira vez):** o Waltz mostrava o 4º compasso só
com o baixo F; os dois acordes nos tempos 2 e 3 sumiam junto com a
cifra.

**Causa raiz (definitiva):** o `Formatter` era chamado com
`justifyWidth = largura` (a largura total do papel), mas o conteúdo
só justifica de verdade dentro do espaço útil do pentagrama
(`staveNoteStartX → staveNoteEndX`). O excesso transbordava além da
borda direita do SVG — o que o navegador recortava sem aviso, deixando
os compassos finais invisíveis e as cifras faltantes.

**Correção:** `formatToStave` justifica dentro do espaço útil do
stave; e o papel passou a 175 px por compasso para acomodar peças
densem tais como o Baixo de Alberti (~694 px de conteúdo mínimo).

**Verificação:** amostras do catálogo inteiro (as 7 peças piloto +
49 catalogados) passam: nenhum conteúdo ultrapassa a clave; 368/368
testes, lint limpo, build ok; rodagem em Chromium confirma conteúdo
visível em todos os cards.

## Pós-piloto — partituras curtas não preenchiam o card (16/11/2026)

**O dono reportou:** Escala maior (2 oitavas) e Baixo de Alberti ficaram
"encolhidos" no papel, com muito branco sobrando à direita do card.

**Correção:** o `ScoreView` mede a largura útil do container
(`ResizeObserver`) e, para peças de até 8 compassos, justifica o
conteúdo para preencher exatamente o espaço disponível — tudo passado
pelo `formatToStave`, que garante que nada sai do papel. Peças
compridas (12+ compassos, Brasil de Raiz) seguem com 175 px por compasso.

**Verificação:** 368/368 testes, lint limpo, build ok; as três peças
que o dono mostrou (escala, Alberti, sétima) testadas em navegador com
card e partitura do mesmo comprimento.

---

## Catálogo inteiro com partitura tocável (17/11/2026)

**O dono pediu:** estender o piloto para todo o catálogo — cada exercício
que é notável mostra inline a partitura curta + exemplo sonoro, nos
cards das rotinas.

**O que foi entregue:**

- 11 novos padrões de técnica (escala menor natural/harmônica, Hanon
  nº 1, motif czerniano, cromática, saltos, valsa 3/4, voice-leading,
  shell/rootless, acorde quebrado com pedal, passing chord) + 2 de
  leitura (ritmo/claves).
- Categoria nova **Progressões** com as 8 cadências como exercícios
  tocáveis.
- 22 exercícios do catálogo receberam `patternId` pela primeira vez
  (14 da seção técnica/leitura e 8 da categoria Progressões). "Escala
  de dó com polegar" recusa um padrão próprio porque já aponta para
  `esc-c-maior`.
- Nenhuma mudança de motor, teclado, MIDI, APP_VERSION ou migração.

**Verificação:** 372/372 testes, lint (1 aviso pré-existente), build ok
, smoke SSR com "Ouvir exemplo" aparecendo para os 21 itens.

Spec: `docs/superpowers/specs/2026-11-17-exercicios-catalogo-completo-design.md`.
Plano: `docs/superpowers/plans/2026-11-17-exercicios-catalogo-completo.md`.

---

## Progressões — seletor de tonalidade inline (17/11/2026)

**O dono pediu:** a opção, dentro do card do exercício, de trocar a
tonalidade em que as 8 progressões estão escritos (o app sempre usava Dó
maior).

**Decisão:** não manter 11 tabelas de tonalidades prontas. A própria
biblioteca já guardo as progressões como numerais romanos
(`I–V–vi–IV`, `ii–V–I`…), então `buildProgressionPattern(id, tonic)`
reconstrói o padrão inteiro (vozes + cifras) na hora na tônica escolhida.

**O que aparece no card:** linha de chips (C, C#, D, Eb, E, F, F#, G,
Ab, A, Bb, B) sobre a partitura; trocar de tom remonta a partitura na
vista, e o botão Ouvir exemplo toca a versão nova.

**Verificação:** 376/376 testes (novas asserções de montagem em D e em A);
build ok.

---

## Transposição inline para qualquer exercício (17/11/2026)

**O dono pediu:**

1. Corrigir o bug: escolher C# no seletor produzia partitura vazia
   (tabela de escalas não tinha "C#").
2. Generalizar o seletor de tonalidade para **todos** os exercícios com
   partitura inline (técnica, leitura, levadas, Brasil de Raiz, progressões).

**O que mudou:**

- `src/data/theory.js`: C# maior (7 ♯), B maior (5 ♯) e Cb maior (7 ♭)
  adicionados a `MAJOR_SCALES`.
- Novo `src/lib/transposePattern.js`: `transposePattern(pattern,
  tonic)` — desloca cada altura pelo mesmo intervalo, normalizado em
  [-6,+6], transpõe cifres (raiz + sufixo), preserva `mode`, `swing` e
  vozes; não muta o padrão original.
- `ExerciseScore.jsx`: o seletor de chips agora aparece em **toda**
  partitura (antes, só em `prog-*`); trocando de tom repinta cifra,
  clave e solo chain transport conforme.
- Afinaça inicial: começa em C para padrões em Dó; para padrões em
  outros tons (ex.: lev-levada-02 em Sol), começa no tom original do
  catálogo.
- `transposePattern.test.js`: 6 asserções — direções (+2/-1), cifres,
  nunca transposição negativa dobrável, preserva todas as alturas,
  cobre os 12 tons.

**Verificação:** 382/382 testes; lint limpo (1 aviso pré-existente
em App.jsx); headless verificou os 12 tons para Hanon, Czerny, I–V–vi–IV
e Escala maior sem erros de console; Hanon em Eb renderizado com
armadura de 3 ♭s e figuras corretas.

---

## Partitura inline na sessão de treino (17/11/2026)

**O dono pediu:** quando o aluno está, de fato, executando a rotina
(botão "Iniciar treino"), a partitura do exercício em andamento deve
aparecer visível, com as mesmas opções da tela de detalhe da rotina.

**O que mudou:**

- `SessionScreen` renderiza inline `<ExerciseScore>` com o exercício
  corrente (mesmo seletor de tonalidade e botão "Ouvir exemplo").
- Novo `src/lib/patternLookup.js`: resolve `patternId` de um item de
  rotina pelo catálogo (exercício, levada, peça); usado por
  `RoutineDetailScreen` e `SessionScreen` (DRY).
- `RoutineDetailScreen` agora inclui `piece.patternId` no resolução
  (peças de Brasil de Raiz entram agora também).
- Estado limpo, sem migração, sem nada fora do escopo de layout do
  que já estava.

**Verificação:** 382/382; lint limpo (1 aviso pré-existente em
`App.jsx`); build ok; headless confirma a seção aparece apenas
enquanto há exercício corrente com `patternId`, e atualiza ao clicar
"Próximo".

---

## Sessão responsiva para desktop e tablet (17/11/2026)

**O dono pediu:** a tela de executar a rotina está formatada para celular
mesmo no computador — quer responsivo para ambos.

**O que mudou:**

- `<main>` passa de `max-w-lg` para `max-w-5xl`.
- Dois `lg:grid-cols-2`: timer à esquerda + partitura à direita (e a
  partitura pode ser `fluid` para rolar conforme necessário na tela
  atual); lista de exercícios + anotação lado a lado abaixo; metrônomo em
  linha inteira.
- Mobile (< 1024 px): layout empilhado idêntico ao anterior.
- Header amplia para `max-w-5xl` junto.

**Verificação:** 382/382; lint limpo (1 aviso pré-existente); build ok;
roteiros para celular 430 px, tablet 820 px e desktop 1440 px — todos
reram tidos (`celular.png`, `tablet.png`, `desktop.png`).

---

## Sessão executada — largura expandida sem grid de duas colunas (18/11/2026)

**O dono pediu:** em vez de duas colunas no computador/tablet,
expandir a largura do layout para que a partitura ganhe mais
área e reduza a rolagem.

**O que mudou:**

- `<main>` amplia para `max-w-7xl` (header acompanha).
- O card do timer fica sem expandir (max-w-4xl, centralizado) —
  no desktop ele não fica estranho largo demais; no celular permanece
  full-width (utilitárias md: implícitas).
- A partitura ocupa toda a largura disponível via `fluid`
  (curtas auto-expandem até 8 compassos; as longas rolam horizontalmente).
- Lista de exercícios e anotação dividem a largura 50/50
  no desktop (`flex-row lg:flex-1`).

**Verificação:** 382/382; lint limpo (1 aviso pré-existente em
`App.jsx` + 1 aviso novo em `ExerciseScore.jsx` já existente); build
ok; roteiros headless confirmam o layout em 430/820/1440 px.

---

## Sessão — metrônomo: subdivisões, sons e tela cheia (18/11/2026)

**O dono pediu:** completar o F3-01 (sem tap tempo) — cliques de
subdivisão, timbres de clique alternativos e modo de tela cheia.

**O que foi entregue:**

- **Subdivisão:** três opções no painel (Nenhuma · Colcheia · Tercinas).
  Colcheia toca um clique suave no contratempo; Tercina toca dois
  cliques suaves igualmente espaçados nos pontos 1/3 e 2/3. O clique de
  subdivisão é 40% do volume principal e mantém o timbre escolhido.
- **Timbre:** três opções no painel (Madeira · Campainha · Eletrônico).
  Cada um muda o tipo de oscilador e o envelope de decaimento.
  Trocar ao vivo não interrompe o áudio em curso.
- **Tela cheia:** botão de Maximize no cabeçalho do metrônomo. Sai do
  layout normal e o metrônomo ocupa a tela inteira: BPM enorme, os
  círculos de batida grandes, botão grande de Iniciar/Parar e botão
  de sair (Minimize). Esc / botão Minimize encerra o modo.
- **Memória:** a sessão guarda `subdivision` e `sound` junto dos ajustes do metrônomo junto dos
  ajustes do metrônomo; eles sobrevivem a recarregamento.

**Verificação:** 386/386 testes; lint limpo (avisos pré-existentes);
build ok. Nenhuma mudança fora do metrônomo (`metronome.js`,
`Metronome.jsx`, `domain.js`, `domain.test.js`, `DIARIO.md`).

---

## Sessão — metrônomo: correção de design (18/11/2026)

**O dono pediu:** arranjar o layout do metrônomo na sessão — a "cápsula"
de fora repetia o cabeçalho do card de dentro; os volumes estavam
alinhados de um jeito estranho; e a subdivisão não devia herdar o acento
do tempo 1.

**O que foi entregue:**

- **Cabeçalho único.** Recolhido, aparece só a pílula mínima (ícone +
  "Metrônomo" + chevron); expandido, o card mostra um único cabeçalho com
  um chevron para cima no fim da fileira de botões (recolhe o metrônomo).
  Backing tracks e Levadas não mudam.
- **Volumes empilhados (Option B).** No desktop, "Volume" e
  "Volume da bateria" ocupam linhas inteiras, um acima do outro; no
  celular ficam numa linha compacta de duas colunas. "Compasso" divide a
  linha com "Entrada"; sem bateria, ocupa a própria linha.
- **Subdivisão sem acento** — colcheia/tercina com o timbre padrão e
  volume 40%, inclusive no tempo 1 (só o tempo 1 do metrônomo acentua).

**Verificação:** 386/386 testes; lint limpo (avisos pré-existentes em
`App.jsx`/`ExerciseScore.jsx`); build ok; conferido por screenshots em
430 px e 1440 px, com e sem bateria selecionada.

---

## Sessão — F3-02: memória de BPM por exercício (18/11/2026)

**O dono pediu:** seguir o F3-02 — cada exercício ganharia memória do
andamento usado, além da memória por rotina já existente.

**O que foi entregue:**

- **Follow automático.** Ao avançar para um exercício (ou abrir a sessão
  no primeiro dele), o metrônomo já está no BPM lembrado daquele exercício.
  Nada de chip ou botão. Se o exercício nunca foi tocado no andamento,
  o metrônomo mantém o BPM atual.
- **Onde mora:** `settings.bpmByExercise` — opcional, sem migração, sem
  mudar `APP_VERSION`. Chave `exercise:<exerciseId>` para catálogo e
  `name:<nome normalizado>` para exercícios digitados (minúsculas, sem
  acento, espaços colapsados; símbolo não identifica exercício). Teto de
  200 entradas, descarta as mais antigas. Valores inválidos são
  descartados (nunca viram o BPM padrão por engano).
- **Grava:** ao avançar de exercício e ao concluir a sessão, o BPM atual
  vai para a memória do exercício atual. "Sair sem salvar" descarta com o
  resto da sessão.
- **Sem chrome novo e sem cortar o áudio:** o metrônomo aplica o novo
  andamento durante a renderização, sem remount.
- Backing tracks e Levadas não mudaram.

**Verificação:** 395/395 testes; lint limpo (só avisos pré-existentes);
build ok; Playwright: rotina com Hanon a 60 e Escala cromática a 120 —
sessão reaberta segue a memória (Hanon 60 → Escala 120), sem erros no
console.

**Decisões registradas:** tap tempo continua fora (decisão do dono);
F3-09 (treino de ouvido) foi descartada por não interessar; F3-01 e
F3-02 marcadas como concluídas no PLANO-DESENVOLVIMENTO.

---

## Sessão — F3-02: correção da memória de BPM após review (18/11/2026)

**O que a revisão pegou:** na entrega do F3-02, o sinal de BPM era um
objeto novo a cada render; o `setBpm` de ajuste do React virava a correção
do aluno em menos de um segundo após qualquer ajuste (o cronômetro
re-renderiza a cada 500 ms) e o recolher/reabrir o metrônomo apagava o
andamento ajustado.

**O que foi corrigido:**

1. `SessionScreen` memoiza o sinal em `[rememberedBpm, itemIndex]`;
2. `Metronome` compara por conteúdo (`bpm` e `id`), não por identidade;
3. O metrônomo recolhido fica montado com `hidden` — nada se perde no toggle;
4. O merge ao vivo em `App.jsx` passou por `normalizeBpmMemory`.

**Verificação:** Playwright vermelho antes do fix (reproduziu o snap-back),
verde depois (Hanon 60 ao abrir → ajuste para 80 fica; toggle conserva).
395/395 testes; lint sem novidades; build ok.

---

## Sessão — Brasil de Raiz, Fase 2: Módulo A completo (18/11/2026)

**O dono pediu:** fechar o Módulo A da trilha Brasil de Raiz — o
**Lua Branca** de Chiquinha Gonzaga e o **Ó Abre Alas** no lugar do
Atraente ("não encontrei um bom PDF"; a escolha do substituto foi do
dono, 18/11/2026). Brejeiro e Odeon ficam para a Fase 2 das "âncoras
a duas mãos" (pipeline MuseScore→MusicXML→Pattern, separado).

**O que foi entregue:**

- **Lua Branca** (`pat-brasil-lua-branca`, `trailOrder` 4, Ré menor,
  2/4, 76 bpm). Melodia medida nota a nota e conferida nas duas edições
  (Acervo Digital Chiquinha Gonzaga; Musica Brasilis, só referência).
  A doc anterior dizia **3/4** — erro de leitura do compasso da fonte;
  corrigido para **2/4** após checar a fórmula de compasso com zoom
  máximo. **D.S. al Coda e as voltas ficam fora** da partitura do app
  (passe único, como no Hino); final Ré4 semibreve (o que confirma o
  Ré menor). Cifra própria (i–iv–V7, o loop de toda modinha); nada da
  harmonização de Octaviano (protegida até 2033); letra nunca.
- **Ó Abre Alas** (`pat-brasil-o-abre-alas`, `trailOrder` 5, Fá menor,
  4/4, 108 bpm). Melodia medida nota a nota (todas as três páginas
  com pauta vocal, nota a nota contra a edição do acervo). A doc
  anterior dizia **2/2 "alla breve"** — erro de leitura: o "C" da
  impressão é comum (4/4); corrigido após zoom 50× na fórmula. Casas
  1 e 2 e a repetição fora; o Fine da casa 2 fica no compasso final do
  passe único. Cifra própria (Fm–C7–B♭m/D♭, progressão do impresso).
- **Nenhum acento em "ouvir e copiar":** as melodias foram transcritas
  **medindo** cada glyph (posição, haste, viga, ponto, acidente) com
  coordenadas do próprio PDF — não de ouvido, não de MIDI. O único
  arquivo MIDI que apareceu (orquestra inteira, em Lá menor, 70 bpm)
  foi descartado por decisão do dono porque não bate com a fonte.
- **As duas peças tocam no app** (catálogo → Brasil de Raiz → "Ver
  partitura"): pentagrama, notas caindo, grade e Ouvir, com a cifra
  própria acima do compasso.

**Verificação:** 395/395 testes; lint limpo (só avisos pré-existentes);
build ok; Playwright desktop e mobile: a peça abre, sem erros de
console, e o pentagrama renderiza com pausas gravadas pelo próprio
motor (ancruse sobre pausa).

**Decisões registradas:** Atraente sai do escopo (sem PDF utilizável,
decisão do dono); Brejeiro/Odeon só com o pipeline MusicXML→Pattern;
Hino sem revisão de ritmo nesta fase; Lua Branca e Ó Abre Alas são
4/4 e 2/4 respectivamente — os ajustes na doc de verificação foram
commitados junto.

---

## Sessão — Minhas partituras: PDF próprio dentro do app (19/11/2026)

**O dono pediu:** poder subir as próprias partituras (de terceiros,
baixadas no computador) para o app, organizadas para a prática; depois,
ver a partitura **com opção de tela cheia direto na tela de execução da
rotina**.

**O que já existia:** a peça pessoal ("Criar peça" em Meu repertório) com
anexo de PDF/foto (aba F2-04, IndexedDB, 10 MB, fica só no aparelho) —
mas o viewer era um iframe sem tela cheia e não aparecia na execução.

**O que foi entregue:**

- **pdf.js embutido** (licença Apache-2.0, carregado sob demanda com
  import dinâmico — o bundle principal não engorda). O PDF desenha em
  canvas nítido em telas retina, em qualquer navegador — sem depender
  do plugin de PDF do navegador (o headless do Chrome simplesmente não
  renderizava o iframe).
- **Componente único** `ScoreViewer` (`src/components/ScoreViewer.jsx`):
  abre PDF/foto inline e em **tela cheia** (overlay cobre a tela
  inteira; fecha com o botão Fechar ou com Escape). Usado na tela da
  peça, na sessão e em Minhas partituras.
- **Tela de execução:** o item da rotina vinculado a uma peça com
  anexo mostra a partitura inline (seção "Partitura da peça", mesmo
  esquema de altura adaptada) com tela cheia — a prática não sai da
  sessão.
- **Biblioteca nova:** "Minhas partituras" na Biblioteca — lista todas
  as peças do repertório com anexo (PDF, foto ou MIDI), com busca e
  contador; abrir leva ao detalhe da peça.
- **Detalhe da peça:** abre a partitura automaticamente (sem botão
  "Ver arquivo"), com tela cheia e "Nova aba".
- **Armadilha que o review pegou:** a limpeza do pdf.js era feita no
  documento resolvido (`doc.destroy()` não existe no proxy da v6);
  o correto é destruir o *loading task* — o app desmontava em branco
  ao navegar com a partitura aberta. Corrigido e verificado.

**Verificação:** 396/396 testes; lint limpo (só avisos pré-existentes);
build ok (pdf.js em chunk separado, ~134 kB gzip); Playwright
desktop + mobile: criar peça → anexar PDF → inline com o conteúdo
desenhado → tela cheia com Esc → "Minhas partituras" lista → sessão da
rotina mostra e abre em tela cheia → Escape funciona → navegação
normal após fechar a tela cheia, sem erros de console.

---

## Sessão — Catálogo: selo e filtro de partitura anexada (19/11/2026)

**O dono pediu:** no catálogo de peças, um selo no card das peças que têm
partitura anexada e um filtro para listar só essas.

**O que foi entregue:**

- **Selo "Partitura anexada"** (clipe âmbar) nos cards do catálogo cujas
  peças estão no repertório pessoal com um arquivo anexado — o anexo pode
  ser PDF ou foto (o app aceita os dois).
- **Toggle "Só com partitura anexada"** no painel de filtros do catálogo,
  com contador "N peças encontradas (com partitura anexada)" e estado
  "Nenhuma peça com esses filtros" + "Limpar filtros" (que também
  desliga o filtro).
- Helper `attachmentsByCatalogId` em `lib/repertoire.js` (map
  catalogId → anexo), com teste unitário.

**Verificação:** 397/397 testes; lint limpo (só avisos pré-existentes);
build ok; Playwright: adicionar Lua Branca do catálogo → anexar PDF no
detalhe → voltar ao catálogo → selo no card → filtro ligado lista
apenas anexadas (contador e estado vazio conferem) → "Limpar filtros"
restaura a lista.

---

## Sessão — Catálogo unificado: peças próprias, anexo pelo card e vários arquivos (19/11/2026)

**O dono pediu:** (1) as peças próprias no mesmo lugar das do catálogo —
"quero um lugar único"; (2) poder anexar o PDF/foto direto no card;
(3) subir mais de um arquivo para compor uma partitura (uma partitura
dividida em duas fotos).

**O que foi entregue:**

- **"Minhas partituras" acabou** — a lista única é o **Catálogo de
  peças**: as do catálogo (domínio público e links legais) e as suas,
  numa lista só, com a mesma busca e os mesmos filtros, contador e
  trilha Brasil de Raiz em ordem pedagógica. O seu repertório segue
  como está (estágio, anotações, tempo por peça).
- **Anexo direto no card** — qualquer card tem o botão "Anexar"
  (clipe): escolhe um **ou mais** arquivos (PDF, foto, MIDI). Numa
  peça do catálogo que ainda não está no seu repertório, ela é criada
  na hora com os arquivos já anexados; numa sua, anexa direto. O selo
  "Partitura anexada" aparece no card na hora.
- **Vários arquivos = uma partitura** — o modelo de anexo virou lista
  (`pieceAttachments`), com o `attachment` antigo mantido em sincronia
  (sem migração, sem mudar `APP_VERSION`). O visualizador mostra todos
  os arquivos em sequência contínua — PDF por páginas, imagem inteira;
  a sua partitura dividida em duas fotos funciona como estava. Cada
  arquivo tem no detalhe baixar/remover individual; "Remover" remove
  só aquele arquivo. Backup preserva a lista de metadados.
- **Biblioteca** — o card "Minhas partituras" saiu (o catálogo cobre);
  o card do catálogo diz "Peças do catálogo e as suas próprias — com
  o PDF anexado no card."

**Verificação:** 402/402 testes; lint limpo (só avisos pré-existentes);
build ok; Playwright desktop e mobile: catálogo e suas peças na mesma
lista (busca única), criar peça própria → anexar PDF+PNG pelo card →
selo no card → detalhe com 2 arquivos → viewer com as duas páginas em
sequência → sessão da rotina com a partitura → "No repertório" após
anexar no card do catálogo.

---

## Sessão — Catálogo enxuto: acordeon por gênero e cards que abrem (19/11/2026)

**O dono pediu:** os cards estavam grandes e com informação demais; queria
cards mais enxutos que "abrem", organizados por gênero como menus que
abrem, sem os selos de link/domínio público e sem "Sem partitura
tocável".

**O que foi entregue:**

- **Acordeon por gênero** — as seções (Clássico, Pop, Folk, Ragtime,
  Infantil, Brasil, Pessoal) ficam fechadas por padrão com a contagem
  de peças; toque no cabeçalho abre/fecha. Com busca ou filtro ativo,
  as seções abrem sozinhas para mostrar os resultados.
- **Card compacto** — fechado mostra só título, compositor, o selo
  verde "Partitura tocável" (quando tem) e o clipe de anexo (quando
  tem). Abrir revela key, nível, selo de anexo, a descrição e as
  ações (Ver partitura / Adicionar / Abrir / Anexar).
- **Saíram dos cards:** os selos "Domínio público" / "Arquivo
  pessoal" de fonte (continuam em verde/azul no nível, e o "Arquivo
  pessoal" fica no card aberto), "Link externo" e "Sem partitura
  tocável". O filtro de gênero saiu (o acordeon faz esse papel); a
  trilha Brasil de Raiz continua em ordem pedagógica dentro do grupo.

**Verificação:** 402/402 testes; lint limpo (só avisos pré-existentes);
build ok; Playwright: seções fechadas por padrão, abrir Brasil mostra
a trilha em ordem pedagógica, card abre mostra selo/anexo/descrição/
ações, busca "lua" abre a seção sozinha com 1 resultado.

---

## Sessão — Abrir a peça do catálogo direto na tela de detalhe (19/11/2026)

**O dono pediu:** a mesma página que abre ao clicar uma peça a partir do
Meu repertório deve abrir também ao clicar uma peça a partir do
catálogo — com todas aquelas informações.

**O que foi entregue:**

- O card do catálogo ganhou o botão **"Abrir"** (como nas peças
  próprias): se a peça já está no repertório, abre o detalhe; se ainda
  não está, ela é adicionada na hora e o detalhe abre direto — o
  mesmo objeto, com o mesmo histórico daí em diante.
- O botão **"Adicionar"** continua existindo (adiciona sem navegar) e
  vira "No repertório" quando já está — nada mudou para quem usava só
  isso.

**Verificação:** 402/402 testes; lint limpo; build ok; Playwright:
abrir "Lua Branca" (não estava no repertório) → cria na hora e abre
detalhe com todas as informações (estágio, anotações, partitura,
anexo, licença) → voltar ao catálogo mostra "No repertório" e o botão
"Abrir" continua levando ao detalhe.

---

## Sessão — Partitura em branco no anexo do scan antigo (The Entertainer) — 19/11/2026

**O dono relatou:** "Adicionei esse pdf na peça The Entertainer, mas na
exibição em meu app está aparecendo tudo em branco."

**Causa raiz (dupla):**

1. O PDF é um scan de 2002 (4 páginas, imagens `CCITTFaxDecode`
   K=-1, 1 bit — PDF 1.1 do PDFlib). A v6 do pdf.js decodifica CCITT
   e JBig2 via **módulos WebAssembly externos** (`jbig2.wasm`), e o
   app nunca passou `wasmUrl` — as imagens falhavam em silêncio
   ("Jbig2 failed to initialize") e o canvas ficava vazio. Corrigido
   copiando `jbig2.wasm`, `openjpeg.wasm` e `qcms_bg.wasm` para
   `public/pdfjs-wasm/` e declarando `wasmUrl: "/pdfjs-wasm/"` no
   `getDocument`.
2. O StrictMode do React monta os efeitos duas vezes em dev e o pdf.js
   recusa `render()` concorrente no mesmo canvas — a tarefa de render
   agora é cancelada na limpeza do efeito, com estado por invocação
   (a flag compartilhada entre as duas montagens deixava as duas
   renderizarem).

**Como foi verificado:** o PDF do The Entertainer (anexo real do dono)
renderiza as 4 páginas com conteúdo; o PDF vetorial de teste continua
funcionando; zero erros de console; tela cheia confere.

**Verificação:** 402/402 testes; lint limpo; build ok; Playwright:
em branco → páginas completas renderizadas, incluindo o modo tela
cheia. Os avisos de console viraram erro legível via
`console.error` (falha de desenho antes sumia em silêncio).

---

## Sessão — Prática livre com peça do repertório (19/11/2026)

**O dono pediu:** dentro da "Prática livre" (PracticeScreen), a opção de
selecionar uma peça do repertório; selecionada, a execução abre o PDF
da peça.

**O que foi entregue:**

- **Seletor de peça** no cartão "Prática livre" (dropdown com as
  peças, ordenadas por título; "Nenhuma — prática livre" é o padrão).
- **Com peça selecionada**, a sessão começa como prática livre com a
  peça como item (carrega `pieceIds`) — a execução mostra
  "Partitura da peça" com o PDF (ou ID/Midi tocável se houver) e o
  botão de tela cheia, sem nenhuma navegação. O título da sessão
  continua "Prática livre" para o histórico; o item aparece como
  "livre" na lista (em vez de um número de minutos).
- Sem peça selecionada, o comportamento é o de antes (cronômetro
  livre puro).

**Verificação:** 402/402 testes; lint limpo; build ok; Playwright:
selecionar "The Entertainer" no dropdown → "Praticar \"The
Entertainer\"" → sessão abre com o PDF da peça renderizado (e tela
cheia); sem selecionar, abre prática livre comum sem partitura; no
mobile, o seletor cabe na tela.

---

## Sessão — Fase 3 fechada: Teclado visual e sugestões do quiz (19/11/2026)

**O dono pediu:** terminar a Fase 3.

**O que foi entregue:**

- **F3-07 — Teclado visual** (aba "Teclado" na Teoria): escala maior
  ou menor natural acesa no teclado em 2 oitavas, acordes do campo
  harmônico grau a grau (tríades maior/menor/diminuta), som real ao
  tocar (sintetizador do `pianoPlayer`), grafia enarmônica F#/Gb,
  botão "Ouvir" (toca escala ou acorde). Helpers puros em
  `src/lib/scaleChords.js` com testes.
- **F3-10 — Erro → exercício sugerido** (resultado do quiz): nova
  seção "Para praticar" no resultado do jogo, com sugestões
  determinísticas por tema (Armações → escala maior; Relativas →
  escala menor; Quintas → escala cromática; Campos → arpejo;
  Qualidades → arpejo de sétima), cada uma com a razão e minutos
  sugeridos. O botão "Montar rotina com isso" abre o editor de rotina
  pré-preenchido — o aluno revisa e salva (nada é criado sozinha).
- **A Fase 3 está fechada:** F3-01 (metrônomo), F3-02 (memória de
  BPM), F3-03/04 (backing), F3-05/06 (ciclo e campos), F3-07 (teclado
  visual), F3-08 (quiz), F3-10 (sugestão). F3-09 descartada.

**Verificação:** 416/416 testes; lint limpo; build ok; Playwright
(desktop): abas Ciclo/Campos/Teclado/Quiz, escala acesa (C maior →
14 teclas), acorde grau v em Lá menor (Em → E G B acesas), quiz →
"Para praticar" com as sugestões dos temas errados → "Montar rotina
com isso" → editor pré-preenchido → "Criar rotina" → rotina aberta.

---

## Sessão — Teclado mais enxuto e acessos legíveis (19/11/2026)

**O dono pediu:** (1) trocar o rótulo "Dó central" do teclado por "C4";
(2) reduzir a largura das teclas do piano para um tamanho mais razoável;
(3) quando as teclas estão "acedas", o diferencial deve ser obvio (não era
enxergável — era só uma borda amarela leve).

**O que foi entregue:**

- **Rótulo:** na tecla de Dó4 do piano, o texto "Dó central" virou "C4"
  (consistência com a identificação por tecla; o `aria-label` era já C4).
- **Acessos do piano (PartituraScreen e Teclado da Teoria):** as teclas
  acesas mudaram de "anel amarelo leve" para fundo âmbar claro — teclas
  brancas acesas: âmbar-500 com texto escuro; teclas negras acesas: âmbar-500
  com texto branco; teclas acesas-mas-não-pressionadas: fundos âmbar-300/400
  por além das teclas tocadas. Botões pressionados por teclado acessam o
  mesmo marco âmbar. É pela primeira vez que os destaques de teclas acesas
  ficam facilmente visíveis.
- **Largura:** o piano na PartituraScreen agora mostra até 5 oitavas
  (divisor de 160px por oitava em vez de 155 com teto 7), reduzindo as
  teclas brancas de ~29px para ~23px — mais razoáveis que o piano inteiro
  em telas grandes.
- **PartituraScreen:** o piano agora mostra por padrão **até 5 oitavas**
  (divisor de 160px por oitava em vez de 155 com teto 7), reduzindo as
  teclas brancas de ~29px para ~23px — mais razoáveis que o piano inteiro
  em telas grandes. As teclas pressionadas (soando/acessas do transporte)
  mantêm a mudança visual.

---

## Sessão — Tecla acesa alinhada com a nota cainda no ataque (20/11/2026)

**O dono pediu:** a nota sendo tocada (tecla acesa no piano, modo play)
deve estar alinhada verticalmente com a nota cainda "para ser tocada" no
instante do ataque — ou seja, o topo da tecla acesa coincide com o pico
da nota que está caindo para ser tocada.

**Diagnóstico:** no momento do ataque, a tecla acesa do piano estava
flutuando ~16–30px acima da nota cainda (a linha de ataque fica no fundo
do FallingNotes, que ficava ~15px acima do piano).

**A correção:** `PartituraScreen` mede, via efeito, o alvo — quando
tocando, o topo das notas atacando (d≈0) — e desloca o piano (`marginTop`)
até esse alvo. Parado, o piano volta para a linha de ataque (fundo do
FallingNotes, "encostada" no teclado, como a régua diz). O ref da raiz
do `FallingNotes` expõe o contêiner.

**Verificado (Playwright):**
- PARADO: piano top = 607 = fundo do FallingNotes (linha de ataque).
- PLAY (C4 ataca): nota cainda [578, 606]; tecla C4 acesa [579, 675] —
  o topo da tecla acesa (579) = topo da nota (578/579). Alinhados.
- 416 passam / 0 falham; lint sem novas advertências; print:
  `.superpowers/shot-alinhamento-atual.png`.

**Detalhe da implementação:** `setMargemPiano(margemPiano + delta)`
(sem o updater funcional) torna a escrita idempotente se o efeito rodar
duas vezes antes do commit — o updater funcional `m + (target - atual)`
compensava o delta de novo quando `atual` ainda não refletia o estado
atualizado.

---

## Sessão — Nota cainda alinhada horizontalmente com a tecla do piano (20/11/2026)

**O dono relatou:** "a nota cainda está apontando na direção da nota Mi,
mas a tecla que acende é Fá" — ou seja: blocos de notas caindas estavam
desalinhados horizontalmente das teclas do piano: as colunas das notas
(`posicaoBranca`) são porcentagem da LARGURA do container — os dois
containers eram diferentes (FallingNotes: 918px na x=309; piano: 814px
na x=361), então a mesma lane caía fora do centro das teclas (ex.:
falling C4 na x=493 vs piano C4 na x=524).

**Diagnóstico:** comparativo de rects durante reprodução do "Escala
cromática (2 oitavas)": `fallingC4 [493, 519]` vs `pianoC4 [524, 548]`.

**A correção:** `PartituraScreen` mede via efeito o retângulo do grupo do
teclado (`[aria-label="Teclado virtual"]`, referência das teclas visíveis)
e desloca o FallingNotes (`marginLeft`) até a mesma origem — e a largura
do FallingNotes até a mesma largura do piano. A medição é idempotente
(subtraindo a margem já aplicada), então o efeito pode rodar antes do
commit sem desalinhar de novo.

**Verificado (Playwright):**
- `fallingC4 [524, 547]` == `pianoC4 [524, 548]` — horizontalmente alinhados.
- Vertical: no ataque, nota [578, 606] vs tecla acesa C4 [579, 675] — topos iguais (alinhados).
- Parado: piano no fundo do FallingNotes (607).
- 416 passam / 0 falham; lint sem novas advertências; print:
  `.superpowers/shot-alinhamento-atual.png`.

---

## Sessão — Piano encostado na linha de ataque (sinopse das duas correções, 20/11/2026)

**O dono reclamou que em peças como o Hino Nacional Brasileiro, ao
abrir a partitura tocável com o piano e clicar em "Começar", o piano
deslocava-se verticalmente para cima — a linha laranja do FallingNotes
(o rodapé, aonde as notas caem) acabava ficando "no meio do teclado
virtual" — estranho.**

**O que acontecia:** meu efeito original moveu o piano para o topo das
notas atacando quando `tocando` (o piano "colava" na nota) — mas isso
fazia o piano pular quando começava a reprodução: a linha de ataque
ficava no meio do piano.

**A correção:** alinhar o piano sempre na linha de ataque —
`pianoEl.top == caindoEl.bottom` — em qualquer estado (parado ou
tocando). As teclas acesas ficam na linha; as notas atacando chegam no
piano — alinhado verticalmente, sem jump.

**Caminho do arquivo:** corrigido em 2 correções diferentes:
- 4bc2253 — tecla acesa alinhada ao pico da nota cainda no ataque (piano
  no topo da nota atacando quando tocando).
- 5ab7bba — notas caindas alinhadas horizontalmente às teclas do piano
  (contêineres do FallingNotes espelhados no do piano).
- Ação atual — piano sempre na linha de ataque (fundo do FallingNotes).

**Verificado (Playwright):**
- PARADO: piano y=607 == fundo do FallingNotes (607).
- PLAY: piano y=607 — idêntico a parado — sem pico.
- Horizontal: `fallingC4 [524, 547]` == `pianoC4 [524, 548]`.
- Notas atacando descendo até a accessed key no piano — alinhado.

---

## Sessão — Verificação do alinhamento no Hino Nacional Brasileiro (20/11/2026)

**Ação:** reproduz o Hino Nacional Brasileiro pela Home → Biblioteca →
Catálogo de peças → Brasil 9 peças → "Hino Nacional Brasileiro" →
"Ver partitura" → "Começar" e medi via Playwright no ataque.

**Antes do fix de hoje (e da verificação):** há notas caindas
desalinhadas das teclas do piano — cujo blame começou em peças de notas
pretas e repetições do Hino.

**Verificado no Hino:**
- PARADO: piano y=630 == caindoBottom 630 — encostado na linha.
- PLAY: piano y=630 == caindoBottom 630 — sem pico ao tocar.
- Acesso: tecla C4 acesa no piano em [524, ~728]; nota cainda atacando
  (d≈2) cobrindo a accessed — alinhada verticalmente.
- Horizontal: fallingC4 x=524 == pianoC4 x=524.
-errors: [] (nenhum erro no console).

**Print:** `.superpowers/shot-hino-atack.png`.

**Resumo das 3 correções das sessões de 20/11/2026:**
1. `4bc2253` — tecla acessa alinhada ao pico da nota cainda no ataque (piano no topo das notas atacando).
2. `5ab7bba` — notas caindas alinhadas horizontalmente às teclas do piano (FallingNotes deslocado/alongado até o grupo do teclado).
3. `02ee052` — piano encostado sempre na linha de ataque (sem pico ao tocar — o "eixo" do Hino: linha no meio do piano).
# Spike — VexFlow vs ABCjs — Fase 5 (Visualização Musical)

**Objetivo:** comparar tecnologias de notação musical antes de integrar a Fase 5
(visualização de partitura estática + notas caindas sincronizadas).

**Ambas spikes funcionaram:**
- **Spike do VexFlow** (`SpikeVexflow.jsx`) — staff + notas renderizados — formato formal.
- **Spike do ABCjs** (`SpikeAbcjs.jsx`) — staff + notas renderizados — título "Escala de Dó".

## Veredito (medido via Playwright no DOM)

| Aspecto | VexFlow | ABCjs |
|---|---|---|
| Título da peça renderizado | Não (só o staff) | Sim ("Escala de Dó") |
| Staff size | 5 linhas em y 40–100, largura 700px | 5 linhas em y 77–108, largura 770px |
| Formato das notas | Barras de notas (StaveNote) | Círculos (noteheads — formato ABC) |
| Notas renderizadas | 5 notas (barra em staff) | 8 notas |
| Estilo | Formal | Mais simples, título incluído |
| Vantagem | Notação de verdade — fácil de integrar no app | Renderiza título + notas textuais, leve |

## Recomendação

**VexFlow.** Staff formal + fácil integração no app. O ABCjs é interessante
mas o staff tem mais espaço e o renderização de notas é menos "de verdade"
para o nosso app.

## Próximos passos (Fase 5)

1. Spike VexFlow ficou OK — **decisão: VexFlow**.
2. F5-02 — partitura estática de VexFlow para exercícios do app (Escala de
   Dó, arpejos, acordes, levadas).
3. F5-03 — notas caindas sincronizadas com o metrônomo (motor já existe).
4. F5-04/F5-05 — links de vídeo por padrão/peça/levada (completa — sugestões
   verificadas por HTTP 200 + título/crédito oficiais) + PartituraScreen
   unificada (pentagrama + notas caindo + grade + vídeo).

## F6-03 — Loop de trecho e Pausar/Continuar (Fase 6, encerrada)

**O que fiz:** loop de trecho no motor do transporte (`patternPlayer.js`):
`setLoop(início, fim)` + `tick()` reâncora no início do trecho quando passa do
fim (sem terminar). A API pública ganhou `setLoop`, `pausar` e `retomar`. Na
tela (`PartituraScreen`): botões de "Início/Fim do loop", "Sem loop",
"Pausar/Continuar" (aparecem na forma prática; em espera já existia o
checkpoint pausado).

**Testes:** 5 novos em `patternPlayer.test.js` (loops normalizam, sem loop
termina, com loop não termina depois do fim). 420/420 passam.

**Verificado via Playwright:** status "Tocando" com loop marcado após 5s;
"Pausar" → "Esperando a sua nota"; "Continuar" → "Tocando"; "Sem loop"
recomeça o padrão normalmente.

## F6-06 — Teclado MIDI USB via Web MIDI (Fase 6)

**O que fiz:** `src/lib/midiInput.js` — wrapper do Web MIDI
(`supportsWebMidi`, `listMidiInputs`, `connectMidi`); botão "Conectar
teclado MIDI" na `PartituraScreen` — notas do teclado disparam
`transport.pressMidi`. **Aviso:** quando o navegador não suporta Web MIDI, o
botão desativa e mostra "Este navegador não suporta Web MIDI — use um
navegador com suporte a teclado MIDI."

**Verificado:** headless Chromium não suporta Web MIDI → botão desativado +
aviso visível; os utilitários no Node não lançam. Lint 0 erros; 422/422
testes.

## F7A — Nuvem e contas (Fase 7, Fase 7A)

**O que fiz (tudo montado para F7A):**
- `npm install @supabase/supabase-js`; `src/lib/supabase.js` (client memoizado).
- `src/lib/cloudSync.js`: `cloudLogin/cloudSignup/cloudLogout/cloudUserEmail/cloudUserId`,
  `ensureCloudProfile`, `cloudPullAndMerge`, `cloudPush`, e o merge
  `mergeBackups/mergeEntityLists/mergeObjectByUpdatedAt/escolherMaisRecente`
  (mais recente vence por entidade; empate → remoto).
- `supabase/schema.sql` — tabelas `profiles` (aluno/professor, RLS: todos lêem
  o tipo, dono edita/cria próprio) e `backup` (RLS: só o dono, BackupData/AppState).
- `.env.local` (ignorado) + template com `VITE_SUPABASE_URL`/`VITE_SUPABASE_PUBLISHABLE_KEY`.
- `src/screens/SettingsScreen.jsx` — card "Nuvem": status, login (email+senha,
  "Entrar"/"Criar conta"), seleção de tipo (aluno/professor), "Sair",
  "Sincronizar agora", alertas de erro.
- `src/App.jsx` — estado `cloud` + `nuvemEntrar/nuvemCriarConta/nuvemSair/nuvemSincronizar`
  (login: pull+merge → `setState`; sincronizar: `cloudPush` + toast).

**Tratamento de conflito:** merge por entidade — `updatedAt/createdAt/completedAt`,
mais recente ganha. Sem credenciais: `hasSupabaseConfig()` desliga o
`cloudUserEmail` mount (status "sem_conta") e o card mostra o formulário.

**Verificado via Playwright (`localhost:5173`):** Cartão "Nuvem" na
SettingsScreen: emailInput + botões Entrar/Criar conta presentes. Lint 0
erros; 427/427 testes.

**Depois de conseguir a URL + chave (`https://…supabase.co` + chave
publishable em `.env.local`):** testes reais com credenciais do projeto:
- Signup via `Criar conta`: fix do bug inicial (`signUpWithPassword` →
  `signUp` do @supabase/supabase-js 2.119.2). Captura do corpo do request:
  `POST /auth/v1/signup` com `{"email":…,"password":…,"data":{}}`.
- 429 `over_email_send_rate_limit` do Supabase (limite de signups do
  projeto) — o app exibe o erro do servidor corretamente.
- Happy path verificado com Playwright **com interceptação (mock)** da Web
  API do Supabase: `Criar conta` → `Conectado como ze@12notas.dev` +
  botões `Sair`/`Sincronizar agora`; `Sair` → voltou ao estado
  "sem_conta"; `Entrar` → `Conectado como ze@12notas.dev`.

**Nota F7A:** o app não fala de "sessão inválida" — o erro do servidor
Supabase aparece verbatim no card (fácil de corrigir no painel).

**Aguardando:** projeto Supabase criado — `VITE_SUPABASE_URL` +
`VITE_SUPABASE_PUBLISHABLE_KEY` em `.env.local` (aplicar
`supabase/schema.sql` no SQL Editor). Com as credenciais: Entrar/SignUp →
Puxa+merge → "Sincronizar agora".

Próximo: **F7B — Professor** (turma por convite, visão de progresso/sessões,
atribuir rotinas com prazo, feedback por sessão, aulas e materiais).

### NOTA F8 (superpowers)

Planejo a Fase 8 (Polimento e futuro) quando F7 estiver estável:
UI passado pelo fluxo (cadastro w/ toast, validação de e-mail/senha),
Docs F7B/F7C (PLANO + DIARIO), refinamento do schema F7B/F7C.

## F7B fatia 1 — Turma por convite + painel do professor (Fase 7)

**O que fiz:**
- **Schema:** `classrooms`, `classroom_members`, `invites` (com RLS — aluno vê apenas os próprios dados; professor vê apenas os alunos da própria turma; + política "professor lê backup dos alunos da turma" na tabela `backup`).
- **cloudSync:** `gerarCodigoConvite`, `criarTurma`, `listarTurmasDoProfessor`, `listarTurmasDoAluno`, `criarConvite`, `entrarNaTurma`, `listarAlunosDaTurma`, `buscarProgressoAluno`.
- **UI:** `ProfessorScreen` (criar turma, gerar convite, ver alunos + progresso), `EntrarTurmaScreen` (código de convite → entrar), MoreScreen sem "soon" para Professor + card "Entrar em turma".
- **App.jsx:** rotas "professor" e "entrar-turma", passando `cloud` e `userName`.

**Verificado via Playwright (`localhost:5173`):** ambas as telas renderizam sem erros — "Criar nova turma" e "Código de convite" presentes. Lint 0 erros; 428/428 testes; build ✓.

**Pendente (fatia 2):** atribuir rotinas com prazo, feedback por sessão, aulas e materiais.

**Importante:** o usuário precisa re-rodar `supabase/schema.sql` no SQL Editor (novas tabelas + RLS + grants) para F7B fatia 1 funcionar.

## F6-05 — Partitura sincronizada (P3)

Verificado por código: a `ScoreView` rola pelo `progress` (0..1) passado do
`PartituraScreen` — `progressoPentagrama = passoAtual/total`, com
`passoAtual = stepAtTime(pattern, bpm, elapsedMs)` — ou seja, o pentagrama
acompanda o play já na forma prática.

## Prints

- `.superpowers/shot-spike-vexflow.png` — VexFlow (sem título, staff 5 linhas).
- `.superpowers/shot-spike-abcjs.png` — ABCjs (com título, staff 5 linhas).

# F5-02 — partitura estática com VexFlow (Fase 5)

**O que fiz:** o spike `SpikeF5Staff.jsx` — staff treble + 4/4 + assinatura de
tom (C major, do primeiro padrão do catálogo) renderizados com o VexFlow.

**Mapeamento que descobri (VexFlow 5):**
- `patternToStaff` devolve `midi` (altura MIDI) e `dur` (em passos) — o spike
  mapeia `midi` → pitch do staff (`c/4` = C4 = 60, octava = `Math.floor(midi/12)-1`)
  e `dur` → código de duração. Códigos válidos: `w`, `h`, `q`, `16`… — em V5
  não existe `e` (não é um alias válido).
- `Voice` em modo STRICT: `totalTicks = numBeats × beatValue × 1024` e
  `isComplete()` exige `ticksUsed == totalTicks`. O Escala de Dó tem 15 notas
  `h` (8192 tiques cada = 122880) → `numBeats = 30`, `beatValue = 4`. Verifiquei
  empírico em node (`isComplete: true`).
- Staff precedente: `new Stave(0, 10, 740)` com `addClef("treble")`,
  `addKeySignature(tom)`, `addTimeSignature("4/4")`.

**Verificação (Playwright no DOM, tela "Spike F5" do app):** abre sem
errors no console; staff SVG renderizado com 25 paths e 15 noteheads
(`\ue0a3`) = 15 notas do Escala de Dó. Print:
`.superpowers/shot-spike-f5-staff.png`.

**Decisão ficada:** F5-02 de VexFlow ✓ — a escolha do spike da Fase 5 se sustenta.

---

## Sprint — F7B fatia 1: Turma por convite + painel do professor

**O que construí:** schema no Supabase (`classrooms`, `classroom_members`, `invites`) com RLS; funções em `cloudSync.js` (`criarTurma`, `listarTurmasDoProfessor`, `listarTurmasDoAluno`, `criarConvite`, `entrarNaTurma`, `listarAlunosDaTurma`, `buscarProgressoAluno`, `removerAlunoDaTurma`, `sairDaTurma`); telas `ProfessorScreen` e `EntrarTurmaScreen`; entrada na turma por código de convite de 6 caracteres; painel do professor com lista de alunos e progresso (rotinas, sessões, XP); botões de remover aluno e sair da turma.

**Conceitos que aprendi:**
- **RLS e roles:** políticas `TO anon` não se aplicam a usuários autenticados (role `authenticated`). Para o app funcionar com login, as políticas precisam valer para todos os roles (ou `authenticated`). Subqueries cruzadas entre tabelas com RLS geram "infinite recursion" — resolvido com funções `SECURITY DEFINER`.
- **SECURITY DEFINER:** função que executa como o dono da tabela, bypassando o RLS. Útil para operações que precisam ler/escrever tabelas protegidas (ex.: incrementar contador de usos de convite, entrar na turma, remover aluno).
- **Supabase session:** `auth.getSession()` precisa ser awaited; o JWT precisa estar setado no cliente para `auth.uid()` funcionar nas políticas. `signInWithPassword` seta a sessão automaticamente.
- **Convite por código:** o código é o segredo; o aluno lê o convite por código (`USING (true)`) e entra via função SECURITY DEFINER.

**O que ainda me deixou dúvida:** como lidar com a expiração de sessão no cliente e com a confirmação de e-mail no Supabase (rate limit em testes). A migração de usuários criados direto no dashboard exige criação manual de perfil.

**O que faria diferente:** começar as políticas de RLS já aplicáveis a `authenticated` (ou sem role) desde o início; usar funções SECURITY DEFINER para todas as operações de escrita cruzada; testar o fluxo completo com duas contas cedo.

---

## Sprint — Redesign: professor direto (sem turma)

**O que construí:** remoção do intermédio de turma; aluno liga-se diretamente ao professor via código de convite. Tabelas `professor_students` e `professor_invites`; RLS e RPCs atualizadas para usar `professor_id`/`student_id`. Telas `ProfessorScreen` e `EntrarTurmaScreen` reescritas para o modelo direto. Atribuições aparecem em "Minhas rotinas" do aluno com botões "Aceitar" (copia para rotinas pessoais, editável) e "Concluir" (manual). Materiais suportam envio para aluno específico ou todos.

**Conceitos que aprendi:**
- **Redesign de modelo:** trocar "turma" por "vínculo direto professor-aluno" simplifica RLS (sem subqueries cruzadas) e a UX.
- **Snapshot imutável + cópia editável:** a rotina atribuída é um snapshot (não muda se o professor editar a original); o aluno pode "aceitá-la" como cópia pessoal e editar livremente.
- **Status manual:** conclusão é marcada pelo aluno (não automática), preservando o significado pedagógico.

**O que ainda me deixou dúvida:** materiais com anexo de arquivo (upload no material) ainda não integrado ao UI de envio — por enquanto só link/texto. Notificações push e resposta do aluno ao feedback ficam para F7C.

**O que faria diferente:** planejar o modelo de vínculo direto desde a fatia 1, evitando a refatoração de turmas.

---

## Sprint — F7C: Comunidade fechada, notificações e privacidade (Fase 7)

**O que construí:** feed fechado por professor com posts, comentários e
curtidas; moderação pelo professor (e remoção do próprio conteúdo pelo autor);
notificações in-app com badge na tela Mais, na sidebar e na navegação inferior
(polling de 30 s); política de privacidade em linguagem simples e botão de
exclusão da conta. No Supabase: tabelas `posts`, `post_comments`, `post_likes`,
`notifications`, `push_subscriptions`, RLS por vínculo direto professor↔aluno e
RPC `apagar_minha_conta()` (SECURITY DEFINER).

**Conceitos que aprendi:**
- **Comunidade fechada por vínculo:** a RLS decidiu quem vê o post usando o
  `professor_id` do post — ou o próprio professor, ou um aluno presente em
  `professor_students` com aquele professor. Aluno de outro professor não vê.
- **Snapshot + agregação:** contagens de curtidas/comentários são derivadas das
  tabelas relacionadas (`contagensDoFeed`), não guardadas no post; a UI recebe
  uma lista pronta e não precisa de uma consulta por post.
- **Notificação sem push real:** sem HTTPS, VAPID keys ou edge function, o
  caminho confiável no uso atual é in-app: contador de não lidas consultado ao
  entrar e periodicamente, com falha silenciosa quando offline.
- **Exclusão em cascata:** apagar o usuário em `auth.users` remove perfil,
  backup, vínculos, posts e notificações por `ON DELETE CASCADE`; a RPC roda
  como `SECURITY DEFINER` e só aceita `auth.uid()`, então ninguém apaga a conta
  de outro usuário.
- **Reaplicação de schema:** `CREATE POLICY` falha se a política já existe
  (erro 42710). `DROP POLICY IF EXISTS` antes de **cada uma** das políticas —
  inclusive as das seções antigas de turma e as do vínculo direto — deixa o
  `schema.sql` reexecutável; um teste estrutural (`supabase/schema.test.mjs`)
  confere o pareamento DROP→CREATE para não esquecer nenhuma.

**O que ainda me deixou dúvida:** a aplicação real do SQL no Supabase e o smoke
com duas contas (professor e aluno) não foram feitos aqui — sem sessão real não
dá para confirmar notificações nem permissões de moderação ponta a ponta. Web
push e consentimento de responsável por menores ficaram adiados; anexo de
arquivo em materiais também segue pendente.

**O que faria diferente:** escrever os testes SSR/aggregation antes do código da
tela e das funções — o que já estava escrito precisou ser verificado depois,
com menos poder de descoberta. Também teria validado as RPCs com duas contas
antes de montar a UI de moderação.

**Verificação:** 434/434 testes; lint 0 erros; build ✓. Smoke no navegador em
`localhost:5173`: Mais → Comunidade mostra o aviso de comunidade fechada e a
orientação para entrar na nuvem, sem erros no console; Privacidade visível.

---

## Sprint — F7D: vídeos na comunidade por link (Fase 7)

**O que construí:** o aluno publica o vídeo no próprio YouTube ou Instagram e
cola o link no composer da comunidade. Um normalizador único (`videoLinks.js`)
aceita `watch`, `youtu.be`, `shorts`, `/p/`, `/reel/` e `/reels/` e guarda só a
URL canônica em `posts.video_url`; a RPC `criar_post` ganhou o 4º argumento e o
`CHECK` do banco barra qualquer formato fora do canônico. No feed, o YouTube
embute com link "Abrir no YouTube" abaixo; o Instagram tenta oEmbed e cai para
"Abrir no Instagram" quando o post não é embutível.

**Decisão — links externos, não upload:** o vídeo fica na plataforma do aluno
por cota e privacidade. O Supabase Free tem 1 GB de storage e 5 GB de egress —
vídeo não cabe sem migrar para o Pro. O canal da escola via YouTube Data API
exigiria cota própria de inserções e escolher entre público/unlisted (qualquer
pessoa com o link vê) ou privado (só a conta da escola vê); publicar no perfil
do aluno deixa a visibilidade com ele e custa zero de storage ao app.

**Privacidade:** a tela "Seus dados" agora diz que o app guarda apenas o link,
que o arquivo continua no YouTube ou Instagram do aluno, que essas plataformas
recebem a visita e podem usar cookies próprios, e que o app não recebe nem
guarda o que o Instagram devolve. O HTML/metadados do oEmbed vivem só no estado
do componente — nada no Supabase, nada no `localStorage`. Nenhuma dependência
nova: os testes de renderização seguem no padrão SSR com esbuild.

**O que aprendi:** normalizar na entrada e validar de novo no banco evita que
um INSERT direto (a política de escrita do autor continua permitindo) grave um
link que o player não entende. Um único normalizador para composer e card
garante que o que foi aceito na publicação é o que será exibido depois.

**O que ainda me deixou dúvida:** posts de contas privadas, Stories e embeds
desativados não têm player dentro do app — viram link externo por decisão, não
por erro. O limite de 1.000 requisições/hora do oEmbed pode exigir busca só
para cards visíveis se a comunidade crescer; hoje isso não se aplica.

**O que faria diferente:** nada de fundamental — a fatia confirmou que a
restrição de cota do Free é uma boa âncora de discussão com o professor antes
de prometer vídeo dentro do app.

**Verificação:** 453/453 testes; lint 0 erros (só avisos pré-existentes);
build ✓. O teste SSR da Privacidade falhou primeiro nos dois novos asserts
(`guarda apenas o link` e `YouTube ou Instagram`) e passou depois do texto.
