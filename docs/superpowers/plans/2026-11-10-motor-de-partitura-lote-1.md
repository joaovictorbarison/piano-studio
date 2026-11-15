# Motor de partitura tocável — Lote 1 (o motor) — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Entregar o motor que transforma um `Pattern` (grade rítmica + vozes + acordes) em quatro vistas tocáveis — pentagrama, notas caindo, grade e áudio — com teclado virtual e modo *espera*, mais a tela `partitura` do app. Fecha com 1 levada e 1 escala funcionando ponta a ponta.

**Architecture:** Um único modelo de dados (`Pattern`) em `src/lib/pattern.js` é a fonte da verdade. Quatro funções puras em `src/lib/patternViews.js` derivam as quatro vistas desse modelo. O conteúdo é gerado por construtores paramétricos em `src/data/patternBuilders.js` — nunca digitado à mão. O áudio usa um único `AudioContext` compartilhado (`src/lib/audioContext.js`), com samples de piano CC0 (`src/lib/pianoPlayer.js`) e um sintetizador de fallback (`src/lib/pianoSynth.js`). O transporte da tela é próprio (`src/lib/patternPlayer.js`), com lookahead de 25 ms e modos `play` / `wait`.

**Tech Stack:** React 19 + Vite 8 + Tailwind v4 (já instalados) · VexFlow 5.0.0 (MIT, **nova** dependência) · Web Audio API · `node:test` para os testes de lógica pura.

**Spec:** `docs/superpowers/specs/2026-11-10-motor-de-partitura-tocavel-design.md` (rev. 2). O plano implementa **apenas o Lote 1** (§16 do spec). Os Lotes 2–6 são planos separados, a partir daqui.

---

## Global Constraints

- **Runbook do ambiente:** o Node **não está no PATH padrão**. Toda vez que for rodar `npm test`, `npm run lint` ou `npm run build`, usar `export PATH="$HOME/.local/node/bin:$PATH"` antes. Node v26.13.0, npm 11.20.0.
- **Comandos de verificação:** `npm test` (roda `node --test`, sem argumentos — descobre `src/**/*.test.js`), `npm run lint` (oxlint), `npm run build` (vite build).
- **Estado do app:** `APP_VERSION` sobe de **3** para **4** nesta fase (Task 9). Toda mudança de estado novo precisa de `normalizeState` preenchendo o campo, `isValidState` tolerando a ausência, e um teste de migração em `src/lib/storage.test.js`.
- **Padrão de teste do projeto:** `node:test` + `node:assert/strict`, **só lógica pura** — não há teste de componente React no projeto e **não se cria um**. Componentes são verificados por `npm run lint` + `npm run build` + conferidos à mão na tela.
- **Padrão de código:** comentários e nomes **em português**; JSDoc em português; `classNames()` de `src/lib/classNames.js` para classes condicionais; componentes em `src/components/`, telas em `src/screens/`, lógica pura em `src/lib/`, dados em `src/data/`.
- **Sem dependência nova além do VexFlow.** Nada de biblioteca de estado, de UI, de áudio ou de notação. O piano usa a Web Audio API nativa.
- **Offline:** o app **não pode** fazer nenhuma chamada de rede em runtime. Nenhum sample, fonte ou CDN em produção.
- **Licença:** `docs/LICENCAS.md` recebe **uma linha por fonte** (a convenção atual do arquivo), antes do commit que traz a fonte.
- **Português do app:** toda string visível ao aluno em português.
- **Padrão de passos:** "Escreva o teste que falha" → "Rode e veja falhar" → "Implemente" → "Rode e veja passar" → "Commit".

---

## Review Focus

Cinco classes de entrada ou modo de falha que o spec implica e que quase nenhum teste de tela pega. Cada linha tem o teste correspondente dentro da task que possui o código.

1. **Nota fora da faixa do piano (A0–C8, midi 21–108).** Um `Pattern` pode pedir C8♯ ou A0♭. O `pianoPlayer` não tem sample: o som tem de cair no sintetizador **sem exceção e sem clique de erro**, e a nota ainda precisa ser desenhada na partitura. → teste em Task 7.
2. **Toque antecipado no modo espera, e acorde com a mesma altura repetida.** Tocar a nota *antes* do checkpoint não pode completar o checkpoint; e um acorde com `midi: [60, 60, 64]` tem de casar uma vez, não duas. → teste em Task 8.
3. **`swing` com `stepsPerBeat` ≠ 4.** O swing desloca a *colcheia*; em grade de semicolcheia (`stepsPerBeat = 4`) o deslocamento é de um passo; em grade de tercina (`stepsPerBeat = 3`) não há colcheia para deslocar. O deslocamento nunca pode "comer" o passo seguinte. → teste em Task 1.
4. **`dur` atravessando a barra.** Uma nota que começa no último passo do compasso e dura 3 passos atravessa a barra. O cálculo de compasso tem de ser por divisão inteira, e nenhum passo pode se perder na conversão para a grade e para o pentagrama. → teste em Task 3.
5. **Mudança de BPM no meio do padrão.** O aluno acelera no meio. O transporte tem de mudar a velocidade **sem drift** (não pode haver salto de tempo nem clique duplicado). → teste em Task 8.

> **Foco de revisão humano (o que os testes de tela não pegam):** em cada task de UI, o revisor abre a tela e confere com os olhos — o modo espera só avança com a nota certa, o teclado virtual tem área de toque confortável em 390 px, e trocar de vista (pentagrama / notas / grade) não reinicia o progresso nem o áudio.

---

## Mapa de arquivos

**Criados**

| Arquivo | Responsabilidade |
|---|---|
| `src/lib/pattern.js` | Modelo canônico: validação, normalização, geometria da grade (passos, compassos, swing) |
| `src/lib/keys.js` | Ponte de tonalidade português ↔ ASCII (`"Dó maior"` ↔ `{tonic:"C", mode:"major"}`) |
| `src/lib/patternViews.js` | As quatro vistas derivadas: eventos, pentagrama, notas caindo, grade |
| `src/lib/audioContext.js` | Singleton de `AudioContext` compartilhado por todo o app |
| `src/lib/pianoSynth.js` | Sintetizador de fallback (Web Audio, sem sample) |
| `src/lib/pianoPlayer.js` | Carrega e toca samples de piano (cache em memória, escolha de camada) |
| `src/lib/patternPlayer.js` | Transporte do padrão: agendamento, checkpoints, modo `play` / `wait` |
| `src/data/patternBuilders.js` | Construtores paramétricos (escala, arpejo, levada, cadência, progressão, ritmo) |
| `src/data/patterns/piloto.js` | Os 2 padrões de teste do Lote 1 (1 levada + 1 escala) |
| `src/data/patterns/index.js` | Reexporta e valida os padrões |
| `src/components/PianoKeyboard.jsx` | Teclado virtual interativo |
| `src/components/FallingNotes.jsx` | Notas caindo |
| `src/components/PatternGrid.jsx` | Grade rítmica |
| `src/components/ScoreView.jsx` | Pentagrama |
| `src/screens/PartituraScreen.jsx` | Tela de partitura (as três abas + rodapé + modo espera) |

**Modificados**

| Arquivo | Mudança |
|---|---|
| `src/domain.js` | `APP_VERSION` 3→4 · `patternId` em `RoutineItem` e em item de sessão · `patternProgress` em `AppState` · `createEmptyState` · `isValidState` · `normalizeState` · `createRoutineItem` · `duplicateRoutine` · `normalizeSessionItem` · `getSessionItems` |
| `src/lib/storage.js` | `migrateState` v3→v4 |
| `src/lib/backup.js` | `createBackupPayload` inclui `patternProgress` |
| `src/lib/metronome.js` | `ensureContext` passa a usar o `AudioContext` compartilhado |
| `src/data/levadaCatalog.js` | campo opcional `patternId` |
| `src/data/exerciseCatalog.js` | campo opcional `patternId` |
| `src/screens/LibraryScreen.jsx` | item novo "Partituras" |
| `src/screens/LevadaPracticeScreen.jsx` | botão "Ver partitura tocável" |
| `src/App.jsx` | tela `partitura` no `SCREEN_TO_TAB` e no `renderScreen`; `viewingPattern` |
| `package.json` | dependência `vexflow@^5.0.0` |

---

### Task 1: Modelo `Pattern` e geometria da grade

**Files:**
- Create: `src/lib/pattern.js`
- Create: `src/lib/pattern.test.js`

**Interfaces:**
- Consumes: nada (primeira task).
- Produces:
  - `PATTERN_LEVELS: string[]` = `["iniciante","basico","intermediario","avancado"]`
  - `PATTERN_TIME_SIGNATURES: string[]` = `["2/4","3/4","4/4"]`
  - `MIN_MIDI = 21`, `MAX_MIDI = 108`
  - `beatsPerBar(signature: string): number` — `"4/4"`→4, `"3/4"`→3, `"2/4"`→2, desconhecido→4
  - `stepsPerBar(pattern: Pattern): number` — `beatsPerBar(pattern.timeSignature) * pattern.stepsPerBeat`
  - `totalSteps(pattern: Pattern): number` — `pattern.bars * stepsPerBar(pattern)`
  - `isValidPattern(value: unknown): boolean`
  - `normalizePattern(input: unknown): Pattern`
  - `patternNotes(pattern: Pattern): Array<{ step, dur, midi: number[], vel, hand, accent, every, tie, notation }>` — todas as notas de todas as vozes, achatadas, ordenadas por `step` e depois por `midi`
  - `patternCheckpoints(pattern: Pattern): Array<{ step: number, midis: number[] }>` — grupos por `step` de início, ordenados; `midis` sem repetição
  - `effectiveStep(pattern: Pattern, step: number): number` — aplica o swing
  - `patternSwings(pattern: Pattern): boolean` — `pattern.swing > 0`

- [ ] **Step 1: Write the failing test**

`src/lib/pattern.test.js`:

