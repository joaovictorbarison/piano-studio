# Motor de partitura tocável — design

**Data:** 10/11/2026
**Fase:** 3.5 (nova fase: conteúdo autoral + notação tocável)
**Status:** rev. 2 — após verificação independente (10/11/2026)

> **Rev. 2** corrige 9 afirmações erradas sobre o código existente que a rev. 1
> fez, e fecha as 10 perguntas que a revisão levantou. As decisões fechadas
> estão na **§12**, com o motivo de cada uma.

## 1. Intenção e porquê

O 12 Notas hoje planeja, cronometra, registra e testa. Ele **não tem conteúdo**.
Não há uma única partitura, levada tocável ou aula que o aluno possa abrir e
tocar dentro do app. O catálogo de levadas é texto; o catálogo de peças tem
notação em texto puro; a teoria é calculada, não ensinada.

O objetivo do projeto é maior: o 12 Notas passa a ser **o curso**. Aulas,
partituras, levadas e exercícios de acompanhamento são **autoral**, criados
dentro do app, revisados pelo dono. Nenhum material de terceiros é copiado,
embutido ou redistribuído.

O site `terradamusica.com.br/cursos/` foi usado **apenas como mapa de
assunto**: 42 cursos, 568 módulos, 2.507 aulas, 161 h de ementa. Serviu para
saber *o que* existe e em que ordem. Nada de conteúdo foi copiado. Onde o
site não dá substância (as apostilas são pagas), a teoria de piano solo entra.

O travamento é técnico, não de conteúdo. Para ter partitura tocável, levada
tocável e exercício tocável, é preciso **uma coisa só no dado** que vire
pentagrama, notas caindo, grade e som. Sem isso, cada tipo de conteúdo vira um
motor separado e o app incha.

## 2. Objetivos

- **G1** — Um modelo canônico, `Pattern`, descreve qualquer exercício de
  piano: levada, escala, arpejo, cadência, progressão, leitura rítmica.
- **G2** — O mesmo `Pattern` gera quatro vistas: **pentagrama**, **notas
  caindo**, **grade** e **áudio**. Nenhum conteúdo é escrito duas vezes.
- **G3** — O aluno **toca junto** num teclado virtual, com modo *espera* em que
  o bloco só avança quando a nota certa é tocada.
- **G4** — O conteúdo é **gerado**, não digitado: construtores paramétricos
  transformam "escala maior em Dó, 2 oitavas" em um `Pattern` pronto. Centenas
  de exercícios custam linhas, não blocos de dados.
- **G5** — Tudo original, offline, sem CDN em runtime e sem material de
  terceiros embutido.

## 3. Não-objetivos

- Editor ou reprodutor de arquivos MIDI (fica para a Fase 6).
- Transcrição de áudio para partitura.
- DAW, arranjo, ou gravação do que o aluno toca.
- Hospedar vídeo ou apostila em PDF.
- Compartilhamento de conteúdo entre alunos, comunidade, professor (Fase 7).
- **App instalável (PWA / service worker).** Hoje "offline" significa
  "nenhuma chamada de rede em runtime", e é isso que esta fase garante.
  PWA é item P2 no `PLANO-DESENVOLVIMENTO.md` e continua na Fase 8.

## 4. Anti-objetivos

- **Copiar ementa alheia.** O mapa vem do site; o texto é nosso.
- **Afogar o app em dados.** Conteúdo escrito à mão não escala para 1.200+
  aulas. Geradores são obrigatórios, não uma otimização.
- **Partitura que não se toca.** Uma vista bonita que não toca junto não
  serve ao propósito; o modo espera é o núcleo, não um extra.
- **Dependência de rede.** Nenhuma fonte, sample ou biblioteca buscada em
  runtime.
- **Tela de leitura morta.** Nenhuma nota do app existe só para ser lida:
  toda vista tem contrapartida sonora.
- **Preço em um `AudioContext` por tela.** Navegador móvel limita a
  quantidade de contextos e exige `resume()` por gesto do usuário.

## 5. Restrições

- React 19 + Vite 8 + Tailwind v4; mobile-first.
- Estado persistido em `localStorage` (chave `12notas:state`) + IndexedDB
  `12notas` (v2) para blobs.
- `APP_VERSION` hoje é **3**. Como o estado ganha campos novos, sobe para
  **4**, com migração e teste (o padrão já existe em `src/lib/storage.test.js`).
- Testes: `node --test`, hoje **175 testes**, todos em lógica pura (sem
  componentes React). O motor de pattern segue a mesma regra: as conversões
  são funções puras em `src/lib/`, testáveis sem DOM.
- Orçamento de áudio: o app hoje embarca 3,7 MB (só tambores). O banco de
  piano entra com orçamento próprio de **≤ 12 MB**, carregado sob demanda por
  nota. Se o processamento estourar o orçamento, o sintetizador segura o
  Lote 1 — o app **nunca** fica sem som.
- Dependências: esta fase **pode** adicionar uma — VexFlow 5 (MIT, sem
  dependências de runtime). A regra "sem dependência nova" valia para a
  Fase 3 e está encerrada.
