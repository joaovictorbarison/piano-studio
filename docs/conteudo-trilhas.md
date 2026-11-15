# Conteúdo por trilha — briefings

**O que é isto:** o insumo de conteúdo para o Lote 3 do motor de partitura
(a tela de Aulas). Cada seção abaixo vira uma lição escrita pelo projeto.
**Fonte de referência:** [pianochord.org](https://www.pianochord.org) — conteúdo
reedigido em português, nada copiado. Ver `docs/LICENCAS.md`.
**Exercícios:** os que existem no catálogo atual têm o `id`; os marcados como
"novo (Fase 2)" entram no `exerciseCatalog.js` na Fase 2 deste plano.

Formato de cada lição: **objetivo** (uma frase), **blocos** (texto, exemplo,
dica) e **exercício**.

---

## Trilha 1 — Fundamentos do Teclado

*O que o Terra da Música já cobre:* notas nas teclas, dedilhado, regiões,
postura, coordenação. *Lacuna que o pianochord preenche:* enarmonia, padrão de
12 notas, posição das mãos, dedilhado de tríades.

### `l-enarmonia` — Teclas brancas, pretas e enarmonia

**Objetivo:** entender por que a mesma tecla tem dois nomes e quando usar cada
um.

**Blocos:**
- **Texto:** as teclas brancas são C–D–E–F–G–A–B; as pretas ficam entre elas e
  recebem o nome da tecla vizinha com `#` (à direita) ou `b` (à esquerda). O
  padrão de 12 notas se repete por todo o teclado.
- **Exemplo:** a tecla entre C e D é C# ou Db — a mesma altura, nomes
  diferentes. Entre E e F, e entre B e C, não há tecla preta.
- **Dica:** a grafia depende da tonalidade. Em Dó maior, use Bb; em Si bemol
  maior, use Bb também; em Fá sustenido maior, o mesmo som é E#. A regra é
  manter a escala sem repetir letra.
- **Dica:** não existe E# nem B# como tecla; mas eles aparecem na notação
  (F# maior tem E#).

**Exercício:** nenhum (lição de referência).

### `l-maos-no-teclado` — Onde colocar as mãos

**Objetivo:** tocar no meio do teclado e parar de olhar para as mãos.

**Blocos:**
- **Texto:** o teclado tem mais grave à esquerda e mais agudo à direita. Os
  acordes soam melhor no meio; muito baixo fica abafado, muito alto atrapalha a
  melodia. Mire a mão por volta do Dó central.
- **Exemplo:** um acorde de C maior (C–E–G) cabe em várias oitavas; escolha a
  que fica perto do centro.
- **Dica:** olhar para o teclado impede você de ler a cifra ou a partitura.
  Treine tocar os acordes sem olhar; a memória muscular cobre o resto.

**Exercício:** `tec-dedilhado-triades` (novo, Fase 2).

**Fonte:** pianochord.org — [Notes on the keyboard](https://www.pianochord.org/keyboard-notes.html)

---

## Trilha 2 — Ritmo e Leitura

*O que o Terra da Música já cobre:* figuras rítmicas, compasso, leitura
rítmica, claves. *Lacuna:* a ponte entre a partitura e a cifra.

### `l-cifras-para-leitura` — Como ler uma cifra ao lado da pauta

**Objetivo:** entender o que o símbolo de cifra diz e como ele se relaciona com
a notação.

**Blocos:**
- **Texto:** a cifra (C, Am, G7) diz o acorde por extenso; a pauta diz quando
  e como tocá-lo. O diagrama mostra as notas no teclado.
- **Exemplo:** a cifra `C7` significa o acorde C–E–G–Bb; na pauta, ele pode
  aparecer em vários ritmos.
- **Dica:** comece lendo a cifra como "o acorde do compasso" e a pauta como
  "o desenho rítmico".

**Exercício:** `lei-primeira-vista` (existe).

**Fonte:** pianochord.org — [Chord symbols](https://www.pianochord.org/chord-symbols.html)

---

## Trilha 3 — Acordes e Cifras

*O que o Terra da Música já cobre:* tríades, tétrades, as 5 tétrades, inversões,
encadeamentos. *Lacuna:* taxonomia completa, fórmulas, símbolos raros, notas
omitidas.

### `l-taxonomia` — Tríade, tétrade, extensão, suspenso, adicionado, alterado

**Objetivo:** dar nome a cada família de acorde.

**Blocos:**
- **Texto:** tríade (3 notas), tétrade (4), extensão (5 ou mais), suspenso
  (substitui a terça), adicionado (soma uma nota sem a sétima), alterado (muda
  a 5ª/9ª/11ª/13ª).
- **Exemplo:** C (tríade), C7 (tétrade), C9 (extensão), Csus4 (suspenso),
  Cadd9 (adicionado), C7#9 (alterado).
- **Dica:** o número no símbolo não é a quantidade de notas: em Cmaj7, o 7 é a
  sétima da escala.

**Exercício:** `teo-campo-harmonico` (existe).

### `l-formulas` — As fórmulas em semitons

**Objetivo:** montar qualquer acorde a partir da fórmula.

**Blocos:**
- **Texto:** os intervalos em semitons a partir da raiz definem o acorde.
  Tríade maior 4+3, menor 3+4, diminuta 3+3, aumentada 4+4. Dominante 7 é
  4+3+3; maior 7 é 4+3+4; menor 7 é 3+4+3.
- **Exemplo:** C7 = C, E, G, Bb. F#7 = F#, A#, C#, E.
- **Dica:** decore as tríades e as sétimas mais comuns; as extensões são as
  sétimas com mais terças empilhadas.

**Exercício:** `teo-intervalos` (existe).

### `l-simbolos` — O guia de símbolos

**Objetivo:** ler qualquer cifra.

**Blocos:**
- **Texto:** letra maiúscula = raiz; `m`/`min` = menor; `7` = dominante;
  `maj7` = maior 7; `°` = diminuto; `ø` = meio-dim; `△` = maior; `/` = baixo
  alternativo; `no3` = sem a terça; `OMIT` = nota omitida; `alt` = alterado;
  `+` = sustenido/aumentado; `-` = bemol/menor.
- **Exemplo:** `C/E` é C maior com E no baixo; `C-7` é C menor 7.
- **Dica:** o guia completo está em `src/data/chordSymbols.js`.

**Exercício:** `teo-montar-progressao` (novo, Fase 2).

### `l-omissao` — O que omitir em 9/11/13

**Objetivo:** saber quais notas tirar para o acorde caber na mão.

**Blocos:**
- **Texto:** em 9, omita a 5ª; em 11, omita a 3ª; em 13, omita 5ª, 9ª e 11ª.
- **Exemplo:** C9 = C–E–Bb–D (sem G). C13 = C–E–Bb–A (sem G, D, F).
- **Dica:** a fundamental pode faltar se o baixista a cobre; 3ª e 7ª são as
  notas que definem o acorde.

**Exercício:** `tec-shell-voicing` (novo, Fase 2).

**Fonte:** pianochord.org — [Extended chords](https://www.pianochord.org/extended.html)

---

## Trilha 4 — Escalas e Dedilhado

*O que o Terra da Música já cobre:* escalas maiores, modais, dedilhado, Hanon.
*Lacuna:* o polegar sob os dedos.

### `l-polegar` — O polegar passa por baixo

**Objetivo:** tocar a escala de dó maior com o polegar passando sob os dedos.

**Blocos:**
- **Texto:** na subida, o polegar passa por baixo após o 3º dedo; na descida,
  o 3º dedo passa por cima do polegar. O movimento é pequeno e o pulso gira.
- **Exemplo:** C–D–E–F–G–A–B–C com a mão direita (1-2-3-1-2-3-4-5).
- **Dica:** devagar e com som uniforme; a pressa cria tensão.

**Exercício:** `tec-escala-dol-polegar` (novo, Fase 2).

**Fonte:** pianochord.org — [Piano Mentor](https://www.pianochord.org/piano-mentor/start.html)

---

## Trilha 5 — Campo Harmônico e Funções

*O que o Terra da Música já cobre:* harmonia funcional 1 (mód. 3–4). *Lacuna:*
Roman numerals, funções, transposição, resolução.

### `l-romanos` — Roman numerals e funções tonais

**Objetivo:** ler e usar os numerais romanos.

**Blocos:**
- **Texto:** I (tônica), IV (subdominante), V (dominante), vi (relativa
  menor), vii° (sensível). Maiúscula = maior, minúscula = menor.
- **Exemplo:** em Dó maior, o campo é C, Dm, Em, F, G, Am, B°.
- **Dica:** o V quer resolver no I; o V7 (G7) puxa mais forte para C.

**Exercício:** `teo-montar-progressao` (novo, Fase 2).

### `l-transposicao` — Mudar de tom mantendo as relações

**Objetivo:** transpor uma progressão para qualquer tom.

**Blocos:**
- **Texto:** transpor é andar todos os acordes pelo mesmo intervalo. Se
  C–F–G vira D–G–A, andou um tom inteiro para cima.
- **Exemplo:** `buildProgressionChords({ numerals: ["I","IV","V"] }, "G", "major")`
  devolve G, C, D.
- **Dica:** a cadência V→I é o que dá a sensação de "casa"; mantenha-a ao
  transpor.

**Exercício:** `cri-transposicao` (existe).

**Fonte:** pianochord.org — [How to combine piano chords](https://www.pianochord.org/how-to-combine-piano-chords.html)

---

## Trilha 6 — Progressões e Clichês

*O que o Terra da Música já cobre:* harmonia funcional 1 (mód. 5–8, 13).
*Lacuna:* progressões comuns, passing chords, blues.

### `l-prog-comuns` — As progressões mais usadas

**Objetivo:** reconhecer e tocar as progressões do pop e do rock.

**Blocos:**
- **Texto:** I–V–vi–IV, I–vi–IV–V, I–IV–V e I–iii–vi–IV–V–I.
- **Exemplo:** `p-1-5-6-4` em Dó: C, G, Am, F.
- **Dica:** a biblioteca `src/data/progressions.js` tem 24 progressões
  transponíveis; use-a para estudar em vários tons.

**Exercício:** `cri-improviso` (existe).

### `l-prog-jazz` — ii–V–I e I–vi–ii–V

**Objetivo:** dominar as progressões do jazz.

**Blocos:**
- **Texto:** o ii–V–I é a base do jazz; o I–vi–ii–V é o turnaround.
- **Exemplo:** `p-2-5-1` em Dó: Dm7, G7, Cmaj7.
- **Dica:** o V7 puxa para o Imaj7; o iim7 prepara o V7.

**Exercício:** `teo-montar-progressao` (novo, Fase 2).

### `l-passing` — Passing chords e linhas de baixo

**Objetivo:** ligar acordes com movimento suave.

**Blocos:**
- **Texto:** um passing chord é um acorde "no meio do caminho" entre dois
  acordes da tonalidade. Linhas de baixo descendentes/ascendentes dão
  direcionalidade.
- **Exemplo:** C → G/B → Am (o baixo desce C–B–A).
- **Dica:** em Dó, experimente C–E7/B–Am ou F–F#dim–Gm.

**Exercício:** `tec-passing-chord` (novo, Fase 2).

### `l-blues` — O blues de 12 compassos

**Objetivo:** tocar a forma mais comum do blues.

**Blocos:**
- **Texto:** 12 compassos em três fases: quatro no I, dois no IV e dois no I,
  e o final com V–IV–I e um turnaround. O dominante 7 é a cara do blues.
- **Exemplo:** em Dó: C7, F7, C7, C7 | F7, F7, C7, C7 | G7, F7, C7, G7.
- **Dica:** o "quick change" troca o segundo compasso por IV7.

**Exercício:** `cri-improviso` (existe).

**Fonte:** pianochord.org — [Chord progressions examples](https://www.pianochord.org/progressions.html)

---

## Trilha 7 — Rearmonização e Análise

*O que o Terra da Música já cobre:* harmonia funcional 1 (mód. 9, 11),
harmonização. *Lacuna:* substituições e empréstimo modal.

### `l-substituicoes` — Estendidos, alterados e melódicas

**Objetivo:** trocar um acorde por um substituto com a mesma função.

**Blocos:**
- **Texto:** um acorde estendido (9, 11, 13) substitui um triádico; um
  alterado (7#9, 7b9) substitui um dominante; a substituição melódica usa outro
  acorde com notas em comum.
- **Exemplo:** C7 → C9 ou C13; Dm7 → Dm9; G7 → G7#9.
- **Dica:** mantenha a raiz e a função; a substituição não muda o centro
  tonal.

**Exercício:** `teo-substituir-acordes` (novo, Fase 2).

### `l-emprestimo` — O acorde do modo oposto

**Objetivo:** usar acordes emprestados do modo menor (ou maior).

**Blocos:**
- **Texto:** em Dó maior, bVII (Bb), bVI (Ab) e bIII (Eb) vêm do Dó menor.
- **Exemplo:** `p-1-b7-b6-5` em Dó: C, Bb, Ab, G.
- **Dica:** o empréstimo dá cor sem sair da tonalidade; o baixo cromático é o
  que amarra a progressão.

**Exercício:** `cri-composicao` (existe).

**Fonte:** pianochord.org — [Chord substitutions](https://www.pianochord.org/substitutions.html)

---

## Trilha 8 — Acorde-Escala e Tensão

*O que o Terra da Música já cobre:* harmonia funcional 1 (mód. 10, 12),
funcional 2–4. *Lacuna:* tensões 9/11/13 e alterados.

### `l-tensoes` — As tensões e suas relações

**Objetivo:** entender o que são 9, 11 e 13.

**Blocos:**
- **Texto:** a 9ª é a 2ª uma oitava acima; a 11ª é a 4ª; a 13ª é a 6ª. Elas
  "coloram" o acorde sem mudar a função.
- **Exemplo:** C9 = C–E–Bb–D (sem a 5ª); C13 = C–E–Bb–A (sem 5ª, 9ª e 11ª).
- **Dica:** em um dominante, as tensões alteradas (b9, #9, #11, b13) criam
  tensão que pede resolução.

**Exercício:** `teo-reconhecer-qualidades` (novo, Fase 2).

### `l-alterados` — 7b5, 7#5, 7b9, 7#9

**Objetivo:** montar e usar os dominantes alterados.

**Blocos:**
- **Texto:** o alterado muda a 5ª ou a 9ª. 7b5 e 7#5 mudam a 5ª; 7b9 e 7#9
  mudam a 9ª.
- **Exemplo:** C7#9 = C–E–G–Bb–D#; C7b9 = C–E–G–Bb–Db.
- **Dica:** o #9 é a "nota blues" por excelência; o b9 aparece muito no
  menor.

**Exercício:** `teo-reconhecer-qualidades` (novo, Fase 2).

**Fonte:** pianochord.org — [Altered chords](https://www.pianochord.org/altered.html)

---

## Trilha 9 — Acordes Coloridos e Voicings

*O que o Terra da Música já cobre:* harmonia quartal, voicings one hand, Barry
Harris. *Lacuna:* inversões, voice leading, shell/rootless, quebrados.

### `l-inversoes` — Inversões e voice leading

**Objetivo:** tocar o mesmo acorde em posições diferentes para economizar
movimento.

**Blocos:**
- **Texto:** a 1ª inversão põe a 3ª no baixo; a 2ª, a 5ª. Em sétimas, há a 3ª
  inversão (a 7ª no baixo).
- **Exemplo:** C → G/B → Am: o baixo desce C–B–A e a mão quase não se move.
- **Dica:** o voice leading é a arte de mover o mínimo entre dois acordes.

**Exercício:** `tec-voice-leading` (novo, Fase 2).

### `l-voicings` — Fechado, aberto, shell e rootless

**Objetivo:** escolher a distribuição das notas entre as mãos.

**Blocos:**
- **Texto:** voicing fechado deixa as notas próximas; o aberto espalha. Shell
  é root + 3ª + 7ª; rootless tira a fundamental.
- **Exemplo:** Cmaj7 shell = C–E–B; rootless = E–B–D.
- **Dica:** com um baixista, o rootless é a escolha; solo, o shell dá base.

**Exercício:** `tec-shell-voicing` e `tec-rootless-voicing` (novos, Fase 2).

### `l-quebrados` — Arpejo, baixo de Alberti e valsa

**Objetivo:** tocar os acordes nota a nota.

**Blocos:**
- **Texto:** o arpejo sobe e desce as notas; o baixo de Alberti faz baixo–agudo–
  médio–agudo; a valsa marca baixo no 1 e acorde no 2 e 3.
- **Exemplo:** C maior em Alberti: C–G–E–G.
- **Dica:** o arpejo é a base de muitos acompanhamentos clássicos e populares.

**Exercício:** `tec-baixo-alberti` e `tec-arpejo-setima` (novos, Fase 2).

### `l-tecnicas` — Rolled, split, stab, root+fifth, pedal tone

**Objetivo:** variar a forma de tocar o mesmo acorde.

**Blocos:**
- **Texto:** rolled (roda o acorde de baixo para cima), split (tocar a raiz e
  depois o restante), rhythmic stab (acorde curto e seco), root+fifth (raiz e
  quinta alternadas), pedal tone (repetir o baixo), grace-note (nota de
  passagem rápida).
- **Exemplo:** em C, root+fifth é C–G–C–G; pedal tone é C–C–C com os acordes
  mudando acima.
- **Dica:** alterne as técnicas para não cair na mesmice.

**Exercício:** `tec-acorde-quebrado-pedal` (novo, Fase 2).

**Fonte:** pianochord.org — [Broken chords](https://www.pianochord.org/broken-chords.html) e [Voicings](https://www.pianochord.org/voicings.html)

---

## Trilha 10 — Levada por Estilo

*O que o Terra da Música já cobre:* bossa, samba, chorinho, baião, blues, jazz.
*Lacuna:* quebrados como acompanhamento.

### `l-quebrados-levada` — Quebrados no acompanhamento

**Objetivo:** usar arpejo e Alberti dentro da levada.

**Blocos:**
- **Texto:** o acompanhamento pode alternar o acorde em bloco e o acorde
  quebrado; o arpejo preenche os contratempos.
- **Exemplo:** na bossa, o baixo marca 1 e 3 e a mão direita toca o acorde; um
  trecho em arpejo alivia a textura.
- **Dica:** grave a levada e ouça se o quebrado está no tempo.

**Exercício:** `tec-valsa-34` (novo, Fase 2).

**Fonte:** pianochord.org — [Broken chords](https://www.pianochord.org/broken-chords.html)

---

## Trilha 11 — Improvisação e Composição

*O que o Terra da Música já cobre:* improvisação e composição melódica.
*Lacuna:* pentatônica e play by ear.

### `l-penta` — Pentatônica sobre progressões

**Objetivo:** improvisar com a pentatônica sem errar.

**Blocos:**
- **Texto:** a pentatônica maior tem 5 notas (C–D–E–G–A) e "cabe" em quase
  todo acorde da tonalidade.
- **Exemplo:** sobre C–F–G, improvise com C–D–E–G–A.
- **Dica:** o play by ear é treino de reconhecer o centro tonal e os
  intervalos; comece com músicas de 4 a 6 notas.

**Exercício:** `cri-improviso` (existe) e `cri-tocar-por-ouvido` (novo, Fase 2).

**Fonte:** pianochord.org — [Play By Ear](https://www.pianochord.org/play-by-ear/start.html)

---

## Trilha 12 — Repertório

*O que o Terra da Música já cobre:* repertório para piano, bossa, jazz.
*Lacuna:* músicas para tocar por ouvido, em ordem de dificuldade.

### `l-ouvir-tocar` — Músicas por ouvido, em ordem de dificuldade

**Objetivo:** montar um repertório tocado de ouvido, do mais simples ao mais
complexo.

**Blocos:**
- **Texto:** as músicas estão ordenadas pelo número de notas: 4, 5, 6…
  Comece pelas de 4 notas e suba.
- **Exemplo:** "Mary Had a Little Lamb" (4 notas), "When the Saints" (5),
  "Twinkle, Twinkle" (6).
- **Dica:** antes de tocar, cante a melodia; depois procure as notas no
  teclado. Use o metrônomo.

**Exercício:** `cri-tocar-por-ouvido` (novo, Fase 2).

**Fonte:** pianochord.org — [Play By Ear](https://www.pianochord.org/play-by-ear/start.html)

---

## Resumo

- **25 lições** distribuídas em 12 trilhas.
- **Exercícios existentes** usados: `lei-primeira-vista`, `teo-campo-harmonico`,
  `teo-intervalos`, `cri-transposicao`, `cri-improviso`, `cri-composicao`.
- **Exercícios novos (Fase 2):** `tec-dedilhado-triades`, `tec-escala-dol-polegar`,
  `tec-arpejo-setima`, `tec-baixo-alberti`, `tec-valsa-34`, `tec-voice-leading`,
  `tec-shell-voicing`, `tec-rootless-voicing`, `tec-acorde-quebrado-pedal`,
  `tec-passing-chord`, `teo-reconhecer-qualidades`, `teo-reconhecer-inversoes`,
  `teo-montar-progressao`, `teo-substituir-acordes`, `cri-tocar-por-ouvido`.
- **Dados:** `src/data/chords.js`, `src/data/chordSymbols.js`,
  `src/data/progressions.js`.