```js
import test from "node:test";
import assert from "node:assert/strict";

import {
  MAX_MIDI,
  MIN_MIDI,
  beatsPerBar,
  effectiveStep,
  isValidPattern,
  normalizePattern,
  patternCheckpoints,
  patternNotes,
  stepsPerBar,
  totalSteps,
} from "./pattern.js";

const ESCALA = {
  id: "esc-c-maior",
  title: "Escala maior em Dó",
  level: "iniciante",
  tonic: "C",
  mode: "major",
  timeSignature: "4/4",
  bpm: 80,
  stepsPerBeat: 4,
  bars: 1,
  voices: [
    { hand: "right", notes: [{ step: 0, dur: 2, midi: 60 }] },
  ],
};

test("beatsPerBar lê o compasso e cai em 4/4 quando desconhecido", () => {
  assert.equal(beatsPerBar("2/4"), 2);
  assert.equal(beatsPerBar("3/4"), 3);
  assert.equal(beatsPerBar("4/4"), 4);
  assert.equal(beatsPerBar("6/8"), 4);
});

test("a grade tem 16 passos por compasso em 4/4 com semicolcheia", () => {
  assert.equal(stepsPerBar(ESCALA), 16);
  assert.equal(totalSteps(ESCALA), 16);
  assert.equal(totalSteps({ ...ESCALA, bars: 3 }), 48);
});

test("isValidPattern exige id, título, compasso e vozes", () => {
  assert.equal(isValidPattern(ESCALA), true);
  assert.equal(isValidPattern({ ...ESCALA, id: "" }), false);
  assert.equal(isValidPattern({ ...ESCALA, timeSignature: "7/8" }), false);
  assert.equal(isValidPattern({ ...ESCALA, voices: [] }), false);
  assert.equal(isValidPattern(null), false);
});

test("normalizePattern completa o que falta e nunca devolve voz vazia", () => {
  const p = normalizePattern({ id: "x", title: "Teste" });
  assert.equal(p.timeSignature, "4/4");
  assert.equal(p.stepsPerBeat, 4);
  assert.equal(p.bars, 1);
  assert.equal(p.level, "iniciante");
  assert.deepEqual(p.voices, []);
});

test("patternNotes achata as vozes e ordena por passo", () => {
  const notas = patternNotes({
    ...ESCALA,
    voices: [
      { hand: "right", notes: [{ step: 4, dur: 2, midi: 67 }] },
      { hand: "left", notes: [{ step: 0, dur: 4, midi: 48 }] },
    ],
  });
  assert.equal(notas.length, 2);
  assert.equal(notas[0].step, 0);
  assert.equal(notas[0].hand, "left");
  assert.equal(notas[1].step, 4);
  assert.deepEqual(notas[0].midi, [48]);
});

test("patternCheckpoints agrupa por passo e não repete altura", () => {
  const cps = patternCheckpoints({
    ...ESCALA,
    voices: [{ hand: "right", notes: [{ step: 0, dur: 2, midi: [60, 60, 64] }] }],
  });
  assert.equal(cps.length, 1);
  assert.deepEqual(cps[0].midis, [60, 64]);
});

test("effectiveStep desloca a colcheia quando há swing", () => {
  const reto = { ...ESCALA, stepsPerBeat: 4, swing: 0 };
  assert.equal(effectiveStep(reto, 2), 2);
  const swing = { ...ESCALA, stepsPerBeat: 4, swing: 0.66 };
  assert.equal(effectiveStep(swing, 2), 2.64);
  assert.equal(effectiveStep(swing, 6), 6.64);
});

test("swing em grade de tercina não desloca nada e não come o passo", () => {
  const tercina = { ...ESCALA, stepsPerBeat: 3, swing: 0.66 };
  assert.equal(effectiveStep(tercina, 1), 1);
  assert.equal(effectiveStep(tercina, 2), 2);
});

test("a faixa do piano é A0 a C8", () => {
  assert.equal(MIN_MIDI, 21);
  assert.equal(MAX_MIDI, 108);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `export PATH="$HOME/.local/node/bin:$PATH" && npm test`
Expected: FAIL — `Cannot find module './pattern.js'`.

- [ ] **Step 3: Implement `src/lib/pattern.js`**

Escreva o módulo com os exports da seção Interfaces. Decisões fixadas:

- `beatsPerBar`: faz `parseInt(signature.split("/")[0], 10)`; se não for número positivo, devolve 4.
- `normalizePattern`: preenche `id`, `title` (default `"Padrão"`), `level` (default `"iniciante"`, aceito só se estiver em `PATTERN_LEVELS`), `timeSignature` (default `"4/4"`, aceito só se estiver em `PATTERN_TIME_SIGNATURES`), `bpm` (default 80, clamp 40–220), `stepsPerBeat` (default 4, inteiro ≥ 1), `bars` (default 1, inteiro ≥ 1), `swing` (default 0, número entre 0 e 0.75), `tonic`/`mode` (default `null`), `voices` (default `[]`), `chords` (default `[]`), `tags` (default `[]`), `grooveId` (default `null`), `description` (default `""`). Cada voz sai com `hand` em `("left","right","extra")` (default `"right"`). Cada nota sai com `step` (inteiro ≥ 0), `dur` (inteiro ≥ 1, default 1), `midi` normalizado para **array** de inteiros (número vira `[número]`), `vel` (default 0.8, clamp 0–1), `accent` (default false), `every` (default null), `tie` (default null), `notation` (default null).
- `isValidPattern`: exige objeto, `id` string não vazia, `title` string, `timeSignature` em `PATTERN_TIME_SIGNATURES`, `stepsPerBeat` inteiro ≥ 1, `bars` inteiro ≥ 1, `voices` array. **Não** valida `midi` (uma leitura rítmica pode não ter altura).
- `patternNotes`: percorre as vozes na ordem, achata cada `midi` em uma entrada por altura, ordena por `step` e depois por `midi[0]`.
- `patternCheckpoints`: agrupa as notas de `patternNotes` por `step`; dentro de cada grupo, `midis` é o conjunto de alturas **sem repetição**, ordenado crescente.
- `effectiveStep(pattern, step)`: devolve a **posição do passo em unidades de passo, podendo ser fracionária**. Só serve para calcular tempo — **nunca** para indexar a grade (a grade usa o passo inteiro, sem swing).
  - Se `pattern.swing <= 0`, devolve `step`.
  - O swing só existe na **colcheia**, que existe só em `stepsPerBeat === 4`. Nesse caso, o passo **2** de cada grupo de 4 é a segunda colcheia do tempo: ele deixa a posição `0.5` do tempo e passa para a posição `pattern.swing` do tempo.
  - Fórmula: `baseStep = step - 2` (o início do tempo) e o resultado é `baseStep + pattern.swing * pattern.stepsPerBeat`. Com `swing = 0.66` e `stepsPerBeat = 4`, o passo 2 vai de `2` para `2.64` — ou seja, de 0,5 tempo para 0,66 tempo.
  - Com `stepsPerBeat !== 4` (tercina, semínima) **não há colcheia na grade**: o swing não se aplica e o passo não é deslocado. Deslocar a tercina daria um "vaivém" que não existe na notação real.

  > Justificativa do `stepsPerBeat !== 4`: em `stepsPerBeat = 4` a grade é de semicolcheias, e a colcheia é o passo `2` de cada grupo de 4. Em `stepsPerBeat = 3` (tercina) e `stepsPerBeat = 2` (semínima) não existe colcheia; deslocar qualquer passo com a lógica da tercina faria a grade "dançar". O swing não se aplica e a partitura marca "Swing" só quando há swing efetivo.

- [ ] **Step 4: Run test to verify it passes**

Run: `export PATH="$HOME/.local/node/bin:$PATH" && npm test`
Expected: PASS — os 9 testes de `pattern.test.js` verdes, e os 175 anteriores continuam verdes.

- [ ] **Step 5: Commit**

```bash
git add src/lib/pattern.js src/lib/pattern.test.js
git commit -m "feat: modelo Pattern e geometria da grade"
```

---

### Task 2: Ponte de tonalidade português ↔ ASCII

**Files:**
- Create: `src/lib/keys.js`
- Create: `src/lib/keys.test.js`

**Interfaces:**
- Consumes: nada.
- Produces:
  - `parsePortugueseKey(text: string): { tonic: string, mode: string } | null`
  - `formatKey({ tonic, mode }): string`
  - `PORTUGUESE_TONICS: Record<string, string>` — nome português → tônica ASCII (ex.: `"Dó"→"C"`, `"Si bemol"→"Bb"`, `"Fá sustenido"→"F#"`)

- [ ] **Step 1: Write the failing test**

`src/lib/keys.test.js`:

```js
import test from "node:test";
import assert from "node:assert/strict";

import { formatKey, parsePortugueseKey } from "./keys.js";

test("parsePortugueseKey entende as grafias do catálogo", () => {
  assert.deepEqual(parsePortugueseKey("Dó maior"), { tonic: "C", mode: "major" });
  assert.deepEqual(parsePortugueseKey("Sol maior"), { tonic: "G", mode: "major" });
  assert.deepEqual(parsePortugueseKey("Fá sustenido menor"), { tonic: "F#", mode: "minor" });
  assert.deepEqual(parsePortugueseKey("Si bemol maior"), { tonic: "Bb", mode: "major" });
});

test("parsePortugueseKey devolve null para texto que não é tonalidade", () => {
  assert.equal(parsePortugueseKey(""), null);
  assert.equal(parsePortugueseKey("levada de bossa"), null);
  assert.equal(parsePortugueseKey("Ré sustenido"), null);
});