- Licença: `docs/LICENCAS.md` é obrigatório, com **uma linha por fonte**
  (é a convenção do documento: duas linhas para os dois repositórios de
  bateria, não uma por arquivo).

## 6. O que existe hoje (e o que o modelo novo tem de respeitar)

| Já existe | Onde | Impacto no desenho |
|---|---|---|
| 30 levadas com `leftHand`/`rightHand`/`rhythmPattern` em texto | `src/data/levadaCatalog.js` | Ganha campo opcional `patternId`; a forma do registro **não muda** |
| 27 exercícios com `id`/`category`/`minutes`/`guidance` | `src/data/exerciseCatalog.js` | Ganha campo opcional `patternId` |
| 10 peças; **só 2 têm `notation` preenchida** (`ode-a-alegria`, `brilha-brilha`), as outras 8 têm string vazia | `src/data/pieceCatalog.js` | Ganha campo opcional `patternId`; `notation` continua existindo |
| `RoutineItem` com `exerciseId`, `pieceIds[]`, `levadaId` | `src/domain.js` | Ganha `patternId` opcional — o modelo já foi desenhado para ligar conteúdo |
| 6 grooves de bateria. `at` é **em tempos**, não em passos; grooves têm `swing` (0,5 / 0,66); eventos têm `accent` e `every` | `src/data/grooveCatalog.js`, `src/lib/groove.js` (`applySwing`) | O `Pattern` precisa de `swing`, `accent` e `every` para não perder o que já existe (ver §8.1) |
| `MetronomeEngine` com lookahead (25 ms / 0,1 s à frente). Só tem `start/stop/update/dispose` — **sem pausa** | `src/lib/metronome.js` | O relógio do modo espera **não** é o `MetronomeEngine` (ver §8.7) |
| `loadDrumKit` com cache de `AudioBuffer` em memória | `src/lib/drumKit.js` | O carregador de samples de piano é o mesmo padrão |
| Pipeline de samples: `INSTRUMENT_CONFIG` fixo por instrumento, `afconvert` (só macOS) para mono 44,1 kHz, `maxSeconds` por instrumento | `scripts/prepare-drum-samples.mjs` + `scripts/lib/wav.mjs` | **Não é genérico.** Um banco de piano é indexado por nota, não por instrumento: precisa de manifesto e config próprios |
| `CircleOfFifths` são **botões posicionados por trigonometria** — sem SVG. **Nenhum componente do app usa SVG hoje** | `src/components/CircleOfFifths.jsx` | O precedente do projeto é HTML + CSS + Tailwind, e é o que será usado nas vistas novas (§8.7) |
| `duplicateRoutine` **enumera campo por campo** ao copiar (`exerciseId`, `category`, `pieceIds`, `levadaId`…), sem *spread* | `src/domain.js` | Um `patternId` novo seria **descartado silenciosamente** ao duplicar. Precisa entrar na lista (§8.5) |
| Tela "Aulas" = placeholder "em breve" | `src/screens/soonData.js` | Sai do lugar quando houver conteúdo |
| `QuizProgress` implementado e **não conectado** | `src/lib/quizProgress.js` | Continua fora do escopo desta fase |
| Sem service worker, sem manifest | `index.html`, `vite.config.js` | "Offline" = sem chamada de rede em runtime (§3) |

## 7. Abordagens consideradas

### A — ABC como formato canônico
Texto padrão da indústria. `X:1 / T:Escala / M:4/4 / K:C / CDEF|GABc|`.
- ✅ VexFlow renderiza direto; partitura "de verdade" com clave, armadura e
  compassos; texto legível e diffável; ecossistema enorme.
- ❌ **Modela mal levada.** O padrão bossa (LH C no 1, LH G no 3, RH acorde no
  contratempo) exige voz, tie e `%voice%` brigando com a notação — dá para
  fazer, mas fica ilegível e frágil.
- ❌ Polifonia de piano solo é o pior caso do ABC.

### B — Grade rítmica (step-grid) como formato canônico ✅
Um `Pattern` = grade de passos + vozes (mão esquerda / direita) + acordes.
- ✅ Modela **exatamente** o que o app faz: levada, acompanhamento, dedilhado,
  leitura rítmica, cadência, progressão.
- ✅ Alimenta as quatro vistas sem perda nem tradução manual.
- ✅ **Geradores paramétricos** resolvem o volume de conteúdo.
- ✅ Funções puras → cabem no `node --test` que o projeto já usa.
- ⚠️ Perde semântica musical fina (tie, tupla, articulação, dinâmica) na v1.
  Aceito: a v1 tem campo `notation` opcional por nota para abrir essa porta
  sem refazer o modelo.

### C — Mini-DSL textual própria, compilada para a grade
Continua a linguagem do catálogo atual ("C G C G (semínimas)").
- ✅ Legível por humano e por máquina.
- ❌ Exige escrever e testar um parser — que já existiria dentro dos
  construtores, em JS, tipado e coberto por testes.

