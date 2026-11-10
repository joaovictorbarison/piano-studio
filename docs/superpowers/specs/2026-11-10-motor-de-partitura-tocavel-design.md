# Motor de partitura tocável — design

**Data:** 10/11/2026
**Fase:** 3.5 (nova fase: conteúdo autoral + notação tocável)
**Status:** design para aprovação

## 1. Intenção e por quê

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
site não dá substance (as apostilas são pagas), a teoria de piano solo entra.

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

## 4. Anti-objetivos

- **Copiar ementa alheia.** O mapa vem do site; o texto é nosso.
- **Afogar o app em dados.** Conteúdo escrito à mão não escala para 1.200+
  aulas. Geradores são obrigatórios, não uma otimização.
- **Partitura que não se toca.** Uma vista bonita que não toca junto não
  serve ao propósito; o modo espera é o núcleo, não um extra.
- **Dependência de rede.** Nenhuma fonte, sample ou biblioteca buscada em
  runtime. Offline-first é requisito do produto (PLANEJAMENTO.md).
- **Tela de leitura morta.** Nenhuma nota do app existe só para ser lida:
  toda vista tem contrapartida sonora.

## 5. Restrições

- React 19 + Vite 8 + Tailwind v4; mobile-first; offline-first.
- Estado persistido em `localStorage` (chave `12notas:state`) + IndexedDB
  `12notas` (v2) para blobs.
- `APP_VERSION` hoje é **3**. Como o estado ganha campos novos, sobe para
  **4**, com migração e teste (o padrão já existe em `src/lib/storage.test.js`).
- Testes: `node --test`, hoje **175 testes**, todos em lógica pura (sem
  componentes React). O motor de pattern segue a mesma regra: as conversões
  são funções puras em `src/lib/`, testáveis sem DOM.
- Orçamento de áudio: o app hoje embarca 3,7 MB (só tambores). O banco de
  piano entra com orçamento próprio de **≤ 12 MB**, carregado sob demanda por
  nota. Se o processamento do banco estourar o orçamento, o sintetizador
  segura o Lote 1 — o app **nunca** fica sem som.
- Dependências: esta fase **pode** adicionar uma — VexFlow 5 (MIT). A regra
  "sem dependência nova" valia para a Fase 3 e está encerrada.
- Licença: `docs/LICENCAS.md` é obrigatório. Qualquer sample novo entra na
  tabela antes do commit.

## 6. O que existe hoje (e o que o modelo novo tem de respeitar)

| Já existe | Onde | Impacto no desenho |
|---|---|---|
| 30 levadas com `leftHand`/`rightHand`/`rhythmPattern` em texto | `src/data/levadaCatalog.js` | Ganha campo opcional `patternId`; a forma do registro **não muda** |
| 27 exercícios com `id`/`category`/`minutes`/`guidance` | `src/data/exerciseCatalog.js` | Ganha campo opcional `patternId` |
| 10 peças com `notation` em texto puro | `src/data/pieceCatalog.js` | Ganha campo opcional `patternId`; `notation` continua existindo |
| `RoutineItem` com `exerciseId`, `pieceIds[]`, `levadaId` | `src/domain.js` | Ganha `patternId` opcional — o modelo já foi desenhado para ligar conteúdo |
| 6 grooves de bateria com `pattern[]` de passos e velocidade | `src/data/grooveCatalog.js` | **É o precedente mais próximo**: já é uma grade rítmica com `at`/`inst`/`vel`. O `Pattern` generaliza essa ideia |
| `MetronomeEngine` com lookahead (25 ms / 0,1 s à frente) | `src/lib/metronome.js` | O agendador de áudio do pattern reaproveita o mesmo padrão |
| `loadDrumKit` com cache de `AudioBuffer` em memória | `src/lib/drumKit.js` | O carregador de samples de piano é o mesmo padrão |
| Pipeline de download/trim/fade de samples CC0 | `scripts/prepare-drum-samples.mjs` + `scripts/lib/wav.mjs` | O piano **reusa esse pipeline**, com manifesto próprio |
| `CircleOfFifths` em SVG puro | `src/components/CircleOfFifths.jsx` | Prova que SVG próprio é o estilo do projeto para gráficos |
| Tela "Aulas" = placeholder "em breve" | `src/screens/soonData.js` | Sai do lugar quando houver conteúdo |
| `QuizProgress` implementado e **não conectado** | `src/lib/quizProgress.js` | Continua fora do escopo desta fase |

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
notação fina entra depois como enrichments de um campo opcional, sem refazer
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
 * @property {string} [tie]         "start" | "stop" — ligadura que atravessa compasso
 * @property {string} [notation]    reenquadramento opcional ("staccato", "accent", ...)
 */