test("formatKey escreve em português", () => {
  assert.equal(formatKey({ tonic: "C", mode: "major" }), "Dó maior");
  assert.equal(formatKey({ tonic: "F#", mode: "minor" }), "Fá sustenido menor");
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `export PATH="$HOME/.local/node/bin:$PATH" && npm test`
Expected: FAIL — `Cannot find module './keys.js'`.

- [ ] **Step 3: Implement `src/lib/keys.js`**

- `PORTUGUESE_TONICS` cobre as 12 tônicas × 2 grafias alternativas quando existe: Dó, Dó sustenido, Ré, Ré sustenido, Mi, Fá, Fá sustenido, Sol, Sol sustenido, Lá, Lá sustenido, Si, Si bemol. Grave a grafia **plana** como "Dó sustenido" (o padrão do catálogo é `Fá sustendido`, `Si bemol` — **confirme contra `src/data/levadaCatalog.js` e `src/data/pieceCatalog.js` antes de escrever a tabela** e use exatamente as grafias que já aparecem lá).
- `parsePortugueseKey`: divide o texto na última ocorrência de `" maior"` / `" menor"` para achar o modo; o resto é a tônica, procurada em `PORTUGUESE_TONICS` (comparação sem acento, sem diferenciar maiúsculas/minúsculas). Texto sem modo reconhecido, ou tônica desconhecida → `null`.
- `formatKey`: o inverso — devolve `"<tônica> <modo>"` em português.

- [ ] **Step 4: Run test to verify it passes**

Run: `export PATH="$HOME/.local/node/bin:$PATH" && npm test`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/lib/keys.js src/lib/keys.test.js
git commit -m "feat: ponte de tonalidade entre português e ASCII"
```

---

### Task 3: As quatro vistas derivadas

**Files:**
- Create: `src/lib/patternViews.js`
- Create: `src/lib/patternViews.test.js`

**Interfaces:**
- Consumes: `src/lib/pattern.js` (`patternNotes`, `stepsPerBar`, `totalSteps`, `effectiveStep`, `beatsPerBar`).
- Produces:
  - `patternToEvents(pattern, bpm): Array<{ timeSec, midi, durSec, vel, hand, step, accent }>` — uma entrada **por altura**; `timeSec` em segundos desde o início
  - `stepTimeSeconds(pattern: Pattern, step: number, bpm: number): number` — o tempo absoluto (em segundos) de um passo, já com o swing aplicado; é a função que o transporte usa para reancorar o restante do padrão quando o BPM muda no meio
  - `patternToStaff(pattern): { timeSignature, key: { tonic, mode }, staves: Array<{ hand, notes: Array<{ step, dur, midi, tie }> }>, chords: Array<{ step, symbol }> }` — uma nota por altura; `staves` sempre traz `left` e `right` (vazio se não houver)
  - `patternToFalling(pattern, bpm): Array<{ midi, startMs, durMs, hand, step }>`
  - `patternToGrid(pattern): { stepsPerBar, totalSteps, columns: Array<Array<{ hand, midi }>> }` — `columns[step]` lista as alturas que começam naquele passo

- [ ] **Step 1: Write the failing test**

`src/lib/patternViews.test.js`:

```js
import test from "node:test";
import assert from "node:assert/strict";

import {
  patternToEvents,
  patternToFalling,
  patternToGrid,
  patternToStaff,
  stepTimeSeconds,
} from "./patternViews.js";

const LEVADA = {
  id: "lev-teste",
  title: "Bossa 1",
  level: "intermediario",
  tonic: "C",
  mode: "major",
  timeSignature: "4/4",
  bpm: 120,
  stepsPerBeat: 4,
  bars: 1,
  voices: [
    { hand: "left", notes: [{ step: 0, dur: 4, midi: 48 }] },
    { hand: "right", notes: [{ step: 2, dur: 2, midi: [60, 64, 67] }] },
  ],
  chords: [{ step: 0, dur: 4, symbol: "Cmaj7" }],
};

test("patternToEvents converte passo em tempo, uma entrada por altura", () => {
  const eventos = patternToEvents(LEVADA, 120);
  assert.equal(eventos.length, 4);
  const baixo = eventos.find((e) => e.hand === "left");
  assert.equal(baixo.timeSec, 0);
  assert.equal(baixo.midi, 48);
  const acorde = eventos.filter((e) => e.hand === "right");
  assert.equal(acorde.length, 3);
  // passo 2 de semicolcheia: 2 passos x (60/120)/4 s = 0,25 s
  assert.equal(acorde[0].timeSec, 0.25);
});

test("patternToStaff devolve as duas vozes e as cifres", () => {
  const staff = patternToStaff(LEVADA);
  assert.equal(staff.staves.length, 2);
  assert.equal(staff.staves[0].hand, "left");
  assert.equal(staff.staves[1].hand, "right");
  assert.equal(staff.staves[1].notes.length, 3);
  assert.deepEqual(staff.chords, [{ step: 0, symbol: "Cmaj7" }]);
  assert.equal(staff.timeSignature, "4/4");
});

test("patternToFalling devolve milissegundos", () => {
  const caindo = patternToFalling(LEVADA, 120);
  const baixo = caindo.find((n) => n.midi === 48);
  assert.equal(baixo.startMs, 0);
  const acorde = caindo.find((n) => n.midi === 60);
  assert.equal(acorde.startMs, 250);
});

test("patternToGrid lista as alturas por passo", () => {
  const grade = patternToGrid(LEVADA);
  assert.equal(grade.stepsPerBar, 16);
  assert.equal(grade.totalSteps, 16);
  assert.equal(grade.columns[0].length, 1);
  assert.equal(grade.columns[0][0].midi, 48);
  assert.equal(grade.columns[2].length, 3);
});

test("nota que atravessa a barra não perde passos nem invade o compasso errado", () => {
  const grade = patternToGrid({
    ...LEVADA,
    voices: [{ hand: "right", notes: [{ step: 15, dur: 3, midi: 60 }] }],
  });
  assert.equal(grade.columns[15].length, 1);
  assert.equal(grade.columns[15][0].midi, 60);
  assert.equal(grade.columns.length, 16);
  assert.equal(grade.columns[16], undefined);
});

test("as quatro vistas derivam do mesmo dado", () => {
  const eventos = patternToEvents(LEVADA, 120);
  const staff = patternToStaff(LEVADA);
  const caindo = patternToFalling(LEVADA, 120);
  const grade = patternToGrid(LEVADA);
  assert.equal(eventos.length, caindo.length);
  assert.equal(
    staff.staves.reduce((n, s) => n + s.notes.length, 0),
    caindo.length,
  );
  assert.equal(
    grade.columns.reduce((n, c) => n + c.length, 0),
    caindo.length,
  );
});

test("stepTimeSeconds escala linearmente com o BPM", () => {
  // passo 4 com stepsPerBeat 4 = 1 tempo
  assert.equal(stepTimeSeconds(LEVADA, 4, 120), 0.5);
  assert.equal(stepTimeSeconds(LEVADA, 4, 60), 1);
  assert.equal(stepTimeSeconds(LEVADA, 0, 120), 0);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `export PATH="$HOME/.local/node/bin:$PATH" && npm test`
Expected: FAIL — `Cannot find module './patternViews.js'`.

- [ ] **Step 3: Implement `src/lib/patternViews.js`**

- Tempo: `secondsPerBeat = 60 / bpm`. O tempo do passo é `effectiveStep(pattern, step) / pattern.stepsPerBeat * secondsPerBeat` — o swing já entra por `effectiveStep`, e é isso que faz as quatro vistas concordarem.
- `patternToEvents`: parte de `patternNotes`, converte `midi` (array) em uma entrada por altura, calcula `timeSec` e `durSec` (a duração também é afetada pelo swing: a duração real de uma nota é a diferença entre o fim deslocado e o início deslocado).
- `patternToStaff`: agrupa as notas por voz; **sempre** devolve duas entradas em `staves`, `left` primeiro e `right` depois, mesmo que vazias. `chords` sai direto de `pattern.chords`.
- `patternToFalling`: `startMs = timeSec * 1000`, `durMs = durSec * 1000`.
- `patternToGrid`: `columns` tem **exatamente** `totalSteps` posições (não mais), e `columns[step]` lista `{ hand, midi }` para as alturas que começam naquele passo.

- [ ] **Step 4: Run test to verify it passes**

Run: `export PATH="$HOME/.local/node/bin:$PATH" && npm test`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/lib/patternViews.js src/lib/patternViews.test.js
git commit -m "feat: as quatro vistas derivadas do Pattern"
```

---

### Task 4: Construtores paramétricos de conteúdo

**Files:**
- Create: `src/data/patternBuilders.js`
- Create: `src/data/patternBuilders.test.js`

**Interfaces:**
- Consumes: `src/data/theory.js` (`getScale(tonic, mode)`, `NOTE_TO_PC`), `src/lib/pattern.js`.
- Produces:
  - `chordTones(rootMidi: number, type: string): number[]` — tipos `"maj"`, `"min"`, `"dim"`, `"aug"`, `"maj7"`, `"min7"`, `"dom7"`, `"m7b5"`, `"sus2"`, `"sus4"`, `"add9"`
  - `scalePattern({ id, title, tonic, mode, octaves, hands, startOctave, shape, stepsPerBeat, level, timeSignature, bpm }): Pattern`
  - `arpeggioPattern({ id, title, tonic, type, octaves, hands, inversion, level, ... }): Pattern`
  - `levadaPattern({ id, title, style, rootMidi, bars, level, bpm, timeSignature, stepsPerBeat, swing, voicing }): Pattern`
  - `cadencePattern({ id, title, type, rootMidi, level, ... }): Pattern`
  - `rhythmPattern({ id, title, figures, bars, hand, level, ... }): Pattern`

- [ ] **Step 1: Write the failing test**

`src/data/patternBuilders.test.js`:

```js
import test from "node:test";
import assert from "node:assert/strict";

import {
  arpeggioPattern,
  cadencePattern,
  chordTones,
  levadaPattern,
  rhythmPattern,
  scalePattern,
} from "./patternBuilders.js";

test("chordTones devolve os intervalos de cada tipo", () => {
  assert.deepEqual(chordTones(60, "maj"), [60, 64, 67]);
  assert.deepEqual(chordTones(60, "min"), [60, 63, 67]);
  assert.deepEqual(chordTones(60, "dom7"), [60, 64, 67, 70]);
  assert.deepEqual(chordTones(60, "m7b5"), [60, 63, 66, 70]);
  assert.deepEqual(chordTones(60, "sus2"), [60, 62, 67]);
});

test("scalePattern monta a escala maior de Dó em duas oitavas", () => {
  const p = scalePattern({
    id: "esc-c-maior",
    title: "Escala maior em Dó",
    tonic: "C",
    mode: "major",
    octaves: 2,
    hands: "both",
    startOctave: 4,
    shape: "asc",
  });
  const alturas = p.voices
    .filter((v) => v.hand === "right")
    .flatMap((v) => v.notes.map((n) => n.midi));
  assert.equal(alturas.length, 15);
  assert.equal(alturas[0], 60);
  assert.equal(alturas[7], 72);
  assert.equal(alturas[14], 84);
  assert.equal(p.voices.filter((v) => v.hand === "left").length, 1);
});

test("scalePattern com shape asc-desc volta ao começo", () => {
  const p = scalePattern({
    id: "esc-c-ida-volta",
    title: "Escala ida e volta",
    tonic: "C",
    mode: "major",
    octaves: 1,
    hands: "right",
    shape: "asc-desc",
  });
  const alturas = p.voices[0].notes.map((n) => n.midi);
  assert.equal(alturas[0], 60);
  assert.equal(alturas[alturas.length - 1], 60);
});

test("arpeggioPattern gera o acorde com a inversão pedida", () => {
  const p = arpeggioPattern({
    id: "arp-c-maj",
    title: "Arpejo de Dó",
    tonic: "C",
    type: "maj",
    octaves: 1,
    hands: "right",
    inversion: 1,
  });
  const alturas = p.voices[0].notes.map((n) => n.midi);
  assert.deepEqual(alturas, [64, 67, 72]);
});

test("levadaPattern gera um padrão de dois tempos com baixo e acordes", () => {
  const p = levadaPattern({
    id: "lev-bossa-1",
    title: "Bossa 1",
    style: "bossa",
    rootMidi: 36,
    bars: 1,
  });
  assert.equal(p.voices.length, 2);
  assert.equal(p.voices[0].hand, "left");
  assert.equal(p.voices[1].hand, "right");
  assert.ok(p.voices[0].notes.length > 0);
  assert.ok(p.voices[1].notes.length > 0);
});

test("cadencePattern I-IV-V-I traz os quatro acordes na ordem", () => {
  const p = cadencePattern({ id: "cad-i4v1", title: "Cadência", type: "I-IV-V-I", rootMidi: 36 });
  assert.equal(p.chords.length, 4);
  assert.deepEqual(p.chords.map((c) => c.symbol), ["C", "F", "G", "C"]);
});

test("rhythmPattern sem altura não inventa pitch", () => {
  const p = rhythmPattern({ id: "rit-1", title: "Leitura", figures: [1, 2, 4], bars: 1, hand: "right" });
  assert.ok(p.voices[0].notes.length >= 3);
  assert.equal(p.voices[0].notes[0].midi.length, 0);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `export PATH="$HOME/.local/node/bin:$PATH" && npm test`
Expected: FAIL — `Cannot find module './patternBuilders.js'`.

- [ ] **Step 3: Implement `src/data/patternBuilders.js`**

- `chordTones(rootMidi, type)`: tabela de intervalos em semitons — `maj [0,4,7]`, `min [0,3,7]`, `dim [0,3,6]`, `aug [0,4,8]`, `maj7 [0,4,7,11]`, `min7 [0,3,7,10]`, `dom7 [0,4,7,10]`, `m7b5 [0,3,6,10]`, `sus2 [0,2,7]`, `sus4 [0,5,7]`, `add9 [0,4,7,14]`. Tipo desconhecido → `maj`.
- `scalePattern`: usa `getScale(tonic, mode)` de `src/data/theory.js` para pegar as 7 alturas; converte nome → MIDI com `NOTE_TO_PC` (nota sem sustain = 0, sustenido = 1). `startOctave: 4` significa que a tônica sai em C4 (MIDI 60) — a fórmula é `12 * (startOctave + 1) + NOTE_TO_PC[tonic]`. `shape: "asc"` → 7 × `octaves` alturas; `"asc-desc"` → sobe e volta **sem repetir a última nota**; `"asc-desc-3"` → sobe 3 oitavas e volta. `hands: "right"` só mão direita; `"left"` só esquerda; `"both"` as duas, com a esquerda uma oitava abaixo. `stepsPerBeat: 4` → cada nota dura 2 passos (colcheia).
- `arpeggioPattern`: monta o acorde com `chordTones` e aplica a **inversão clássica** — as `k` alturas mais graves sobem uma oitava e vão para o fim da lista, mantendo a ordem das restantes. Para C maior (60, 64, 67), a 1ª inversão é **E-G-C = 64, 67, 72** (a fundamental vai para cima de uma oitava, não uma rotação simples que daria 64, 67, 60). Depois da inversão, replica por `octaves`.
- `levadaPattern`: **uma função por família de estilo**, com o mesmo esqueleto — uma grade de `bars × 16` passos por compasso em 4/4. Mínimo obrigatório: `bossa` (baixo no 1 e no 3, acorde no contratempo), `samba` (baixo no 1 e no 2 com ligadura de colcheia, acorde nos contratempos), `blues` (shuffle, `swing: 0.66`), `pop` (baixo nas semínimas, acorde nos tempos 2 e 4), `stride` (baixo e acorde alternados). Cada estilo: mão esquerda com a fundamental e a quinta, mão direita com o acorde em bloco.
- `cadencePattern`: tipos `"I-IV-V-I"`, `"ii-V-I"`, `"V-I"`, `"plagal"`, `"deceptiva"`. Devolve os acordes em `chords` **e** as vozes com as alturas.
- `rhythmPattern`: `figures` é uma lista de durações em **semínimas** (1 = semínima, 2 = mínima). Cada figura vira uma nota com `midi: []` (sem altura) e `dur` em passos = `figura * stepsPerBeat / 2`. `stepsPerBeat: 4` → semínima = 2 passos.

- [ ] **Step 4: Run test to verify it passes**

Run: `export PATH="$HOME/.local/node/bin:$PATH" && npm test`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/data/patternBuilders.js src/data/patternBuilders.test.js
git commit -m "feat: construtores paramétricos de conteúdo"
```

---

### Task 4b: Nota sem altura sobrevive às quatro vistas

**Files:**
- Modify: `src/lib/pattern.js` (`patternNotes`)
- Modify: `src/lib/patternViews.js` (`patternToStaff`, `patternToGrid`, `patternToEvents`)
- Modify: `src/lib/pattern.test.js`
- Modify: `src/lib/patternViews.test.js`

**Interfaces:**
- Consumes: nada novo.
- Produces:
  - `patternNotes(pattern)` passa a devolver **uma entrada** para uma nota sem altura, com `midi: []` — antes ela sumia (o `for (const midi of note.midi)` não iterava nenhuma vez).
  - A ordenação de `patternNotes` passa a ser segura quando alguma nota não tem altura (`midi[0]` é `undefined`).
  - `patternToStaff` devolve `midi: null` na nota sem altura (o pentagrama desenha a **linha rítmica**, sem cabeça de nota).
  - `patternToGrid` devolve `midi: null` na célula sem altura (a grade mostra o **traço**, sem linha de altura).
  - `patternToEvents` **ignora** a nota sem altura (não há altura para soar) — e `patternToFalling` herda o mesmo.

- [ ] **Step 1: Write the failing tests**

Em `src/lib/pattern.test.js`, acrescentar:

```js
const SEM_ALTURA = {
  ...ESCALA,
  id: "rit-1",
  voices: [{ hand: "right", notes: [{ step: 0, dur: 2, midi: [] }] }],
};

test("patternNotes devolve uma entrada para a nota sem altura", () => {
  const notas = patternNotes(SEM_ALTURA);
  assert.equal(notas.length, 1);
  assert.deepEqual(notas[0].midi, []);
  assert.equal(notas[0].step, 0);
});

test("patternNotes ordena sem quebrar quando há nota sem altura", () => {
  const notas = patternNotes({
    ...ESCALA,
    voices: [
      { hand: "right", notes: [{ step: 0, dur: 2, midi: [] }] },
      { hand: "right", notes: [{ step: 0, dur: 2, midi: 72 }] },
      { hand: "right", notes: [{ step: 4, dur: 2, midi: 60 }] },
    ],
  });
  assert.equal(notas.length, 3);
  assert.equal(notas[0].step, 0);
  assert.equal(notas[1].step, 0);
  assert.equal(notas[2].step, 4);
});
```

Em `src/lib/patternViews.test.js`, acrescentar:

```js
const SEM_ALTURA = {
  ...LEVADA,
  id: "rit-1",
  voices: [{ hand: "right", notes: [{ step: 0, dur: 4, midi: [] }] }],
};

test("patternToStaff devolve midi nulo na nota sem altura", () => {
  const staff = patternToStaff(SEM_ALTURA);
  assert.equal(staff.staves[1].notes.length, 1);
  assert.equal(staff.staves[1].notes[0].midi, null);
});

test("patternToGrid devolve midi nulo na célula sem altura", () => {
  const grade = patternToGrid(SEM_ALTURA);
  assert.equal(grade.columns[0].length, 1);
  assert.equal(grade.columns[0][0].midi, null);
});

test("patternToEvents ignora a nota sem altura", () => {
  assert.deepEqual(patternToEvents(SEM_ALTURA, 120), []);
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `export PATH="$HOME/.local/node/bin:$PATH" && npm test`
Expected: FAIL — `patternNotes` devolve 0 entradas para a nota sem altura.

- [ ] **Step 3: Implement the fix**

Em `src/lib/pattern.js`, `patternNotes`:
- quando `note.midi` está **vazio**, devolve **uma** entrada com `midi: []` no lugar de nenhuma;
- a ordenação passa a tratar altura ausente como `-1`, para que a comparação não vire `NaN` (o `Array.prototype.sort` com `NaN` é indeterminado).

Em `src/lib/patternViews.js`:
- `patternToStaff`: quando a nota não tem altura, a entrada sai com `midi: null`;
- `patternToGrid`: idem, `midi: null` na célula;
- `patternToEvents`: **pula** a nota sem altura (não há o que tocar) — o resto do evento não muda.

> **Por que isso importa:** o `rhythmPattern` da Task 4 (leitura rítmica) produz notas **sem altura**, e o spec §9 exige que elas apareçam: *"Pattern sem altura (leitura rítmica): a altura é `null` e a vista de pentagrama usa apenas a linha rítmica; a grade mostra traços sem altura."* Sem esta task, o construtor de leitura rítmica existiria mas seria **invisível** nas quatro vistas — conteúdo morto.

- [ ] **Step 4: Run tests to verify they pass**

Run: `export PATH="$HOME/.local/node/bin:$PATH" && npm test`
Expected: PASS — e os testes anteriores da Task 1 e da Task 3 continuam verdes (a contagem de notas com altura não muda).

- [ ] **Step 5: Run lint and build**

Run: `export PATH="$HOME/.local/node/bin:$PATH" && npm run lint && npm run build`
Expected: sem erros.

- [ ] **Step 6: Commit**

```bash
git add src/lib/pattern.js src/lib/patternViews.js src/lib/pattern.test.js src/lib/patternViews.test.js
git commit -m "fix: nota sem altura sobrevive as quatro vistas"
```

---

### Task 5: `AudioContext` compartilhado

**Files:**
- Create: `src/lib/audioContext.js`
- Create: `src/lib/audioContext.test.js`
- Modify: `src/lib/metronome.js` (`ensureContext`, `dispose`)

**Interfaces:**
- Consumes: nada.
- Produces:
  - `getAudioContext(): AudioContext | null` — singleton; cria no primeiro chamada; devolve `null` se o navegador não offers Web Audio
  - `resumeAudioContext(): Promise<AudioContext | null>` — cria se preciso e chama `resume()`
  - `closeAudioContext(): void` — fecha e zera o singleton (usado por `MetronomeEngine.dispose`)
  - `resetAudioContextForTests(): void` — zera o singleton sem fechar (só para teste)

- [ ] **Step 1: Write the failing test**

`src/lib/audioContext.test.js`:

```js
import test from "node:test";
import assert from "node:assert/strict";

import {
  closeAudioContext,
  getAudioContext,
  resetAudioContextForTests,
  resumeAudioContext,
} from "./audioContext.js";

class FakeContext {
  constructor() {
    this.state = "suspended";
    this.closed = false;
  }
  async resume() { this.state = "running"; }
  async close() { this.closed = true; }
}

function comContextoFalso(fn) {
  resetAudioContextForTests();
  const original = globalThis.AudioContext;
  globalThis.AudioContext = FakeContext;
  try { return fn(); } finally {
    globalThis.AudioContext = original;
    resetAudioContextForTests();
  }
}

test("getAudioContext devolve sempre o mesmo contexto", () => {
  comContextoFalso(() => {
    const a = getAudioContext();
    const b = getAudioContext();
    assert.equal(a, b);
    assert.ok(a);
  });
});

test("resumeAudioContext deixa o contexto rodando", async () => {
  await comContextoFalso(async () => {
    const ctx = await resumeAudioContext();
    assert.equal(ctx.state, "running");
  });
});

test("closeAudioContext fecha o contexto", () => {
  comContextoFalso(() => {
    const ctx = getAudioContext();
    closeAudioContext();
    assert.equal(ctx.closed, true);
    assert.equal(getAudioContext(), null);
  });
});

test("sem Web Audio no navegador, devolve null em vez de quebrar", () => {
  resetAudioContextForTests();
  const original = globalThis.AudioContext;
  delete globalThis.AudioContext;
  try {
    assert.equal(getAudioContext(), null);
  } finally {
    globalThis.AudioContext = original;
    resetAudioContextForTests();
  }
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `export PATH="$HOME/.local/node/bin:$PATH" && npm test`
Expected: FAIL — `Cannot find module './audioContext.js'`.

- [ ] **Step 3: Implement `src/lib/audioContext.js` e ajustar o `MetronomeEngine`**

`src/lib/audioContext.js` guarda o singleton em uma variável de módulo. `getAudioContext()` lê `globalThis.AudioContext ?? globalThis.webkitAudioContext`; se não existir, devolve `null` **sem lançar**. `resumeAudioContext()` chama `getAudioContext()` e depois `ctx.resume()` dentro de `try/catch` (o navegador pode recusar). `closeAudioContext()` fecha o contexto e zera a variável.

Em `src/lib/metronome.js`:
- `ensureContext()` passa a ser `return resumeAudioContext();` — **removendo** o bloco que criava `new AudioContextClass()` e o `this.context = null` no `dispose`. `this.context` continua sendo preenchido, para o resto do arquivo não mudar.
- `dispose()` continua chamando `this.stop()` e **zera `this.context`**, mas **NÃO fecha o contexto compartilhado**. O contexto é do app, não do metrônomo: fechá-lo ao sair da tela mataria o áudio do piano (que usa o mesmo singleton) e obrigaria a recriar um contexto suspenso, que só voltaria a soar com um novo gesto do usuário. `closeAudioContext()` fica disponível para um encerramento do app e é exercitado pelo teste.

> **Por que um só contexto:** o navegador móvel limita quantos `AudioContext` podem existir e exige `resume()` por gesto do usuário. Se a tela de partitura criasse o seu, haveria dois.

- [ ] **Step 4: Run test to verify it passes**

Run: `export PATH="$HOME/.local/node/bin:$PATH" && npm test`
Expected: PASS — e `src/lib/metronome.test.js` continua verde (ele não testa o `AudioContext`, só as funções puras).

- [ ] **Step 5: Commit**

```bash
git add src/lib/audioContext.js src/lib/audioContext.test.js src/lib/metronome.js
git commit -m "feat: AudioContext compartilhado por todo o app"
```

---

### Task 6: Sintetizador de fallback

**Files:**
- Create: `src/lib/pianoSynth.js`
- Create: `src/lib/pianoSynth.test.js`

**Interfaces:**
- Consumes: `src/lib/audioContext.js` (`getAudioContext`).
- Produces:
  - `synthVoice(midi: number): { partials: Array<{ ratio: number, gain: number }>, decay: number, attack: number }` — a voz sintetizada de uma nota, em valores **puros** (testáveis sem Web Audio)
  - `playSynthNote(midi: number, { velocity = 0.8, when = 0 } = {}): void` — agenda a nota no contexto compartilhado
  - `isMidiInPianoRange(midi: number): boolean` — `midi >= 21 && midi <= 108`

- [ ] **Step 1: Write the failing test**

`src/lib/pianoSynth.test.js`:

```js
import test from "node:test";
import assert from "node:assert/strict";

import { isMidiInPianoRange, synthVoice } from "./pianoSynth.js";

test("a faixa do piano é de A0 a C8", () => {
  assert.equal(isMidiInPianoRange(21), true);
  assert.equal(isMidiInPianoRange(108), true);
  assert.equal(isMidiInPianoRange(20), false);
  assert.equal(isMidiInPianoRange(109), false);
});

test("synthVoice tem três parciais e decaimento que cai com a altura", () => {
  const grave = synthVoice(21);
  const agudo = synthVoice(108);
  assert.equal(grave.partials.length, 3);
  assert.equal(grave.partials[0].ratio, 1);
  assert.ok(grave.decay > agudo.decay);
});

test("a frequência segue a afinação padrão", () => {
  const voz = synthVoice(69);
  assert.ok(Math.abs(voz.frequency - 440) < 0.001);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `export PATH="$HOME/.local/node/bin:$PATH" && npm test`
Expected: FAIL — `Cannot find module './pianoSynth.js'`.

- [ ] **Step 3: Implement `src/lib/pianoSynth.js`**

- `synthVoice(midi)` devolve `{ frequency, partials: [{ratio:1, gain:1}, {ratio:2, gain:0.35}, {ratio:3, gain:0.12}], attack: 0.005, decay }`.
- `frequency = 440 * 2 ** ((midi - 69) / 12)`.
- `decay = clamp(2.6 - (midi - 21) / 87 * 1.9, 0.7, 2.6)` — as notas graves duram mais, como num piano de verdade.
- `playSynthNote(midi, { velocity, when })`: pega `getAudioContext()`; se `null`, não faz nada. Cria um `GainNode` com envelope (ataque linear de 5 ms, decaimento exponencial até `decay`), três `OscillatorNode` nas parciais com ganho proporcional a `velocity`, agenda em `ctx.currentTime + when`.

- [ ] **Step 4: Run test to verify it passes**

Run: `export PATH="$HOME/.local/node/bin:$PATH" && npm test`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/lib/pianoSynth.js src/lib/pianoSynth.test.js
git commit -m "feat: sintetizador de piano de fallback"
```

---

### Task 7: Player de piano (samples CC0)

**Files:**
- Create: `src/lib/pianoPlayer.js`
- Create: `src/lib/pianoPlayer.test.js`
- Create: `scripts/piano-samples.manifest.json`
- Create: `scripts/prepare-piano-samples.mjs`

**Interfaces:**
- Consumes: `src/lib/audioContext.js` (`getAudioContext`), `src/lib/pianoSynth.js` (`playSynthNote`, `isMidiInPianoRange`).
- Produces:
  - `PIANO_SAMPLE_BASE = "/audio/piano"`
  - `getPianoSampleUrl(midi: number, layer: number): string` — `"/audio/piano/C4_v2.wav"` (a camada é 1 = suave, 2 = forte)
  - `pickPianoLayer(velocity: number): number` — `velocity < 0.55` → 1, senão → 2
  - `noteName(midi: number): string` — `"C4"`, `"F#3"`, `"Bb5"`
  - `loadPianoNote(midi: number): Promise<AudioBuffer | null>` — busca e decodifica, com cache em memória; devolve `null` **sem tocar a rede** quando a nota está fora da faixa
  - `clearPianoCache(): void`
  - `playPianoNote(midi: number, { velocity = 0.8, when = 0 } = {}): void` — **se o sample não existir ou a nota estiver fora da faixa, cai no sintetizador sem lançar**
  - `hasPianoSample(midi: number): boolean` — se existe sample na faixa do piano

- [ ] **Step 1: Write the failing test**

`src/lib/pianoPlayer.test.js`:

```js
import test from "node:test";
import assert from "node:assert/strict";

import {
  clearPianoCache,
  getPianoSampleUrl,
  hasPianoSample,
  loadPianoNote,
  noteName,
  pickPianoLayer,
} from "./pianoPlayer.js";

test("getPianoSampleUrl monta o caminho do sample", () => {
  assert.equal(getPianoSampleUrl(60, 2), "/audio/piano/C4_v2.wav");
  assert.equal(getPianoSampleUrl(21, 1), "/audio/piano/A0_v1.wav");
});

test("pickPianoLayer escolhe a camada pela velocidade", () => {
  assert.equal(pickPianoLayer(0.2), 1);
  assert.equal(pickPianoLayer(0.54), 1);
  assert.equal(pickPianoLayer(0.55), 2);
  assert.equal(pickPianoLayer(1), 2);
});

test("noteName escreve a nota e a oitava", () => {
  assert.equal(noteName(60), "C4");
  assert.equal(noteName(61), "C#4");
  assert.equal(noteName(70), "A#4");
  assert.equal(noteName(21), "A0");
  assert.equal(noteName(108), "C8");
});

test("nota fora da faixa do piano não tem sample e não busca na rede", async () => {
  const originalFetch = globalThis.fetch;
  let buscou = false;
  globalThis.fetch = () => {
    buscou = true;
    return Promise.reject(new Error("não deveria buscar"));
  };
  try {
    assert.equal(hasPianoSample(20), false);
    assert.equal(hasPianoSample(109), false);
    assert.equal(await loadPianoNote(109), null);
    assert.equal(buscou, false);
  } finally {
    globalThis.fetch = originalFetch;
    clearPianoCache();
  }
});

test("clearPianoCache não lança", () => {
  clearPianoCache();
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `export PATH="$HOME/.local/node/bin:$PATH" && npm test`
Expected: FAIL — `Cannot find module './pianoPlayer.js'`.

- [ ] **Step 3: Implement `src/lib/pianoPlayer.js`**

- `noteName(midi)`: nomes `["C","C#","D","D#","E","F","F#","G","G#","A","A#","B"]`; oitava = `Math.floor(midi / 12) - 1`.
- `pickPianoLayer(velocity)`: `velocity < 0.55 ? 1 : 2`.
- `getPianoSampleUrl(midi, layer)`: `\`${PIANO_SAMPLE_BASE}/${noteName(midi)}_v${layer}.wav\``.
- `hasPianoSample(midi)`: `true` só quando `21 <= midi <= 108` — **não** consulta a rede, é uma faixa.
- `loadPianoNote(midi)`: se a nota estiver fora de `[21, 108]`, devolve `null` **sem tentar a rede**. Busca com `fetch`, decodifica com `decodeAudioData`, guarda no cache (um `Map` de midi → `AudioBuffer`, com a entrada por camada). Falha de rede → `null`, **sem lançar**.
- `playPianoNote(midi, { velocity, when })`: se `loadPianoNote` falhar ou a nota estiver fora da faixa → chama `playSynthNote(midi, { velocity, when })` e devolve. Se tiver sample, agenda um `AudioBufferSourceNode` no `getAudioContext()`.

**`scripts/piano-samples.manifest.json`** — segue o formato do manifesto de tambores, mas indexado por **nota**:

```json
{
  "maxTotalBytes": 12582912,
  "source": "https://github.com/facebookincubator/Meta-open-sound",
  "license": "CC0-1.0",
  "notes": { "A0": { "midi": 21 }, "C1": { "midi": 24 } }
}
```

> **O banco de samples é do Lote 2, não deste lote.** Este lote entrega o **motor** (`pianoPlayer`), que funciona com o sintetizador até os samples existirem. O `scripts/prepare-piano-samples.mjs` fica com a assinatura `preparePianoSamples({ outDir, layers, maxSeconds, sampleRate })` e **é um stub documentado** que baixa o ZIP do Release, extrai, converte com `afconvert` e processa com `scripts/lib/wav.mjs`. A execução real vem no Lote 2, junto com a linha no `docs/LICENCAS.md`.

- [ ] **Step 4: Run test to verify it passes**

Run: `export PATH="$HOME/.local/node/bin:$PATH" && npm test`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/lib/pianoPlayer.js src/lib/pianoPlayer.test.js scripts/piano-samples.manifest.json scripts/prepare-piano-samples.mjs
git commit -m "feat: player de piano com fallback no sintetizador"
```

---

### Task 8: Transporte do padrão (play / wait)

**Files:**
- Create: `src/lib/patternPlayer.js`
- Create: `src/lib/patternPlayer.test.js`
- Modify: `src/lib/pattern.js` (`patternCheckpoints`)
- Modify: `src/lib/pattern.test.js`

**Interfaces:**
- Consumes: `src/lib/pattern.js` (`patternCheckpoints`), `src/lib/patternViews.js` (`patternToEvents`, `stepTimeSeconds`), `src/lib/pianoPlayer.js` (`playPianoNote`), `src/lib/audioContext.js` (`getAudioContext`).
- Produces:
  - `matchCheckpoint(checkpoint: { step, midis }, played: Set<number>): { complete: boolean, missing: number[] }` — `complete` é `true` quando **todas** as alturas de `midis` já foram tocadas desde o início do checkpoint; `missing` lista as que faltam
  - `advanceCheckpoint({ checkpoints, index, played }, midi): { index, played: Set<number>, complete, missing }` — a máquina de estado do modo espera, **em forma pura**. Só conta o toque quando o checkpoint atual está esperando (`index < checkpoints.length`); caso contrário devolve o estado sem mexer em `played`. Quando `complete`, `index` avança e `played` é limpo para o próximo checkpoint.
  - `createPatternTransport({ pattern, bpm, mode, onStep, onCheckpoint, onState, context = null, playNote = playPianoNote }): { start, stop, tick, pressMidi, getState, setBpm, dispose }`
    - `mode`: `"play"` (toca e corre) ou `"wait"` (para no checkpoint)
    - `context`: contexto de áudio injetado (para teste); por padrão usa `getAudioContext()`
    - `playNote`: função de som injetada (para teste); por padrão é `playPianoNote`
    - **`tick()`**: agenda tudo que está dentro da janela de antecedência. **O transporte não cria timer** — quem chama é a tela, com `setInterval(() => transport.tick(), 25)`. É o que torna o transporte testável sem relógio real.
    - `pressMidi(midi)`: chamado quando o aluno toca uma nota — no modo `wait`, soma ao conjunto de alturas tocadas do checkpoint atual e devolve `{ complete, missing }`
    - `getState()`: `{ status, step, bpm, checkpointIndex, pending: number[] }` — `status` é `"idle" | "running" | "paused" | "finished"`, `pending` são as alturas que faltam no checkpoint atual
    - `setBpm(bpm)`: muda a velocidade **sem** reiniciar o padrão e **sem** drift

- [ ] **Step 1: Write the failing test**

`src/lib/patternPlayer.test.js`:

```js
import test from "node:test";
import assert from "node:assert/strict";

import { advanceCheckpoint, createPatternTransport, matchCheckpoint } from "./patternPlayer.js";

const PADRAO = {
  id: "lev-teste",
  title: "Bossa 1",
  level: "intermediario",
  tonic: "C",
  mode: "major",
  timeSignature: "4/4",
  bpm: 120,
  stepsPerBeat: 4,
  bars: 1,
  voices: [
    { hand: "left", notes: [{ step: 0, dur: 4, midi: 48 }] },
    { hand: "right", notes: [{ step: 2, dur: 2, midi: [60, 64, 67] }] },
  ],
  chords: [{ step: 0, dur: 4, symbol: "Cmaj7" }],
};

const CHECKPOINTS = [
  { step: 0, midis: [60, 64, 67] },
  { step: 4, midis: [65] },
];

test("matchCheckpoint só completa quando todas as alturas foram tocadas", () => {
  const cp = { step: 0, midis: [60, 64, 67] };
  assert.equal(matchCheckpoint(cp, new Set()).complete, false);
  assert.equal(matchCheckpoint(cp, new Set([60])).complete, false);
  assert.deepEqual(matchCheckpoint(cp, new Set([60])).missing, [64, 67]);
  assert.equal(matchCheckpoint(cp, new Set([60, 64, 67])).complete, true);
});

test("matchCheckpoint ignora notas que não pedidas", () => {
  const cp = { step: 0, midis: [60, 64] };
  const r = matchCheckpoint(cp, new Set([60, 64, 72, 55]));
  assert.equal(r.complete, true);
  assert.deepEqual(r.missing, []);
});

test("acorde com altura repetida casa uma vez só", () => {
  const cp = { step: 0, midis: [60, 60, 64] };
  const r = matchCheckpoint(cp, new Set([60]));
  assert.deepEqual(r.missing, [64]);
  assert.equal(matchCheckpoint(cp, new Set([60, 64])).complete, true);
});

test("toque antecipado não conta para o checkpoint", () => {
  // index 1 = o transporte está esperando o SEGUNDO checkpoint.
  const antes = { checkpoints: CHECKPOINTS, index: 1, played: new Set() };
  const r = advanceCheckpoint(antes, 60);
  assert.equal(r.played.size, 0);
  assert.equal(r.complete, false);
  assert.equal(r.index, 1);
});

test("toque errado não completa o checkpoint nem avança o índice", () => {
  const r = advanceCheckpoint({ checkpoints: CHECKPOINTS, index: 0, played: new Set() }, 72);
  assert.equal(r.complete, false);
  assert.equal(r.index, 0);
  assert.deepEqual(r.missing, [60, 64, 67]);
});

test("completar o checkpoint avança o índice e limpa as alturas tocadas", () => {
  let estado = { checkpoints: CHECKPOINTS, index: 0, played: new Set() };
  for (const midi of [60, 64, 67]) {
    estado = advanceCheckpoint(estado, midi);
  }
  assert.equal(estado.index, 1);
  assert.equal(estado.played.size, 0);
  assert.deepEqual(estado.missing, [65]);
});

test("tocar todos os checkpoints termina o padrão", () => {
  let estado = { checkpoints: CHECKPOINTS, index: 0, played: new Set() };
  for (const midi of [60, 64, 67, 65]) {
    estado = advanceCheckpoint(estado, midi);
  }
  assert.equal(estado.index, CHECKPOINTS.length);
  assert.equal(estado.complete, true);
});

class FakeContext {
  constructor() {
    this._t = 0;
  }
  get currentTime() {
    return this._t;
  }
  advance(sec) {
    this._t += sec;
  }
  async resume() {}
}

test("o transporte agenda as notas e respeita o BPM", () => {
  const ctx = new FakeContext();
  const tocadas = [];
  const transporte = createPatternTransport({
    pattern: PADRAO,
    bpm: 120,
    mode: "play",
    context: ctx,
    playNote: (midi, opts) => tocadas.push({ midi, when: opts.when }),
  });
  transporte.start();
  transporte.tick();
  assert.ok(tocadas.length > 0);
  assert.equal(transporte.getState().bpm, 120);
});

test("mudar o BPM no meio não reinicia o padrão nem duplica o clique", () => {
  const ctx = new FakeContext();
  const tocadas = [];
  const transporte = createPatternTransport({
    pattern: PADRAO,
    bpm: 120,
    mode: "play",
    context: ctx,
    playNote: (midi, opts) => tocadas.push({ midi, when: opts.when }),
  });
  transporte.start();
  transporte.tick();
  const antes = tocadas.length;
  const passoAntes = transporte.getState().step;

  transporte.setBpm(60);
  ctx.advance(0.5);
  transporte.tick();

  assert.equal(transporte.getState().bpm, 60);
  assert.equal(transporte.getState().step, passoAntes);
  // Nenhum evento antigo é reagendado: só entram os ainda não tocados.
  const repetidos = tocadas.filter((t) => t.when < 0);
  assert.equal(repetidos.length, 0);
  assert.ok(tocadas.length >= antes);
});

test("no modo espera o transporte para no checkpoint", () => {
  const ctx = new FakeContext();
  const transporte = createPatternTransport({
    pattern: PADRAO,
    bpm: 120,
    mode: "wait",
    context: ctx,
    playNote: () => {},
  });
  transporte.start();
  ctx.advance(1);
  transporte.tick();
  const estado = transporte.getState();
  assert.equal(estado.status, "paused");
  assert.ok(estado.pending.length > 0);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `export PATH="$HOME/.local/node/bin:$PATH" && npm test`
Expected: FAIL — `Cannot find module './patternPlayer.js'`.

- [ ] **Step 3: Implement `src/lib/patternPlayer.js`**

- **Antes de tudo, corrija `patternCheckpoints` em `src/lib/pattern.js`.** Hoje, para uma nota sem altura (`midi: []`), a linha `group.midis.push(note.midi[0])` empurra `undefined`, e a ordenação do grupo (`(a, b) => a - b`) vira `NaN` — ordenação indeterminada. Como o transporte do modo espera casa o aluno com `checkpoint.midis`, um `undefined` ali corromperia o casamento. **Correção:** uma nota sem altura **não** entra no `midis` do checkpoint (não há altura para casar), e a ordenação deixa de poder produzir `NaN`. Acrescente o teste correspondente em `src/lib/pattern.test.js`: um padrão com uma nota sem altura e uma com altura **no mesmo passo** produz um checkpoint cujo `midis` contém **só** as alturas com som, ordenado.
- `matchCheckpoint(checkpoint, played)`: `missing` = as alturas de `checkpoint.midis` que **não** estão em `played`; `complete` = `missing.length === 0`.
- `advanceCheckpoint({ checkpoints, index, played }, midi)`:
  - se `index >= checkpoints.length`, o padrão acabou — devolve o estado como está, com `complete: true` e `missing: []`;
  - senão, se `midi` **não** está em `checkpoints[index].midis`, devolve o estado sem mudar `played` (nota errada não conta, não pune);
  - senão, adiciona `midi` a `played` (uma cópia), calcula `matchCheckpoint`, e se `complete`, avança `index` e **zera `played`** para o próximo checkpoint.
- Agendamento: **antecedência de 0,1 s**. `tick()` agenda todo evento cujo `timeSec` caiba entre `agora` e `agora + 0.1`, e avança o ponteiro. Quem chama `tick()` é a tela, com `setInterval(() => transport.tick(), 25)` — o transporte **não** cria timer, o que o torna testável com um contexto falso. O relógio base é `ctx.currentTime`.
- `patternToEvents(pattern, bpm)` dá os eventos; o transporte agenda cada um com `playNote(event.midi, { velocity: event.vel, when: event.timeSec - elapsed })`, enquanto `elapsed < ctx.currentTime - startTime` (evento no passado → toca imediatamente, sem acumular atraso).
- **Modo `play`**: o relógio corre; `onStep(step)` é chamado a cada passo; `onCheckpoint(cp)` a cada checkpoint.
- **Modo `wait`**: ao chegar num checkpoint, o transporte **para** (não agenda nada além do checkpoint) e o estado fica `"paused"` com `pending` = as alturas que faltam. `pressMidi(midi)` chama `advanceCheckpoint`; quando ela devolve `complete`, o transporte retoma de onde parou.
- **Toque antecipado**: `pressMidi` só conta se o transporte está pausado **em** um checkpoint — é `advanceCheckpoint` que garante isso, porque `index` só avança quando o checkpoint fecha. Fora do checkpoint, a nota é ignorada pelo contador — **mas ainda soa**, porque `pressMidi` sempre chama `playNote(midi, { velocity })` com `when = 0`.
- `setBpm(bpm)`: recalcula `secondsPerBeat` e **preserva o tempo já decorrido**. O passo corrente vira a nova âncora: os eventos restantes são recalculados com `stepTimeSeconds(pattern, step, novoBpm)` e reancorados em `ctx.currentTime`. Não há salto de tempo nem clique duplicado — o transporte não reagenda eventos que já tocaram.
- `stop()` e `dispose()` limpam o `setInterval` e as notas agendadas.

- [ ] **Step 4: Run test to verify it passes**

Run: `export PATH="$HOME/.local/node/bin:$PATH" && npm test`
Expected: PASS.

- [ ] **Step 5: Run lint and build**

Run: `export PATH="$HOME/.local/node/bin:$PATH" && npm run lint && npm run build`
Expected: sem erros.

- [ ] **Step 6: Commit**

```bash
git add src/lib/patternPlayer.js src/lib/patternPlayer.test.js
git commit -m "feat: transporte do padrão com modo espera"
```

---

### Task 9: Domínio v4 — `patternId` e `patternProgress`

**Files:**
- Modify: `src/domain.js`
- Modify: `src/lib/storage.js`
- Modify: `src/lib/backup.js`
- Modify: `src/domain.test.js`
- Modify: `src/lib/storage.test.js`
- Modify: `src/lib/backup.test.js`

**Interfaces:**
- Consumes: nada novo.
- Produces:
  - `APP_VERSION = 4`
  - `RoutineItem.patternId: string | null`
  - `PracticeSession.items[].patternId: string | null`
  - `AppState.patternProgress: Record<string, { lastStep: number, timesPlayed: number, completedAt: string | null }>`
  - `createRoutineItem(input)` aceita `input.patternId`
  - `duplicateRoutine(routine)` **preserva** `patternId`
  - `normalizeSessionItem(input)` aceita `input.patternId`
  - `getSessionItems(session)` devolve `patternId` (string ou `null`)
  - `createEmptyState()` devolve `patternProgress: {}`
  - `normalizeState(state)` preenche `patternProgress` quando falta
  - `isValidState(value)` tolera `patternProgress` ausente
  - `migrateState(state)` converte v3 → v4 (cria `patternProgress: {}`)
  - `createBackupPayload(state)` inclui `patternProgress: state.patternProgress ?? {}`

- [ ] **Step 1: Write the failing tests**

Em `src/domain.test.js`, acrescentar:

```js
test("createRoutineItem guarda o patternId quando informado", () => {
  const item = createRoutineItem({ name: "Escala", patternId: "esc-c-maior" });
  assert.equal(item.patternId, "esc-c-maior");
  assert.equal(createRoutineItem({ name: "Escala" }).patternId, null);
});

test("duplicateRoutine preserva o patternId do item", () => {
  const rotina = createRoutine({
    title: "Teste",
    items: [{ name: "Escala", minutes: 5, patternId: "esc-c-maior" }],
  });
  const copia = duplicateRoutine(rotina);
  assert.equal(copia.items[0].patternId, "esc-c-maior");
});

test("getSessionItems devolve o patternId do item", () => {
  const sessao = createPracticeSession({
    items: [{ name: "Escala", seconds: 120, patternId: "esc-c-maior" }],
  });
  assert.equal(getSessionItems(sessao)[0].patternId, "esc-c-maior");
  assert.equal(getSessionItems(createPracticeSession({ items: [{ name: "X", seconds: 5 }] }))[0].patternId, null);
});
```

Em `src/lib/storage.test.js`, acrescentar:

```js
test("estado da versão 3 migra para a 4 com patternProgress vazio", () => {
  const antigo = { ...createEmptyState(), version: 3 };
  delete antigo.patternProgress;
  const migrado = migrateState(antigo);
  assert.equal(migrado.version, 4);
  assert.deepEqual(migrado.patternProgress, {});
});

test("estado sem patternProgress continua válido", () => {
  const estado = createEmptyState();
  delete estado.patternProgress;
  assert.equal(isValidState(estado), true);
});
```

Em `src/lib/backup.test.js`, acrescentar:

```js
test("o backup carrega o patternProgress", () => {
  const estado = createEmptyState();
  estado.patternProgress = { "esc-c-maior": { lastStep: 12, timesPlayed: 3, completedAt: null } };
  const payload = createBackupPayload(estado);
  assert.equal(payload.data.patternProgress["esc-c-maior"].timesPlayed, 3);
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `export PATH="$HOME/.local/node/bin:$PATH" && npm test`
Expected: FAIL — `patternId` e `patternProgress` ainda não existem.

- [ ] **Step 3: Implement the domain changes**

Em `src/domain.js`:
- `APP_VERSION` → `4`.
- `createRoutineItem`: acrescenta `patternId: input.patternId ? String(input.patternId) : null`.
- `duplicateRoutine`: **acrescenta `patternId: item.patternId` à lista explícita** — é o ponto que o spec (§8.5) chama de pegadinha; sem isso o campo some em silêncio.
- `normalizeSessionItem`: acrescenta `patternId: input.patternId ? String(input.patternId) : null` e devolve no objeto.
- `getSessionItems`: acrescenta `patternId: item.patternId ? String(item.patternId) : null` nos dois ramos (itens novos e itens antigos).
- `createEmptyState`: acrescenta `patternProgress: {}`.
- `normalizeState`: acrescenta `patternProgress: normalizePatternProgress(state.patternProgress)` — um normalizador local que garante `Record<string, {lastStep: number, timesPlayed: number, completedAt: string|null}>` e descarta entradas malformadas.
- `isValidState`: **não** passa a exigir `patternProgress` (dados v3 continuam válidos); se o campo existir, valida que é objeto.

Em `src/lib/storage.js`:
- `migrateState`: passa a devolver `normalizeState({ ...state, pieces: state.pieces ?? [], audioTracks: state.audioTracks ?? [], patternProgress: state.patternProgress ?? {} })`.

Em `src/lib/backup.js`:
- `createBackupPayload`: acrescenta `patternProgress: state.patternProgress ?? {}` no objeto `data`.

- [ ] **Step 4: Run tests to verify they pass**

Run: `export PATH="$HOME/.local/node/bin:$PATH" && npm test`
Expected: PASS — e o total de testes sobe de 175.

- [ ] **Step 5: Run lint and build**

Run: `export PATH="$HOME/.local/node/bin:$PATH" && npm run lint && npm run build`
Expected: sem erros.

- [ ] **Step 6: Commit**

```bash
git add src/domain.js src/lib/storage.js src/lib/backup.js src/domain.test.js src/lib/storage.test.js src/lib/backup.test.js
git commit -m "feat: estado v4 com patternId e patternProgress"
```

---

### Task 10: Teclado virtual

**Files:**
- Create: `src/components/PianoKeyboard.jsx`

**Interfaces:**
- Consumes: `src/lib/pianoPlayer.js` (`playPianoNote`).
- Produces:
  - `PianoKeyboard({ startMidi = 48, octaves = 2, highlight = [], pressed = [], onPress, onRelease, className })`
    - `highlight`: array de MIDI a acender (as alturas pendentes do checkpoint)
    - `pressed`: array de MIDI que estão sendo mantidas
    - `onPress(midi)`, `onRelease(midi)`
    - Renderiza **HTML e CSS** (não SVG) — o projeto não usa SVG em nenhum componente

- [ ] **Step 1: Implement the component**

- Fileira de teclas brancas em `flex`, cada uma com `flex-1`; teclas pretas posicionadas em `absolute` sobre as brancas, com `left` calculado pela fração da tônica.
- Áreas de toque: cada tecla branca com `min-height: 96px`; as pretas com 60% da altura da branca.
- `aria-label` em cada tecla com o nome da nota (`"C4"`) e `role="button"`.
- Estado local `active` (notas apertadas) estilizado com `bg-amber-400`; `highlight` estilizado com `ring-2 ring-amber-300`.
- `onPointerDown` → `onPress(midi)`; `onPointerUp`/`onPointerLeave` → `onRelease(midi)`.
- Ao lado, um botão "Tocar" por tecla? **Não** — o toque é pelo teclado virtual mesmo; o som sai pelo `onPress` da tela.

- [ ] **Step 2: Verify build and lint**

Run: `export PATH="$HOME/.local/node/bin:$PATH" && npm run lint && npm run build`
Expected: sem erros.

- [ ] **Step 3: Commit**

```bash
git add src/components/PianoKeyboard.jsx
git commit -m "feat: teclado virtual interativo"
```

---

### Task 11: Notas caindo

**Files:**
- Create: `src/components/FallingNotes.jsx`

**Interfaces:**
- Consumes: `src/lib/patternViews.js` (`patternToFalling`), `src/components/PianoKeyboard.jsx`.
- Produces:
  - `FallingNotes({ pattern, bpm, notes, highlight, onPress, height = 220 })`
    - `notes`: saída de `patternToFalling(pattern, bpm)`
    - Calcula a posição vertical de cada nota por `startMs` e a desenha com `transform: translateY(...)`

- [ ] **Step 1: Implement the component**

- Container `relative overflow-hidden`, com `height` pixels de altura.
- A "linha de ataque" fica no rodapé, imediatamente acima do `PianoKeyboard`.
- Cada nota é um `div` `absolute`, com `left` calculado pela ordem inversa do tempo (as mais próximas da linha de ataque ficam à direita), `width` proporcional à duração e cor por mão: **mão esquerda = `bg-blue-500`**, **mão direita = `bg-amber-500`** (as mesmas cores do grid).
- A nota pendente do checkpoint recebe `outline outline-2 outline-white`.
- `onPointerDown` numa nota dispara `onPress(midi)` — assim dá para tocar também **clicando na nota que está caindo**.
- **Não** usar `requestAnimationFrame` para mover as notas: as notas são posicionadas a partir de `startMs` e o container inteiro é deslocado por `transform` conforme o relógio do transporte avança. Menos código, menos drift.

- [ ] **Step 2: Verify build and lint**

Run: `export PATH="$HOME/.local/node/bin:$PATH" && npm run lint && npm run build`
Expected: sem erros.

- [ ] **Step 3: Commit**

```bash
git add src/components/FallingNotes.jsx
git commit -m "feat: vista de notas caindo"
```

---

### Task 12: Grade rítmica

**Files:**
- Create: `src/components/PatternGrid.jsx`

**Interfaces:**
- Consumes: `src/lib/patternViews.js` (`patternToGrid`).
- Produces:
  - `PatternGrid({ pattern, grid, onPress, highlight })`
    - `grid`: saída de `patternToGrid(pattern)`

- [ ] **Step 1: Implement the component**

- Tabela com `grid-template-columns`: a primeira coluna é o nome da altura (`midi`), as demais são os passos.
- Cada célula é um bloco com a cor da mão: **esquerda = `bg-blue-500`**, **direita = `bg-amber-500`**.
- Alturas com bloco são listadas uma vez, na ordem crescente; as alturas sem bloco não ocupam linha (a grade mostra só o que acontece).
- `onPress` opcional: clicar num bloco toca aquela altura.

- [ ] **Step 2: Verify build and lint**

Run: `export PATH="$HOME/.local/node/bin:$PATH" && npm run lint && npm run build`
Expected: sem erros.

- [ ] **Step 3: Commit**

```bash
git add src/components/PatternGrid.jsx
git commit -m "feat: vista em grade ritmica"
```

---

### Task 13: Spike do VexFlow (decisão do pentagrama)

**Files:**
- Create: `spike/vexflow-spike/` (throwaway — **não** entra no `package.json` do app)

**Interfaces:**
- Consumes: `vexflow@5.0.0` instalado **à parte** (ex.: `npm install --prefix spike/vexflow-spike vexflow@5.0.0`).
- Produces: uma **decisão registrada** — o pentagrama será desenhado por VexFlow (caminho A) ou por HTML/CSS próprio (caminho B).

- [ ] **Step 1: Montar o spike**

Um `index.html` em `spike/vexflow-spike/` que carrega o VexFlow do `node_modules` local e desenha:
1. um **grand staff** de dois pentagramas (clave de sol em cima, clave de fá embaixo);
2. uma **armadura** (Ré maior: 2 sustenidos);
3. **cifres** acima do pentagrama (`Cmaj7`, `Am7`);
4. **3/4 e 4/4** no mesmo desenho;
5. uma nota com **haste para baixo** e uma com **ligadura** atravessando a barra;
6. **as caixas (bounding boxes) de cada nota**, impressas no console — é isso que permite alinhar as notas caindo.

- [ ] **Step 2: Registrar o resultado**

Criar `docs/superpowers/specs/2026-11-10-vexflow-spike-resultado.md` com: o que renderizou, o que quebrou, o **critério de decisão** (§12, item 10 do spec) e a **decisão**: caminho A (VexFlow) ou caminho B (HTML/CSS próprio). Registrar também o tamanho do bundle do VexFlow com a fonte Bravura inclusa.

- [ ] **Step 3: Decidir o caminho do pentagrama**

- **Caminho A (VexFlow)** — usado se o spike renderizou os 6 itens e a caixa de cada nota é extraível (`note.getBoundingBox()`).
- **Caminho B (HTML/CSS próprio)** — usado se qualquer item falhar. Nesse caso, o `ScoreView` é escrito com `div`s: as linhas do pentagrama com `repeating-linear-gradient`, as cabeças de nota como `div`s rotacionados, e as hastes como `div`s finos. O `ScoreView` recebe **a mesma assinatura** nos dois caminhos — o resto do app não muda.

- [ ] **Step 4: Limpar o spike**

`spike/` **não** é versionado (adicionar ao `.gitignore`). O `package.json` do app fica sem `vexflow` até a Task 14.

- [ ] **Step 5: Commit**

```bash
git add .gitignore docs/superpowers/specs/2026-11-10-vexflow-spike-resultado.md
git commit -m "docs: resultado do spike do pentagrama"
```

---

### Task 14: Componente do pentagrama

**Files:**
- Modify: `package.json` (dependência `vexflow: "^5.0.0"` — **só** no caminho A)
- Create: `src/components/ScoreView.jsx`

**Interfaces:**
- Consumes: `src/lib/patternViews.js` (`patternToStaff`), `src/lib/keys.js` (`formatKey`), `src/lib/pattern.js` (`patternSwings`).
- Produces:
  - `ScoreView({ pattern, staff, highlight = [] })`
    - `staff`: saída de `patternToStaff(pattern)`
    - `highlight`: array de MIDI a acender
    - Quando `patternSwings(pattern)` é `true`, o pentagrama exibe a marcação **"Swing"** acima do primeiro compasso — a grade continua reta, como na notação real.

- [ ] **Step 1: Install the dependency (caminho A)**

Run: `export PATH="$HOME/.local/node/bin:$PATH" && npm install vexflow@^5.0.0`
Expected: `package.json` e `package-lock.json` com `vexflow` em `dependencies`.

> O spike (`docs/superpowers/specs/2026-11-10-vexflow-spike-resultado.md`) decidiu pelo **caminho A** e mediu o custo: `vexflow/bravura` traz **+719 kB brutos / +388 kB gzip**. A mitigação é usar **`vexflow/core`** (**327 kB / 90 kB gzip**) mais a fonte **Bravura em `.woff2`** (241 kB) servida de `public/`. Se a importação com `bravura` for mais simples e o bundle aceitável, use-a — mas **meça o resultado** e reporte o número.
>
> **Acrescente também uma linha no `docs/LICENCAS.md`** para o VexFlow (MIT, com a fonte Bravura) — é uma regra do projeto: nenhuma fonte de terceiros entra sem linha na tabela.

> No caminho B, este passo é **pulado** e o `ScoreView` é escrito com HTML/CSS.

- [ ] **Step 2: Implement the component**

- **Caminho A**: instanciar o `Renderer` do VexFlow sobre um `div` e desenhar duas `Stave`s (com `bravura` como fonte). Iterar as vozes: `left` no pentagrama de baixo (clave de fá), `right` no de cima (clave de sol). As cifres de `staff.chords` viram `Annotation` com texto do símbolo. O `highlight` acende a nota correspondente.
- **Caminho B**: as cinco linhas de cada pentagrama com `repeating-linear-gradient`; a cabeça da nota é um `div` de 13×10 px com `border-radius: 50%` e `transform: rotate(-18deg)`, posicionada por índice de altura relativa à clave; a haste é um `div` de 1,5 px. A afinação da clave (sol ou fá) vem de `staff.staves[].hand`.
- Nos dois caminhos, a assinatura é idêntica e a tela (Task 15) não muda.

**Quatro armadilhas do VexFlow 5 que o spike descobriu — as evite:**

1. **A fonte Bravura carrega de forma assíncrona.** Desenhar antes de `document.fonts.ready` sai com glifos de fallback no primeiro quadro. O componente tem de **esperar a fonte** antes de desenhar (e redesenhar quando ela chegar).
2. **A clave só pode ser dada na criação da nota** — não existe `setClef()`. Crie a nota já com a clave do pentagrama em que ela vai.
3. **O VexFlow 5 tirou o `Formatter.draw()`** — desenhe chamando `stave.draw()` e `note.draw()`.
4. **`note.getBoundingBox()` inclui os modificadores** (a cifra). Para alinhar a cabeça da nota com as notas caindo, use **`note.noteHeads[0].getBoundingBox()`**.

**E uma conversão que é sua:** `patternToStaff()` devolve `dur` em **passos**, e o VexFlow quer uma **duração** e um **ticks**. A conversão `dur` → duração notada é sua (passos → semicolcheias → o valor do VexFlow, respeitando `stepsPerBeat`).

- [ ] **Step 3: Verify build and lint**

Run: `export PATH="$HOME/.local/node/bin:$PATH" && npm run lint && npm run build`
Expected: sem erros. **Meça o bundle** (`npm run build` mostra o tamanho) e reporte o quanto o pentagrama acrescentou. O plano apontava um teto de **+400 kB**: se o caminho com `bravura` estourar, migre para `vexflow/core` + Bravura em `.woff2` servida de `public/`.

- [ ] **Step 4: Commit**

```bash
git add package.json package-lock.json src/components/ScoreView.jsx
git commit -m "feat: pentagrama do padrão"
```

---

### Task 15: Tela de partitura

**Files:**
- Create: `src/screens/PartituraScreen.jsx`
- Modify: `src/App.jsx`

**Interfaces:**
- Consumes: `src/lib/patternPlayer.js` (`createPatternTransport`), `src/lib/patternViews.js`, `src/lib/pianoPlayer.js` (`playPianoNote`), `src/components/*` (Task 10–14), `src/components/ui.jsx` (`PageHeader`, `Badge`, `Button`, `Card`).
- Produces:
  - `PartituraScreen({ pattern, onBack, onFinish })`
    - `pattern`: o `Pattern` **pronto**, recebido por prop. A tela **não** busca por id — o `App.jsx` faz o lookup e passa o objeto. (O lookup por id, via `getPattern`, só existe a partir da Task 16.)
    - `onFinish({ patternId, seconds })`: devolve o tempo praticado quando o aluno sai

- [ ] **Step 1: Implement the screen**

Estrutura (a mesma do mockup aprovado):

```
PageHeader  eyebrow="Partitura"  title={pattern.title}  subtitle={...}
            action={<Badge tone="amber">{nível}</Badge>}
Abas        "Pentagrama" | "Notas caindo" | "Grade"
Corpo       <ScoreView/>  |  <FallingNotes/>  |  <PatternGrid/>
Rodapé      checkpoints concluídos + contador + botão "Repetir"
```

- Transporte: `createPatternTransport({ pattern, bpm: pattern.bpm, mode, onStep, onCheckpoint, onState })` guardado em uma `useRef`; criado no `useEffect` e destruído no cleanup (`dispose()`). A tela é quem cria o timer: `const timer = setInterval(() => transport.tick(), 25);` e `clearInterval(timer)` no cleanup.
- Aba inicial: **"Notas caindo"** (é a vista que faz o aluno tocar junto).
- Modo: alternável entre `"play"` (só ouvir) e `"wait"` (espera). O padrão é `"wait"`.
- Ao apertar uma tecla do `PianoKeyboard`: `onPress(midi)` → `transport.pressMidi(midi)` (que já toca o som) e, no modo `wait`, o resultado decide se o checkpoint fecha.
- O rodapé mostra os checkpoints concluídos (o nome da altura, ou o símbolo da cifra) e o contador `concluídos / total`.
- Botão "Repetir" reinicia o transporte do começo.
- Ao sair (botão voltar), chamar `onFinish({ patternId: pattern.id, seconds })` com o tempo decorrido.

- [ ] **Step 2: Wire the screen into App.jsx**

Em `src/App.jsx`:
- `SCREEN_TO_TAB`: acrescentar `partitura: "biblioteca"`.
- Estado novo: `const [viewingPattern, setViewingPattern] = useState(null);`
- `navigate`: acrescentar `if (nextScreen !== "partitura") setViewingPattern(null);`
- `renderScreen`: acrescentar o caso:

```jsx
case "partitura":
  return viewingPattern ? (
    <PartituraScreen
      key={viewingPattern.id}
      pattern={viewingPattern}
      onBack={closePattern}
      onFinish={handlePatternFinish}
    />
  ) : null;
```

- `closePattern` volta para `biblioteca`; `handlePatternFinish` grava `patternProgress` no estado (último passo, vezes tocado, concluído) e, se a tela veio de uma sessão, soma o tempo.

- [ ] **Step 3: Verify build and lint**

Run: `export PATH="$HOME/.local/node/bin:$PATH" && npm run lint && npm run build`
Expected: sem erros.

- [ ] **Step 4: Test the screen by hand**

Abrir `npm run dev`, entrar na tela de partitura com um padrão de teste e conferir, com os olhos:
1. o modo espera **para** no checkpoint e só continua quando a nota certa é tocada;
2. um acorde exige **todas** as alturas (as pendentes ficam acesas no teclado);
3. nota errada **não pune** — soa e o checkpoint repete;
4. trocar de aba **não** reinicia o progresso nem o áudio;
5. o rodapé conta os checkpoints.

- [ ] **Step 5: Commit**

```bash
git add src/screens/PartituraScreen.jsx src/App.jsx
git commit -m "feat: tela de partitura tocavel"
```

---

### Task 16: Piloto — 1 levada + 1 escala no app

**Files:**
- Create: `src/data/patterns/piloto.js`
- Create: `src/data/patterns/index.js`
- Create: `src/data/patterns/patterns.test.js`
- Modify: `src/data/levadaCatalog.js` (campo `patternId` em 2 levadas)
- Modify: `src/data/exerciseCatalog.js` (campo `patternId` em 1 exercício)
- Modify: `src/screens/LibraryScreen.jsx` (item "Partituras")
- Modify: `src/screens/LevadaPracticeScreen.jsx` (botão "Ver partitura tocável")
- Modify: `src/App.jsx` (abre a tela a partir da levada)

**Interfaces:**
- Consumes: `src/data/patternBuilders.js` (Task 4), `src/lib/pattern.js` (Task 1).
- Produces:
  - `PATTERN_CATALOG: Pattern[]` — exportado por `src/data/patterns/index.js`
  - `getPattern(id: string): Pattern | undefined`
  - `PATTERN_FAMILIES: Array<{ id, label }>` — `["escalas","arpejos","levadas","progressoes","leitura"]`

- [ ] **Step 1: Write the failing test**

`src/data/patterns/patterns.test.js`:

```js
import test from "node:test";
import assert from "node:assert/strict";

import { PATTERN_CATALOG, getPattern } from "./index.js";
import { LEVADA_CATALOG } from "../levadaCatalog.js";
import { EXERCISE_CATALOG } from "../exerciseCatalog.js";

test("o catálogo de padrões tem ids únicos", () => {
  const ids = PATTERN_CATALOG.map((p) => p.id);
  assert.equal(new Set(ids).size, ids.length);
});

test("todo patternId do catálogo de levadas existe no catálogo de padrões", () => {
  for (const levada of LEVADA_CATALOG) {
    if (!levada.patternId) continue;
    assert.ok(getPattern(levada.patternId), `levada ${levada.id} aponta para ${levada.patternId}`);
  }
});

test("todo patternId do catálogo de exercícios existe no catálogo de padrões", () => {
  for (const exercicio of EXERCISE_CATALOG) {
    if (!exercicio.patternId) continue;
    assert.ok(getPattern(exercicio.patternId));
  }
});

test("o piloto tem uma levada e uma escala", () => {
  assert.ok(PATTERN_CATALOG.length >= 2);
  assert.ok(PATTERN_CATALOG.some((p) => p.id.startsWith("esc-")));
  assert.ok(PATTERN_CATALOG.some((p) => p.id.startsWith("lev-")));
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `export PATH="$HOME/.local/node/bin:$PATH" && npm test`
Expected: FAIL — `./index.js` não existe.

- [ ] **Step 3: Implement the pilot catalog**

`src/data/patterns/piloto.js` monta **dois** padrões com os construtores da Task 4:
- `esc-c-maior` — escala maior em Dó, 2 oitavas, mão direita, `shape: "asc"`;
- `lev-bossa-1` — levada bossa 1, 1 compasso, com baixo na fundamental e quinta e acorde no contratempo.

`src/data/patterns/index.js` reexporta `PATTERN_CATALOG` (mais os arquivos das famílias, que ainda não existem — o Lote 2 os cria) e exporta `getPattern(id)` e `PATTERN_FAMILIES`.

- [ ] **Step 4: Link the pilot into the catalogs**

- `src/data/levadaCatalog.js`: acrescentar `patternId: "lev-bossa-1"` em **duas** levadas — a `levada-01` ("Pulsos de semínima") e a que for de bossa. Escolha a levada de bossa pelo campo `style` do catálogo.
- `src/data/exerciseCatalog.js`: acrescentar `patternId: "esc-c-maior"` no exercício de escala maior (`tec-escala-maior`).
- `src/screens/LibraryScreen.jsx`: acrescentar ao `LIBRARY_ITEMS` o item `{ id: "partituras", title: "Partituras", description: "Exercícios, levadas e progressões em partitura tocável.", icon: FileText, phase: "Fase 3.5" }`.
- `src/screens/LevadaPracticeScreen.jsx`: acrescentar o botão "Ver partitura tocável", que só aparece quando `levada.patternId` existe. A tela precisa de uma prop nova `onOpenPattern(patternId)`.
- `src/App.jsx`:
  - importa `getPattern` e `PATTERN_FAMILIES` de `src/data/patterns/index.js`;
  - o caso `partituras` renderiza a **lista de padrões por família**: para cada família de `PATTERN_FAMILIES`, uma seção com os padrões cujo `tags` incluam o id da família. Cada linha é um botão que abre a tela de partitura;
  - `onOpenPattern(patternId)` faz `setViewingPattern(getPattern(patternId))` e `setScreen("partitura")` — o mesmo caminho do botão da levada;
  - se `getPattern` devolver `undefined`, a tela não abre (nada de quebrar).

- [ ] **Step 5: Run tests to verify they pass**

Run: `export PATH="$HOME/.local/node/bin:$PATH" && npm test`
Expected: PASS.

- [ ] **Step 6: Verify build and lint, and test by hand**

Run: `export PATH="$HOME/.local/node/bin:$PATH" && npm run lint && npm run build`
Expected: sem erros.

À mão: abrir Biblioteca → Partituras → a escala; tocar no modo espera; ver a levada de bossa pelo botão na tela da levada.

- [ ] **Step 7: Commit**

```bash
git add src/data/patterns/ src/data/levadaCatalog.js src/data/exerciseCatalog.js src/screens/LibraryScreen.jsx src/screens/LevadaPracticeScreen.jsx src/App.jsx
git commit -m "feat: piloto com uma levada e uma escala tocaveis"
```

---

## O que este plano **não** faz (e fica para os próximos planos)

| Item | Onde fica |
|---|---|
| As 30 levadas com `patternId` (Lote 2) | `docs/superpowers/plans/2026-11-…-lote-2-conteudo.md` |
| O banco de samples de piano de verdade (Meta Piano CC0) | Lote 2, com a linha no `docs/LICENCAS.md` |
| **Reconciliar a grafia do nome do arquivo** — `noteName` é **sustenido apenas** (`A#4`, `C#4`), convenção travada pelo teste da Task 7; o banco Meta Piano nomeia os arquivos pela altura com **bemol** (`Bb4`). O script de preparo do Lote 2 **tem de renomear** os arquivos para `{noteName}_v{layer}.wav` e gerar as **duas camadas** por nota (o banco tem 4 camadas de velocity, não 2). | Lote 2, dentro de `scripts/prepare-piano-samples.mjs` |
| **Pré-carregar as amostras do padrão** — `playPianoNote` é síncrono: sem amostra em cache ele toca o sintetizador e busca a amostra em segundo plano. Para que a **primeira** ocorrência de cada altura use a amostra real, a tela de partitura precisa **pré-carregar** as alturas do padrão antes de começar. | Lote 2 (o banco só existe a partir de lá) |
| A tela de Aulas e as 12 trilhas (Lote 3) | Lote 3 |
| Rotinas inteligentes apontando para padrões (Lote 4) | Lote 4 |
| Partituras de repertório (Lote 5) | Lote 5 |
| Notação fina — ligadura, tupla, articulação (Lote 6) | Lote 6 |
| ABC como segunda via de autoria | Lote 6 |