### Por que B
O app **é** sobre levada e acompanhamento. `levadaCatalog.js` já é, na
essência, uma grade ("baixo em 1-2-3-4; acordes nos contratempos"). ABC é
melhor para melodia, e melodia de repertório não é a prioridade agora. Com B, a
notação fina entra depois como enriquecimento de um campo opcional, sem refazer
o modelo. ABC continua aberta como segunda via de autoria para melodias, na
Fase 3.6.

## 8. Desenho

### 8.1 O modelo `Pattern`

```js
/**
 * Uma nota (ou acorde) dentro de um Pattern.
 * @typedef {Object} PatternNote
 * @property {number} step          índice do primeiro passo (0 = início do compasso 1)
 * @property {number} dur           duração em passos
 * @property {number|number[]} midi  altura; array = acorde
 * @property {number} [vel]         0..1, padrão 0.8
 * @property {boolean} [accent]     acento — como o `accent` dos eventos de groove
 * @property {number} [every]        toca só a cada N compassos
 * @property {string} [tie]         "start" | "stop" — ligadura que atravessa compasso
 * @property {string} [notation]    reenquadramento opcional ("staccato", "accent", ...)
 */

/**
 * @typedef {Object} PatternVoice
 * @property {"left"|"right"|"extra"} hand
 * @property {PatternNote[]} notes
 */

/**
 * Símbolo de acorde exibido acima do pentagrama e âncora semântica.
 * @typedef {Object} PatternChord
 * @property {number} step
 * @property {number} dur
 * @property {string} symbol
 */

/**
 * @typedef {Object} Pattern
 * @property {string} id
 * @property {string} title
 * @property {"iniciante"|"basico"|"intermediario"|"avancado"} level
 * @property {string} [tonic]        tônica em ASCII: "C", "F#", "Bb"
 * @property {string} [mode]         "major" | "minor" | nome modal
 * @property {"2/4"|"3/4"|"4/4"} timeSignature
 * @property {number} bpm
 * @property {number} stepsPerBeat   subdivisão (4 = semicolcheias; 3 = terças)
 * @property {number} bars
 * @property {number} [swing]        0 = reto; 0,5/0,66 = swing (mesma semântica de `applySwing`)
 * @property {string} [grooveId]      groove de bateria que acompanha (do `grooveCatalog`)
 * @property {PatternVoice[]} voices
 * @property {PatternChord[]} [chords]
 * @property {string[]} [tags]
 * @property {string} [description]
 */
```

Decisões que fecham o modelo:

- **`step` é global e absoluto**, não por voz. Mão esquerda e direita
  alinham pelo mesmo relógio — é isso que faz uma levada funcionar.
- **`midi` é a única fonte de verdade da altura.** O pentagrama deduz
  clave, linha de ledger e posição; não existe campo separado de "notação" para
  altura. Só sobram *overrides* opcionais por nota (articulação, tie).
- **`dur` em passos**, então grade e ritmo notado saem do mesmo número.
- **`chords[]` é camada de exibição e âncora semântica.** Não gera notas: os
  acordes são escritos à mão no `voices`, o símbolo é o rótulo.
- **`swing` é feeling, não grafia.** Como na notação real, o pentagrama
  mostra a semicolcheia reta com a marcação "Swing" acima; o deslocamento
  acontece só na execução (áudio e notas caindo). Semântica idêntica à de
  `src/lib/groove.js:applySwing`, aplicada no nível do passo.
- **`accent` e `every` por nota** mantêm o vocabulário dos eventos de groove,
  para que um padrão de piano e um groove possam descrever a mesma frase.
- **Um `Pattern` não sabe o que é.** "Escala maior", "Bossa", "Cadência" são
  `tags`/`category`. Isso mantém o motor genérico e deixa a taxonomia para a
  camada de conteúdo.
- **A grade tem `bars × beatsPerBar × stepsPerBeat` passos** (em 4/4 com
  `stepsPerBeat = 4`, são **16 passos por compasso**). `beatsPerBar` vem do
  `timeSignature`; o total de passos é derivado, nunca escrito à mão.

### 8.2 As quatro vistas: uma só fonte

Quatro funções puras em `src/lib/pattern*.js`, todas derivando do `Pattern`:

| Função | Saída | Serve para |
|---|---|---|
| `patternToEvents(pattern, bpm)` | `[{ timeSec, midi[], vel, hand, step }]` | agendamento de áudio |
| `patternToStaff(pattern)` | `{ staves: [{hand, notes: [{step, dur, midi[], tie}]}], chords }` | VexFlow |
| `patternToFalling(pattern)` | `[{ midi, startMs, durMs, hand }]` | notas caindo |
| `patternToGrid(pattern)` | `Map<step, Map<hand, midi[]>>` | grade da levada |

Como as quatro são puras e o modelo é único, uma correção no dado arruma as
quatro de uma vez. É o teste que garante: *gerar um Pattern e conferir as
quatro vistas*.

### 8.3 A fábrica de conteúdo