/**
 * @typedef {Object} PatternVoice
 * @property {"left"|"right"} hand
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
 * @property {string} [key]              "C", "Am", "F#m"
 * @property {"2/4"|"3/4"|"4/4"} timeSignature
 * @property {number} bpm
 * @property {number} stepsPerBeat       subdivisão (4 = semicolcheias; 3 = terças)
 * @property {number} bars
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
  clave, linha deLedger e posição; não existe campo separado de "notação" para
  altura. Só sobram *overrides* opcionais por nota (articulação, tie).
- **`dur` em passos**, então grade e ritmo notado saem do mesmo número.
- **`chords[]` é camada de exibição e âncora semântica.** Não gera notas: os
  acordes são escritos à mão no `voices`, o símbolo é o rótulo.
- **Um `Pattern` não sabe o que é.** "Escala maior", "Bossa", "Cadência" são
  `tags`/`category`. Isso mantém o motor genérico e deixa a taxonomia para a
  camada de conteúdo.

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

### 8.4 Os catálogos de conteúdo

`src/data/patterns/` com um arquivo por família:

```
src/data/patterns/
  scales.js       arpeggios.js      levadas.js
  progressoes.js  cadencias.js      leitura.js
  teoria.js       index.js
```

`index.js` reexporta e valida (ids únicos, campos obrigatórios) — o mesmo
padrão de `exerciseCatalog.test.js` e `levadaCatalog.test.js`.

### 8.5 Ligação com os catálogos existentes (adição, não breaking)

- `levadaCatalog.js`: cada uma das 30 ganha `patternId`.
- `exerciseCatalog.js`: os exercícios com padrão ganham `patternId`.
- `pieceCatalog.js`: as peças com partitura nossa ganham `patternId`.
- `RoutineItem`: ganha `patternId` opcional (além de `exerciseId`,
  `pieceIds[]`, `levadaId` que já existem).

Todos **opcionais**. Nenhum registro existente quebra, nenhum snapshot antigo
deixa de fazer sentido.

### 8.6 Áudio

**Fonte escolhida: Meta Piano** (`facebookincubator/Meta-open-sound`), **CC0 1.0** —
verificado na fonte, com `LICENSE`, `manifest.json`, `SHA256SUMS` e mapa SFZ
no próprio repositório.

| Propriedade | Valor verificado |
|---|---|
| Cobertura | **88 teclas, A0–C8, todas amostradas** — sem buraco, sem *pitch-shift* |
| Camadas | **4 camadas de velocity** por tecla (352 arquivos) |
| Formato no repositório | OGG Vorbis (46 MB, 352 arquivos) |
| Formato de origem | WAV 24 bit / 48 kHz, `meta-open-sound-meta-piano-wav.zip` (717 MB) |
| Licença | CC0 1.0 — domínio público, sem atribuição obrigatória |

Por que Meta Piano e não as outras duas candidatas verificadas:

- **`freepats/upright-piano-KW`** (CC0, 38 notas, 2 velocities): amostrado em
  intervalos irregulares (A0, B0, A1, B1, C1, D#1, F#1…). As notas faltantes
  exigiriam *pitch-shift* em runtime — motor mais complexo e afinado pior.
- **`sgossner/VCSL` "Grand Piano, Kawai"** (CC0, WAV): 19 notas amostradas em
  terças de tons, 4 velocities, 202 MB. Mesmo problema de lacunas.

Cobertura completa vale mais que "só 38 notas". O `Pattern` toca
notas de A0 a C8 com o sample exato.

**Pipeline.** Estende o padrão que já existe para os tambores:
`scripts/piano-samples.manifest.json` + `scripts/prepare-piano-samples.mjs`,
reaproveitando `scripts/lib/wav.mjs` (trim de silêncio, limite de duração,
fade, clamp de ganho).

```
download (WAV do Release ZIP)
  → mono
  → 44,1 kHz / 16 bit
  → trim + limite de duração (via wav.mjs)
  → public/audio/piano/{nota}_v{1..4}.wav
```

O `.zip` é grande (717 MB) e a extração precisa de `unzip` (disponível no
macOS). O **artefato final** é o que entra no repositório — igual aos 66 WAVs
de bateria, que já são commitados. A preparação é uma tarefa única, não um
passo de build.

**Ajuste fino previsto no plano:** quantas das 4 camadas de velocity
realmente valem o custo em MB. Começar com 2 (forte e suave) e 3 no registro
central, se o orçamento apertar.

**Fallback.** `src/lib/pianoSynth.js`: síntese aditiva (3 parciais +
decaimento + inarmonicidade) em Web Audio, usada quando o sample não carrega
(primeira abertura offline, ou arquivo ausente). Nunca deixa o aluno sem som
— e permite entregar o Lote 1 antes do banco de samples ficar pronto.

**Motor.** `src/lib/pianoPlayer.js`:
- carrega `AudioBuffer` por nota sob demanda, cache em memória (mesmo padrão
  de `drumKit.js`);
- `playNote(midi, velocity, when)` agenda um `AudioBufferSourceNode`;
- escolha da camada de velocity por `vel` do `PatternNote` (ou pelo `vel` da
  nota que o aluno tocou, no modo espera);
- pedal opcional: as fontes ficam vivas até o release.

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
| `src/components/FallingNotes.jsx` | notas caindo até a linha de ataque | SVG/CSS próprio |
| `src/components/PatternGrid.jsx` | grade: linhas = altura, colunas = passo | SVG próprio |
| `src/components/PianoKeyboard.jsx` | teclado virtual interativo | SVG próprio |

A `ScoreView` é o único ponto que depende de biblioteca externa. Como a API do
VexFlow 5 mudou bastante na v5, o plano começa com um **spike descartável**
(mesmo espírito do F5-01 já previsto no `PLANO-DESENVOLVIMENTO.md`): renderizar
um grand staff com duas vozes e confirmar que dá para extrair as métricas do
SVG. Se o spike falhar, o plano tem um caminho B: desenhar as notas como SVG
próprio (mais trabalho, sem dependência).

**Modo espera.** As notas pendentes acendem no teclado; o bloco só é
considerado concluído quando o aluno toca a altura certa. O rodapé mostra o
progresso do padrão (`6/15`). Reprovar não pune: repete o bloco.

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
- **Passo além do fim do compasso**: `step` pode passar de `bars *
  stepsPerBeat` parabourles; o cálculo de compasso usa divisão inteira.
- **Acorde com sustain longo**: `dur` maior que o compasso; a notação usa
  ligadura (o `tie` do `PatternNote` cobre).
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
| `src/lib/patternPlayer.test.js` | agendamento, ordem dos eventos, offsets de tempo, modo espera |
| `src/data/patternBuilders.test.js` | cada construtor: escala tem 7/8 notas, dedilhado bate, levada tem a grade esperada, ids únicos |
| `src/data/patterns.test.js` | ids únicos, campos obrigatórios, `patternId` referenciado existe nos catálogos |
| `src/lib/storage.test.js` (ampliado) | migração v3 → v4, `patternProgress` sobrevive ao backup |

## 11. Critérios de aceite

- Um `Pattern` de levada bossa renderiza **as quatro vistas** sem código
  extra, e as quatro tocam a mesma coisa.
- Tocar o padrão no modo espera **trava o avanço** até a nota certa.
- As 30 levadas existentes abrem na tela de partitura sem perder nenhum
  campo atual.
- Um item de rotina pode apontar para um `Pattern` e a sessão registra o
  tempo praticado nele.
- O app **funciona offline** com o piano: sample e biblioteca inclusos.
- `npm test` passa com o total de testes maior que 175.
- `npm run lint` e `npm run build` passam.
- Nenhum arquivo de terceiros entra no repositório sem linha no
  `docs/LICENCAS.md`.

## 12. O que fica com quem constrói

- **Nomes e ordem dos arquivos** em `src/data/patterns/`.
- **Estilo visual** das três vistas (cores das mãos, densidade da grade,
  altura da linha de ataque) — encaixando no Tailwind v4 já usado.
- **Ordem interna dos passos** e se `stepsPerBeat` vira parâmetro visível ao
  aluno.
- **Nível atribuído a cada padrão** — o modelo já tem os 4 níveis que o app
  usa.
- **Ajustes finos do VexFlow** (tamanho, espaçamento, quebra de linha) se o
  spike mostrar que é preciso.

## 13. Riscos e mitigação

| Risco | Mitigação |
|---|---|
| API do VexFlow 5 mudou muito | Spike descartável primeiro, versão fixada; caminho B (SVG próprio) previsto |
| Grade → ritmo notado perde intenção musical | Aceito na v1; campo `notation` por nota abre a porta sem refazer o modelo |
| Volume de samples | 4,3 MB no total, carregamento sob demanda por nota |
| Volume de conteúdo | Construtores paramétricos; um catálogo de 1.200 padrões cabe em ~300 linhas |
| Grade não representa terça | `stepsPerBeat` parametrizável (3 = terças); tupla exige `notation`, fica para a 3.6 |
| Duas fontes de verdade para a levada | `levadaCatalog` **passa a ter** `patternId`; o texto continua, mas o playable é o `Pattern` |
| Ciclo de feedback longo no conteúdo | Cada lote é revisado pelo dono antes de virar catálogo |

## 14. Tamanho do trabalho (proposta, ajustável)

Não é um lote só. A ordem:

**Lote 1 — o motor** (sem conteúdo novo)
Modelo `Pattern`, as 4 vistas, o player de piano, o teclado virtual, a tela
`partitura`, a migração v4. Termina com **1 levada e 1 escala** funcionando
de ponta a ponta, para validar o motor antes de produzir em volume.

**Lote 2 — o primeiro conteúdo** (≈ 50 padrões)
- Trilha 1 (Fundamentos): 6
- Trilha 2 (Ritmo e Leitura): 8
- Trilha 4 (Escalas e Dedilhado): 12
- Trilha 3 (Acordes e Cifras): 8
- Trilha 10 (Levada por Estilo): 10
- Trilhas 5–6 (Campo Harmônico e Progressões): 6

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