`src/data/patternBuilders.js` — construtores puros, sem estado:

| Construtor | Produz |
|---|---|
| `scalePattern({tonic, mode, octaves, hands, startOctave, shape})` | escala maior/menor/modal, "asc", "asc-desc", "asc-desc-3", mão separada ou juntas |
| `arpeggioPattern({tonic, type, octaves, hands, inversion})` | arpejo de tríade/tétrade, com inversões |
| `fiveFingerPattern({tonic})` | exercício de 5 dedos (Czerny/Hanon) |
| `levadaPattern({style, bars, key, voicing})` | padrão rítmico por estilo: bossa, samba, chorinho, blues, stride, walking, baião, marcha, pop, funk |
| `progressionPattern({chords, style})` | progressão harmônica + levada combinada |
| `cadencePattern({type})` | I-IV-V-I, ii-V-I, V-I, plagal, deceptiva |
| `intervalPattern({root, intervals})` | estudo de intervalos |
| `rhythmPattern({figures, bars, hand})` | leitura rítmica, sem altura |

Cada construtor devolve um `Pattern` com `id` estável. Um catálogo de 1.200
exercícios cabe em algumas centenas de linhas.

**As escalas reaproveitam o sistema que já existe.** `src/data/theory.js` já
tem `NOTE_TO_PC`, `MAJOR_SCALES`, `MINOR_SCALES` e `getScale(tonic, mode)` em
ASCII. `scalePattern` consome `getScale`; não há segunda tabela de escalas.

**A ponte de português para ASCII é explícita.** `levadaCatalog.key` e
`pieceCatalog.key` estão em português ("Dó maior", "Si bemol maior", "Fá
sustenido menor"). Um novo `src/lib/keys.js` traz:

```js
parsePortugueseKey("Dó maior")  // -> { tonic: "C",  mode: "major" }
parsePortugueseKey("F# menor")   // -> { tonic: "F#", mode: "minor" }
formatKey({ tonic: "Bb", mode: "major" }) // -> "Si bemol maior"
```

com testes de tabela. É o que permite chamar `levadaPattern({ key })`
diretamente a partir do catálogo de levadas.

### 8.4 Os catálogos de conteúdo

`src/data/patterns/` com um arquivo por família:

```
src/data/patterns/
  scales.js       arpeggios.js      levadas.js
  progressoes.js  cadencias.js      leitura.js
  teoria.js       index.js
```

`index.js` reexporta e valida (ids únicos, campos obrigatórios, `patternId`
referenciado existe) — o mesmo padrão de `exerciseCatalog.test.js` e
`levadaCatalog.test.js`.

### 8.5 Ligação com os catálogos existentes (adição, não breaking)

- `levadaCatalog.js`: cada uma das 30 ganha `patternId`.
- `exerciseCatalog.js`: os exercícios com padrão ganham `patternId`.
- `pieceCatalog.js`: as peças com partitura nossa ganham `patternId`.
- `RoutineItem`: ganha `patternId` opcional (além de `exerciseId`,
  `pieceIds[]`, `levadaId` que já existem).

Todos **opcionais**. Nenhum registro existente quebra, nenhum snapshot antigo
deixa de fazer sentido.

**Pegadinha a não esquecer:** `duplicateRoutine` em `src/domain.js` copia os
itens **campo por campo**, sem *spread*. `patternId` precisa entrar
**explicitamente** nessa lista e em `createRoutineItem` — senão o campo é
descartado silenciosamente ao duplicar uma rotina, sem erro nenhum. Teste
obrigatório em `src/domain.test.js`.

### 8.6 Áudio

**Fonte escolhida: Meta Piano** (`facebookincubator/Meta-open-sound`), **CC0 1.0** —
verificado na fonte, com `LICENSE`, `manifest.json`, `SHA256SUMS` e mapa SFZ
no próprio repositório.

| Propriedade | Valor verificado |
|---|---|
| Cobertura | **88 teclas, A0–C8, todas amostradas** — sem buraco, sem *pitch-shift* |
| Camadas | **4 camadas de velocity** por tecla (352 arquivos) |
| Formato no repositório | OGG Vorbis (352 arquivos) |
| Formato de origem | WAV 24 bit / 48 kHz, `meta-open-sound-meta-piano-wav.zip` (717 MB) |
| Licença | CC0 1.0 — domínio público, sem atribuição obrigatória |

Por que Meta Piano e não as outras duas candidatas verificadas:

- **`freepats/upright-piano-KW`** (CC0): o repositório publica **só FLAC**
  (66 arquivos, 31,3 MiB) e amostra **uma nota a cada ~3 semitons**
  (A0, B0, A1, B1, C1, D#1, F#1, …). As notas no meio exigiriam
  reamostragem por `playbackRate` em runtime, e as graves (A0–A2) são
  *loops* (`loop_mode=loop_continuous`) que o `wav.mjs` não expressa. A
  página do FreePats lista o banco "small size" como 4,3 MiB **comprimido**
  (~10 MiB descompactado) — o número não é o que entraria no app.
- **`sgossner/VCSL` "Grand Piano, Kawai"** (CC0, WAV): 19 notas amostradas em
  terças de tons, 4 velocities, 202 MB. Mesmo problema de lacunas.

Cobertura completa vale mais que "só 38 notas". O `Pattern` toca notas de A0
a C8 com o sample exato, e **nunca** fica sem amostra: não existe caso de
nota fora da faixa.

**Pipeline próprio** (o dos tambores **não** serve: ele é indexado por
instrumento, com `INSTRUMENT_CONFIG` fixo e `maxSeconds` por instrumento; o
piano é indexado por nota). Arquivos novos:

```
scripts/piano-samples.manifest.json     # 88 teclas × camadas, com metadados
scripts/prepare-piano-samples.mjs        # download → unzip → afconvert → wav.mjs
```

`scripts/lib/wav.mjs` é reaproveitado (trim de silêncio, limite de duração,
fade, clamp de ganho). A conversão para mono 44,1 kHz usa `afconvert`, como o
pipeline de tambores já faz — **é macOS-only**, e isso é aceitável porque o
artefato final é commitado no repositório, igual aos 66 WAVs de bateria.

**Política do banco (decidida):**

| Parâmetro | Valor |
|---|---|
| Teclas | 88 (A0–C8), todas |
| Camadas de velocity | 2 por tecla (forte e suave) |
| Formato | mono, 44,1 kHz, 16 bit |
| Duração por sample | 2,0 s (o suficiente para o ataque e o decaimento) |
| Alvo de tamanho | **≤ 12 MB** |
| Regra de escape | se estourar, cai para 1 camada nas extremidades (A0–C2 e C6–C8) |

**Fallback.** `src/lib/pianoSynth.js`: síntese aditiva (3 parciais +
decaimento + inarmonicidade) em Web Audio, usada quando o sample não carrega
(primeira abertura offline, ou arquivo ausente). Nunca deixa o aluno sem som
— e permite entregar o Lote 1 antes do banco de samples ficar pronto.

**Motor.** `src/lib/pianoPlayer.js`:
- carrega `AudioBuffer` por nota sob demanda, cache em memória (mesmo padrão
  de `drumKit.js`);
- `playNote(midi, velocity, when)` agenda um `AudioBufferSourceNode`;
- escolha da camada de velocity por `vel` do `PatternNote` (ou pelo `vel` da
  nota que o aluno tocou, no modo espera).

**Um único `AudioContext` para o app.** Hoje o `MetronomeEngine.ensureContext()`
cria e é dono do contexto, e `dispose()` o fecha. Se a tela de partitura
criasse o seu, haveria dois contextos — e o navegador móvel limita a
quantidade. Entra `src/lib/audioContext.js`:

```js
getAudioContext()   // singleton, criado sob demanda, resumed() no 1º gesto
closeAudioContext() // usado pelo dispose do MetronomeEngine
```

`MetronomeEngine`, `pianoPlayer` e `pianoSynth` passam a usar esse singleton.
É uma refatoração pequena e contida no `MetronomeEngine`.

**Agendador.** `src/lib/patternPlayer.js`:
- converte `Pattern` → eventos e agenda com o mesmo *lookahead* do
  `MetronomeEngine` (intervalo de 25 ms, 0,1 s à frente) — sem *drift*;
- modos: `play` (só ouvir), `wait` (só avança com a nota certa), `count-in`
  (contagem antes de começar);
- devolve à UI o passo atual e as notas pendentes.

### 8.7 Telas

**Nova tela `partitura`**, no mesmo padrão de `App.jsx` (`case "partitura":`).

```
┌──────────────────────────────────────────────┐
│ ← Escala maior em Dó · 2 oitavas   [♩ 80]    │
├──────────────────────────────────────────────┤
│   PENTAGRAMA   │  NOTAS CAIENDO  │   GRADE    │
├──────────────────────────────────────────────┤
│                                               │
│              (a vista ativa)                  │
│                                               │
├──────────────────────────────────────────────┤
│  ✓ Dó  ✓ Ré  ✓ Mi  …   6/15   [Repetir]      │
└──────────────────────────────────────────────┘
```

Componentes novos:

| Componente | Papel | Tecnologia |
|---|---|---|
| `src/components/ScoreView.jsx` | pentagrama (2 pentagramas: LH baixo + RH treble) | VexFlow 5 (SVG) |
| `src/components/FallingNotes.jsx` | notas caindo até a linha de ataque | HTML + CSS + Tailwind |
| `src/components/PatternGrid.jsx` | grade: linhas = altura, colunas = passo | HTML + CSS + Tailwind |
| `src/components/PianoKeyboard.jsx` | teclado virtual interativo | HTML + CSS + Tailwind |

O projeto **não usa SVG em nenhum componente hoje** (o `CircleOfFifths` são
botões posicionados por trigonometria). As três vistas novas seguem esse
precedente: HTML + CSS + Tailwind, que é mais acessível, mais testável e
encaixa no estilo do resto do app. Só o pentagrama usa SVG, porque vem do
VexFlow.

**O relógio da tela é próprio.** O `MetronomeEngine` não tem pausa — `stop()`
zera `beat` e `barIndex` — e o modo espera exige que o tempo **pare** até a
nota certa. Então:

- a tela de partitura tem o **seu próprio transporte** (`patternPlayer`),
  com o mesmo *lookahead* do metrônomo e o **próprio clique** derivado do
  compasso do padrão;
- o `MetronomeEngine` **não é instanciado** nessa tela e **não é modificado**;
- no modo `play`, o relógio corre livre e o padrão toca;
- no modo `wait`, o relógio **para** no checkpoint pendente e o clique cala;
  quando o checkpoint completa, o relógio retoma.

**Modo espera — semântica.** Um **checkpoint** é o grupo de notas que precisa
ser tocado para o padrão avançar. Por padrão, é o conjunto de notas que
começam no mesmo passo (um acorde é um checkpoint com N alturas).

- O aluno precisa **tocar todas as alturas** do checkpoint, **em qualquer
  ordem**, antes da janela fechar. Não precisa simultaneidade.
- **Notas extras são aceitas** e não penalizam: contam só as pedidas.
- **Nota errada não pune** — apenas soa, e o aluno ouve o engano.
- Se a janela fechar sem completar, o checkpoint **repete**. Não existe
  estado de falha.
- O contador do rodapé conta **checkpoints**, não notas.
- No teclado, cada altura pendente acende **separadamente**, para o aluno
  ver o que falta.

### 8.8 Onde a tela aparece

- Biblioteca → item novo **"Partituras"** (lista por família: escalas,
  arpejos, levadas, progressões, leitura).
- Detalhe de levada → botão "Ver partitura tocável".
- Detalhe de peça → botão "Ver partitura" quando há `patternId`.
- Item de rotina → botão "Abrir partitura" quando há `patternId`.
- Editor de rotina → permitir adicionar um padrão como item.

### 8.9 Estado e persistência

Estado novo em `AppState`:

```js
patternProgress: {
  [patternId]: { lastStep, timesPlayed, completedAt }
}
```

E `PracticeSession.items` ganha `patternId` **opcional**, para que a sessão
registre qual padrão foi praticado (o `seconds` do item já existe e guarda o
tempo). Isso toca `domain.js` (`createPracticeSession`, `normalizeSessionItem`,
`getSessionItems`), `backup.js` e as telas de sessão.

- `APP_VERSION` 3 → **4**.
- `normalizeState` preenche `patternProgress: {}` quando falta.
- `isValidState` tolera a ausência (estado v3 continua carregando).
- `migrateState` converte v3 → v4.
- Teste de migração em `src/lib/storage.test.js`, no padrão do existente.
- `src/lib/backup.js` inclui `patternProgress` no export — o backup JSON já
  carrega `pieces` e `audioTracks`, segue o mesmo caminho.

### 8.10 Progresso do conteúdo

`Pattern` é conteúdo **somente leitura**, como `pieceCatalog`. O que o aluno
faz é Practice: tocar, repetir, marcar como concluído. O progresso mora em
`patternProgress`, não no catálogo.

## 9. Casos de borda

- **Pattern sem LH** (exercício só de mão direita): a grade e o pentagrama
  mostram só a pauta superior; o teclado destaca só a mão direita.
- **Pattern sem altura** (leitura rítmica): a altura é `null` e a vista de
  pentagrama usa apenas a linha rítmica; a grade mostra traços sem altura.
- **Passo além do fim do compasso**: o total de passos é
  `bars × beatsPerBar × stepsPerBeat` (4/4 com `stepsPerBeat = 4` → **16
  passos por compasso**). `step` pode passar do fim; o cálculo de compasso usa
  divisão inteira.
- **Acorde com sustain longo**: `dur` maior que o compasso; a notação usa
  ligadura (o `tie` do `PatternNote` cobre).
- **Swing**: o pentagrama mostra a semicolcheia **reta** com a marcação
  "Swing" acima — como na notação real. O deslocamento vale para o áudio e
  para as notas caindo.
- **Sample de piano ausente**: cai no sintetizador; a UI avisa uma vez.
- **Toque errado no modo espera**: toca o áudio do erro, o bloco repete, sem
  penalidade.
- **Teclado do celular**: a tecla precisa de área de toque confortável —
  o teclado virtual ocupa a largura toda e rola em octavas.
- **Padrão sem `chords`**: nenhuma linha de cifres é desenhada; a grade e as
  notas caindo seguem normais.

## 10. Testes

Todos em lógica pura, no padrão `node --test` (sem componente React).

| Arquivo | Cobre |
|---|---|
| `src/lib/pattern.test.js` | normalização, validação, `isValidPattern` |
| `src/lib/patternViews.test.js` | as 4 vistas devolvem o mesmo conteúdo a partir do mesmo `Pattern` |
| `src/lib/patternPlayer.test.js` | agendamento, ordem dos eventos, offsets de tempo, pausa do modo espera, casamento de acorde |
| `src/lib/keys.test.js` | ponte português ↔ ASCII, tabela completa |
| `src/data/patternBuilders.test.js` | cada construtor: escala tem 7/8 notas, dedilhado bate, levada tem a grade esperada, ids únicos |
| `src/data/patterns.test.js` | ids únicos, campos obrigatórios, `patternId` referenciado existe nos catálogos |
| `src/domain.test.js` (ampliado) | `patternId` sobrevive a `duplicateRoutine` e a `createRoutineItem` |
| `src/lib/storage.test.js` (ampliado) | migração v3 → v4, `patternProgress` sobrevive ao backup |

## 11. Critérios de aceite

- Um `Pattern` de levada bossa renderiza **as quatro vistas** sem código
  extra, e as quatro tocam a mesma coisa.
- Tocar o padrão no modo espera **trava o avanço** até a nota certa; acorde
  exige todas as alturas, em qualquer ordem; nota errada não pune.
- **As 30 levadas existentes abrem na tela de partitura** sem perder nenhum
  campo atual — cada uma com o seu `patternId`.
- Um item de rotina pode apontar para um `Pattern`, a sessão registra o tempo
  praticado nele, e **duplicar a rotina preserva o vínculo**.
- O app **não faz nenhuma chamada de rede em runtime** com o piano instalado.
- `npm test` passa com o total de testes maior que 175.
- `npm run lint` e `npm run build` passam.
- Nenhuma fonte de terceiros entra no repositório sem linha no
  `docs/LICENCAS.md` (uma linha por fonte).

## 12. Decisões fechadas na verificação (10/11/2026)

Todas respondidas aqui. As marcadas como **[minha]** são decisões de
construção, dentro do que o projeto já faz; o dono pode rever na leitura do
documento.

| # | Questão | Decisão |
|---|---|---|
| 1 | Conjunto final de notas, tamanho e o que ocorre fora da faixa | **88 teclas × 2 camadas, mono 44,1 kHz, 16 bit, 2,0 s, ≤ 12 MB**, com escape automático para 1 camada nas extremidades. Como as 88 teclas estão amostradas, **não existe nota fora da faixa** e não há *pitch-shift*. **[minha]** |
| 2 | No modo espera, o relógio é do `MetronomeEngine`? | **Não.** A tela tem transporte próprio (`patternPlayer`) com o próprio clique; o `MetronomeEngine` não é instanciado nem modificado. No modo espera o relógio **para** no checkpoint. **[minha]** |
| 3 | O que conta como "a nota certa" quando é acorde | Todas as alturas do checkpoint, em qualquer ordem, dentro da janela; extras aceitas; errada não pune; o contador conta checkpoints. **[minha]** |
| 4 | Onde o tempo praticado num `Pattern` é gravado | `PracticeSession.items` ganha `patternId` opcional (o `seconds` já existe); `patternProgress` guarda só estado do padrão (último passo, vezes tocado, concluído). **[minha]** |
| 5 | Vocabulário de tonalidade e a ponte português ↔ ASCII | `Pattern` usa `tonic` + `mode` em ASCII, reusando `theory.js` (`NOTE_TO_PC`, `getScale`). A ponte é um `src/lib/keys.js` novo com tabela de testes. **[minha]** |
| 6 | As 30 levadas precisam de `Pattern` tocável nesta fase | **Sim, todas as 30.** O modelo aceita N vozes (`left`/`right`/`extra`), então a levada de piano solo com contraponto cabe. O Lote 2 cresce de ~50 para ~70 padrões. **[minha]** |
| 7 | Estrutura das 12 trilhas | Definida na §14 e em `docs/referencia/terra-da-musica/`. **[minha, com revisão do dono]** |
| 8 | O `Pattern` precisa de swing | **Sim.** `Pattern.swing` com a mesma semântica de `applySwing`. No pentagrama o swing é marcação, não grafia. **[minha]** |
| 9 | De quem é o `AudioContext` | **Um único, compartilhado**, em `src/lib/audioContext.js`. `MetronomeEngine`, `pianoPlayer` e `pianoSynth` usam o singleton. **[minha]** |
| 10 | Critério de aprovação do spike do VexFlow e o que fazer se falhar | O spike tem de renderizar (a) grand staff de 2 pentagramas com LH/RH, (b) armadura, (c) cifres, (d) 3/4 e 4/4, e (e) expor a caixa de cada nota para alinhar as notas caindo. Falhando, o plano aciona o **caminho B**: pentagrama em HTML/CSS (linhas com CSS, cabeças de nota como divs rotacionadas) — suficiente para escalas, arpejos e levadas. O spike é descartável e **não** deixa a dependência no `package.json`. **[minha]** |

## 13. O que fica com quem constrói

- **Nomes e ordem dos arquivos** em `src/data/patterns/`.
- **Estilo visual** das três vistas (cores das mãos, densidade da grade,
  altura da linha de ataque) — encaixando no Tailwind v4 já usado.
- **Ordem interna dos passos** e se `stepsPerBeat` vira parâmetro visível ao
  aluno.
- **Nível atribuído a cada padrão** — o modelo já tem os 4 níveis que o app
  usa.
- **Ajustes finos do VexFlow** (tamanho, espaçamento, quebra de linha) se o
  spike mostrar que é preciso.
- **Ajustes finos do banco de piano** (camadas, duração, taxa) dentro da
  política da §8.6.

## 14. Riscos e mitigação

| Risco | Mitigação |
|---|---|
| API do VexFlow 5 mudou muito | Spike descartável primeiro, versão fixada; caminho B (HTML/CSS) previsto com critério (§12, #10) |
| Grade → ritmo notado perde intenção musical | Aceito na v1; campo `notation` por nota abre a porta sem refazer o modelo |
| Volume de samples | Política de ≤ 12 MB, com escape automático; carregamento sob demanda por nota |
| Volume de conteúdo | Construtores paramétricos; um catálogo de 1.200 padrões cabe em ~300 linhas |
| Grade não representa terça | `stepsPerBeat` parametrizável (3 = terças); swing é campo próprio, com semântica de `applySwing` |
| Duas fontes de verdade para a levada | `levadaCatalog` **passa a ter** `patternId`; o texto continua, mas o tocável é o `Pattern` |
| `patternId` descartado ao duplicar rotina | `duplicateRoutine` e `createRoutineItem` listados explicitamente, com teste |
| Dois `AudioContext` no celular | Singleton em `src/lib/audioContext.js` |
| Ciclo de feedback longo no conteúdo | Cada lote é revisado pelo dono antes de virar catálogo |

## 15. As 12 trilhas (conteúdo do Lote 3)

Derivadas do mapa em `docs/referencia/terra-da-musica/`. Cada trilha vira uma
**trilha nossa**, com texto escrito do zero.

| # | Trilha | Origem no mapa | Padrões no Lote 2 |
|---|---|---|---|
| 1 | Fundamentos do Teclado | Técnica Iniciante e Postura; Piano e Teclado Iniciante (mód. 1–2) | 6 |
| 2 | Ritmo e Leitura | Piano e Teclado Iniciante (mód. 4, 9, 11, 17, 22); Leitura e Escrita Musical | 8 |
| 3 | Acordes e Cifras | Piano e Teclado Iniciante (mód. 14, 15, 25); Tríades; Tétrades | 8 |
| 4 | Escalas e Dedilhado | Escalas Maiores na Prática; Escalas Modais; O Hanon do Piano Popular | 12 |
| 5 | Campo Harmônico e Funções | Harmonia Funcional 1 (mód. 3–4) | 4 |
| 6 | Progressões e Clichês | Harmonia Funcional 1 (mód. 5–8, 13) | 4 |
| 7 | Rearmonização e Análise | Harmonia Funcional 1 (mód. 9, 11); Harmonização e Rearmonização | — |
| 8 | Acorde-Escala e Tensão | Harmonia Funcional 1 (mód. 10, 12); Harmonia Funcional 2–4 | — |
| 9 | Acordes Coloridos e Voicings | Harmonia Quartal; Voicings One Hand; A harmonia de Barry Harris | — |
| 10 | Levada por Estilo | Bossa, Samba, Chorinho, Baião/Frevo, Blues/Boogie, Jazz/Walking | 30 (as 30 levadas) |
| 11 | Improvisação e Composição | Improvisação e Composição Melódica 1–2 | — |
| 12 | Repertório | Repertório para Piano e Teclado; Piano Bossa Nova; Piano Jazz | — |

## 16. Tamanho do trabalho (proposta, ajustável)

Não é um lote só. A ordem:

**Lote 1 — o motor** (sem conteúdo novo)
Modelo `Pattern`, as 4 vistas, o `AudioContext` compartilhado, o player de
piano, o sintetizador de fallback, o teclado virtual, a tela `partitura`, a
migração v4, o `src/lib/keys.js`. Termina com **1 levada e 1 escala**
funcionando de ponta a ponta, para validar o motor antes de produzir em volume.

**Lote 2 — o primeiro conteúdo** (≈ 70 padrões)
As 30 levadas (Trilha 10) + 40 padrões das Trilhas 1–6, conforme a §15.

**Lote 3 — as aulas**
Com o motor estável, a **tela de Aulas** (hoje "em breve") nasce em 12 trilhas
com o conteúdo escrito. É o lote maior, e é o que transforma o app em curso.

**Lote 4 — a amarração**
Rotinas inteligentes: o gerador por tempo/nível (F4-03) passa a usar as
trilhas; cada item de rotina pode apontar para um `Pattern`; a ligação
erro → exercício sugerido (F3-10) passa a sugerir `Pattern`.

**Lote 5 — partituras de repertório**
Nossas próprias versões de peças do domínio público, escritas como `Pattern`.

**Lote 6 — notação fina**
`notation` por nota: ligadura, tupla, articulação, dinâmica. E, se fizer
sentido, ABC como segunda via de autoria para melodias.
