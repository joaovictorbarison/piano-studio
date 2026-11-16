# Piloto — exercícios e levadas como partitura tocável (implementação)

> **For agentic workers:** REQUIRED SUB-SKILL: use `subagent-driven-development`
> (or `executing-plans` if the owner chooses inline execution). Steps use
> checkbox (`- [ ]`) syntax for tracking.

**Goal:** Levar o piloto aprovado pelo dono (16/11/2026) a funcionar: os 6
exercícios e as 6 levadas do piloto passam a mostrar uma partitura curta
(VexFlow) com exemplo sonoro ("Ouvir exemplo") **inline** no detalhe da
rotina, sem navegar e sem tocar em MIDI/teclado.

**Architecture:** cinco `Pattern`s novos, escritos à mão em `src/data/patterns/tecnica.js`
(em Dó, 4 compassos, `stepsPerBeat: 4`, mão direita — mão esquerda para o
Alberti), registrados no catálogo de padrões sob uma nova família
`tecnica`. O exercício do catálogo passa a apontar para o padrão pelo
campo `patternId`. Um componente novo (`src/components/ExerciseScore.jsx`)
resolve o padrão a partir do `patternId`, desenha a partitura com o
`ScoreView` já existente e toca o exemplo com `createPatternTransport`
(mode `play`). O detalhe da rotina (`RoutineDetailScreen`) renderiza o
componente dentro do card de cada item que tenha `patternId` — exercício
via `item.exerciseId → EXERCISE_CATALOG`, levada via `item.levadaId →
getLevada().patternId`.

**Tech Stack:** React 19, VexFlow 5 (já em uso), Web Audio (via
`src/lib/patternPlayer.js`), Vitest/node:test. **Nenhuma dependência
nova.** Fora de escopo: `SessionScreen`, `PartituraScreen`,
`PianoKeyboard`, `FallingNotes`, motor de partitura, `APP_VERSION`,
migrações de estado, modo "esperar" no widget.

**Spec:** `docs/superpowers/specs/2026-11-16-exercicios-partitura-pilto-design.md`

---

## File map

| Arquivo | Ação | Responsabilidade |
|---|---|---|
| `src/data/patterns/tecnica.js` | criar | Os 5 `Pattern`s de técnica (dado puro) |
| `src/data/patterns/index.js` | modificar | Importa e espalha `TECNICA_PATTERNS`; adiciona família `tecnica` |
| `src/data/patterns/patterns.test.js` | modificar | Teste do piloto de 6 exercícios |
| `src/data/exerciseCatalog.js` | modificar | `patternId` nos 5 exercícios (tec-escala-maior já tem) |
| `src/components/ExerciseScore.jsx` | criar | Partitura inline + botão Ouvir/Parar |
| `src/screens/RoutineDetailScreen.jsx` | modificar | Renderiza `ExerciseScore` por item com `patternId` |
| `docs/DIARIO.md` | modificar | Entrada de entrega (padrão do projeto) |

**Não tocar:** `PartituraScreen.jsx`, `PianoKeyboard.jsx`,
`FallingNotes.jsx`, `src/lib/pattern.js`, `ScoreView.jsx`,
`APP_VERSION`, estado/migração, rotas.

## Convenções travadas

- **Id do padrão = id do exercício** para os 5 novos (`tec-arpejo`, …).
  Único, estável, e a busca no catálogo fica óbvia.
- Família nova `tecnica` com `label: "Técnica"` em `PATTERN_FAMILIES` —
  é o que faz a seção aparecer em "Partituras". Tags: `["tecnica"]`.
- Todos em Dó, `timeSignature: "4/4"`, `stepsPerBeat: 4`, `bars: 4`,
  `swing: 0`, `bpm: 80`, `tonic: "C"`, `mode: "major"`,
  `level: "intermediario"` (a spec pediu "no mínimo intermediário").
- MIDI de referência (C4 = 60): 48 C3, 52 E3, 55 G3, 41 F2, 45 A2, 43 G2,
  47 B2, 50 D3, 60 C4, 64 E4, 65 F4, 67 G4, 69 A4, 71 B4, 72 C5, 74 D5,
  76 E5, 79 G5, 83 B5, 84 C6.
- Símbolos de acorde (`chords`) em todos: ajudam o aluno a ler e o
  `ScoreView` já os desenha (`ChordSymbol`).

---

### Task 1: os 5 Patterns de técnica + família no catálogo

- [ ] **Step 1: escrever o arquivo `src/data/patterns/tecnica.js`** com o
  conteúdo exato abaixo:

```js
/**
 * Padrões de técnica do piloto (exercícios → partitura tocável).
 *
 * Cada um espelha um exercício do catálogo: o aluno abre a rotina, vê o
 * que o exercício pede em 4 compassos e ouve o exemplo com o sintetizador
 * do app. Tudo em Dó maior, andamento 80 — depois o exemplo pode nascer
 * em outras tonalidades.
 *
 * Dados puros: nenhuma função toca som nem desenha.
 */

/** Campos comuns a todos: 4/4, semicolcheia, 4 compassos, Dó maior. */
const BASE = {
  timeSignature: "4/4",
  stepsPerBeat: 4,
  bars: 4,
  swing: 0,
  bpm: 80,
  tonic: "C",
  mode: "major",
  level: "intermediario",
  grooveId: null,
  tags: ["tecnica"],
};

const ARPEJO_TRIADE = {
  ...BASE,
  id: "tec-arpejo",
  title: "Arpejo de tríade (Dó maior)",
  description:
    "Tônica, terça e quinta, subindo duas oitavas e voltando, em semínimas.",
  voices: [
    {
      hand: "right",
      notes: [
        { step: 0, dur: 4, midi: [60], vel: 0.8, accent: true },
        { step: 4, dur: 4, midi: [64], vel: 0.8 },
        { step: 8, dur: 4, midi: [67], vel: 0.8 },
        { step: 12, dur: 4, midi: [72], vel: 0.8 },
        { step: 16, dur: 4, midi: [76], vel: 0.8, accent: true },
        { step: 20, dur: 4, midi: [79], vel: 0.8 },
        { step: 24, dur: 4, midi: [84], vel: 0.8 },
        { step: 28, dur: 4, midi: [79], vel: 0.8 },
        { step: 32, dur: 4, midi: [76], vel: 0.8, accent: true },
        { step: 36, dur: 4, midi: [72], vel: 0.8 },
        { step: 40, dur: 4, midi: [67], vel: 0.8 },
        { step: 44, dur: 4, midi: [64], vel: 0.8 },
        { step: 48, dur: 16, midi: [60], vel: 0.9, accent: true },
      ],
    },
  ],
  chords: [{ step: 0, dur: 64, symbol: "C" }],
};

const ACORDES_QUEBRADOS = {
  ...BASE,
  id: "tec-acordes-quebrados",
  title: "Acordes quebrados (I–IV–V–I)",
  description:
    "A tríade tocada nota a nota em colcheias: mão em arco, polegar leve.",
  voices: [
    {
      hand: "right",
      notes: [
        // I (C): Dó Mi Sol Mi Sol Mi
        { step: 0, dur: 2, midi: [60], vel: 0.8, accent: true },
        { step: 2, dur: 2, midi: [64], vel: 0.7 },
        { step: 4, dur: 2, midi: [67], vel: 0.7 },
        { step: 6, dur: 2, midi: [64], vel: 0.7 },
        { step: 8, dur: 2, midi: [67], vel: 0.7 },
        { step: 10, dur: 2, midi: [64], vel: 0.7 },
        // IV (F): Fá Lá Dó Lá Dó Lá
        { step: 16, dur: 2, midi: [65], vel: 0.8, accent: true },
        { step: 18, dur: 2, midi: [69], vel: 0.7 },
        { step: 20, dur: 2, midi: [72], vel: 0.7 },
        { step: 22, dur: 2, midi: [69], vel: 0.7 },
        { step: 24, dur: 2, midi: [72], vel: 0.7 },
        { step: 26, dur: 2, midi: [69], vel: 0.7 },
        // V (G): Sol Si Ré Si Ré Si
        { step: 32, dur: 2, midi: [67], vel: 0.8, accent: true },
        { step: 34, dur: 2, midi: [71], vel: 0.7 },
        { step: 36, dur: 2, midi: [74], vel: 0.7 },
        { step: 38, dur: 2, midi: [71], vel: 0.7 },
        { step: 40, dur: 2, midi: [74], vel: 0.7 },
        { step: 42, dur: 2, midi: [71], vel: 0.7 },
        // I: acorde final em bloco
        { step: 48, dur: 12, midi: [60, 64, 67], vel: 0.9, accent: true },
      ],
    },
  ],
  chords: [
    { step: 0, dur: 16, symbol: "C" },
    { step: 16, dur: 16, symbol: "F" },
    { step: 32, dur: 16, symbol: "G" },
    { step: 48, dur: 16, symbol: "C" },
  ],
};

const DEDILHADO_TRIADES = {
  ...BASE,
  id: "tec-dedilhado-triades",
  title: "Dedilhado de tríades (1–3–5)",
  description:
    "Dedo 1, 3 e 5 em tríades maiores: mão em arco, sem esforço.",
  voices: [
    {
      hand: "right",
      notes: [
        { step: 0, dur: 4, midi: [60], vel: 0.8, accent: true },
        { step: 4, dur: 4, midi: [64], vel: 0.8 },
        { step: 8, dur: 4, midi: [67], vel: 0.8 },
        { step: 16, dur: 4, midi: [65], vel: 0.8, accent: true },
        { step: 20, dur: 4, midi: [69], vel: 0.8 },
        { step: 24, dur: 4, midi: [72], vel: 0.8 },
        { step: 32, dur: 4, midi: [67], vel: 0.8, accent: true },
        { step: 36, dur: 4, midi: [71], vel: 0.8 },
        { step: 40, dur: 4, midi: [74], vel: 0.8 },
        { step: 48, dur: 16, midi: [60, 64, 67], vel: 0.9, accent: true },
      ],
    },
  ],
  chords: [
    { step: 0, dur: 16, symbol: "C" },
    { step: 16, dur: 16, symbol: "F" },
    { step: 32, dur: 16, symbol: "G" },
    { step: 48, dur: 16, symbol: "C" },
  ],
};

const BAIXO_ALBERTI = {
  ...BASE,
  id: "tec-baixo-alberti",
  title: "Baixo de Alberti (raiz–quinta–terça–quinta)",
  description:
    "O acompanhamento clássico: baixo, quinta, terça, quinta — na mão esquerda.",
  voices: [
    {
      hand: "left",
      notes: [
        // I (C): Dó Sol Mi Sol ×2
        { step: 0, dur: 2, midi: [48], vel: 0.8, accent: true },
        { step: 2, dur: 2, midi: [55], vel: 0.6 },
        { step: 4, dur: 2, midi: [52], vel: 0.6 },
        { step: 6, dur: 2, midi: [55], vel: 0.6 },
        { step: 8, dur: 2, midi: [48], vel: 0.7 },
        { step: 10, dur: 2, midi: [55], vel: 0.6 },
        { step: 12, dur: 2, midi: [52], vel: 0.6 },
        { step: 14, dur: 2, midi: [55], vel: 0.6 },
        // I (C) de novo
        { step: 16, dur: 2, midi: [48], vel: 0.8, accent: true },
        { step: 18, dur: 2, midi: [55], vel: 0.6 },
        { step: 20, dur: 2, midi: [52], vel: 0.6 },
        { step: 22, dur: 2, midi: [55], vel: 0.6 },
        { step: 24, dur: 2, midi: [48], vel: 0.7 },
        { step: 26, dur: 2, midi: [55], vel: 0.6 },
        { step: 28, dur: 2, midi: [52], vel: 0.6 },
        { step: 30, dur: 2, midi: [55], vel: 0.6 },
        // IV (F): Fá Dó Lá Dó ×2
        { step: 32, dur: 2, midi: [41], vel: 0.8, accent: true },
        { step: 34, dur: 2, midi: [48], vel: 0.6 },
        { step: 36, dur: 2, midi: [45], vel: 0.6 },
        { step: 38, dur: 2, midi: [48], vel: 0.6 },
        { step: 40, dur: 2, midi: [41], vel: 0.7 },
        { step: 42, dur: 2, midi: [48], vel: 0.6 },
        { step: 44, dur: 2, midi: [45], vel: 0.6 },
        { step: 46, dur: 2, midi: [48], vel: 0.6 },
        // V (G): Sol Ré Si Ré ×2
        { step: 48, dur: 2, midi: [43], vel: 0.8, accent: true },
        { step: 50, dur: 2, midi: [50], vel: 0.6 },
        { step: 52, dur: 2, midi: [47], vel: 0.6 },
        { step: 54, dur: 2, midi: [50], vel: 0.6 },
        { step: 56, dur: 2, midi: [43], vel: 0.7 },
        { step: 58, dur: 2, midi: [50], vel: 0.6 },
        { step: 60, dur: 2, midi: [47], vel: 0.6 },
        { step: 62, dur: 2, midi: [50], vel: 0.6 },
      ],
    },
  ],
  chords: [
    { step: 0, dur: 16, symbol: "C" },
    { step: 16, dur: 16, symbol: "C" },
    { step: 32, dur: 16, symbol: "F" },
    { step: 48, dur: 16, symbol: "G" },
  ],
};

const ARPEJO_SETIMA = {
  ...BASE,
  id: "tec-arpejo-setima",
  title: "Arpejo de sétima maior (Cmaj7)",
  description:
    "Tônica, terça, quinta e sétima maior, subindo e voltando em semínimas.",
  voices: [
    {
      hand: "right",
      notes: [
        { step: 0, dur: 4, midi: [60], vel: 0.8, accent: true },
        { step: 4, dur: 4, midi: [64], vel: 0.8 },
        { step: 8, dur: 4, midi: [67], vel: 0.8 },
        { step: 12, dur: 4, midi: [71], vel: 0.8 },
        { step: 16, dur: 4, midi: [72], vel: 0.8, accent: true },
        { step: 20, dur: 4, midi: [76], vel: 0.8 },
        { step: 24, dur: 4, midi: [79], vel: 0.8 },
        { step: 28, dur: 4, midi: [83], vel: 0.8 },
        { step: 32, dur: 4, midi: [79], vel: 0.8, accent: true },
        { step: 36, dur: 4, midi: [76], vel: 0.8 },
        { step: 40, dur: 4, midi: [72], vel: 0.8 },
        { step: 44, dur: 4, midi: [67], vel: 0.8 },
        { step: 48, dur: 16, midi: [60], vel: 0.9, accent: true },
      ],
    },
  ],
  chords: [{ step: 0, dur: 64, symbol: "Cmaj7" }],
};

/**
 * Os cinco padrões de técnica, prontos para o catálogo.
 *
 * @type {Array<import("../../lib/pattern.js").Pattern>}
 */
export const TECNICA_PATTERNS = [
  ARPEJO_TRIADE,
  ACORDES_QUEBRADOS,
  DEDILHADO_TRIADES,
  BAIXO_ALBERTI,
  ARPEJO_SETIMA,
];
```

- [ ] **Step 2: registrar no catálogo** — `src/data/patterns/index.js`:

```js
import { PILOTO_PATTERNS } from "./piloto.js";
import { TECNICA_PATTERNS } from "./tecnica.js";
// … demais imports sem mudança

export const PATTERN_CATALOG = [
  ...PILOTO_PATTERNS,
  ...TECNICA_PATTERNS,
  // … resto igual
];

export const PATTERN_FAMILIES = [
  // …como está, e acrescentar:
  { id: "tecnica", label: "Técnica" },
];
```

(Ordem da família: depois de `arpejos` fica bem — a lista é a ordem de
exibição da tela "Partituras". Inserir entre `{ id: "arpejos", … }` e
`{ id: "levadas", … }`.)

- [ ] **Step 3: teste que trava o piloto** — acrescentar em
  `src/data/patterns/patterns.test.js`:

```js
test("o piloto de exercícios tem as seis partituras tocáveis", () => {
  const exercicios = [
    "tec-escala-maior",
    "tec-arpejo",
    "tec-dedilhado-triades",
    "tec-acordes-quebrados",
    "tec-baixo-alberti",
    "tec-arpejo-setima",
  ];

  for (const id of exercicios) {
    assert.ok(getPattern(id === "tec-escala-maior" ? "esc-c-maior" : id));
  }
});
```

- [ ] **Step 4: rodar testes**

Run: `npm test 2>&1 | grep -E "^ℹ (tests|pass|fail)"`
Expected: `fail 0`, `tests` = 363 (362 + 1 novo).

- [ ] **Step 5: commit**

```bash
git add src/data/patterns/tecnica.js src/data/patterns/index.js src/data/patterns/patterns.test.js
git commit -m "feat(motor): cinco patterns de técnica do piloto (arpejo, quebrados, dedilhado, Alberti, sétima)"
```

---

### Task 2: `patternId` nos 5 exercícios do catálogo

- [ ] **Step 1: editar `src/data/exerciseCatalog.js`** — acrescentar
  `patternId` a cada um (mesmo texto do `guidance`, `minutes` etc.
  intactos):

| Exercício | Linha de mudança |
|---|---|
| `tec-arpejo` | adiciona `patternId: "tec-arpejo",` |
| `tec-acordes-quebrados` | adiciona `patternId: "tec-acordes-quebrados",` |
| `tec-dedilhado-triades` | adiciona `patternId: "tec-dedilhado-triades",` |
| `tec-arpejo-setima` | adiciona `patternId: "tec-arpejo-setima",` |
| `tec-baixo-alberti` | adiciona `patternId: "tec-baixo-alberti",` |

(`tec-escala-maior` já aponta para `esc-c-maior` — não mexer.)

- [ ] **Step 2: rodar testes** (o teste existente
  `"todo patternId do catálogo de exercícios existe no catálogo de padrões"`
  passa a cobrir os 5 novos):

Run: `npm test 2>&1 | grep -E "^ℹ (tests|pass|fail)"` → `fail 0`.

- [ ] **Step 3: commit**

```bash
git add src/data/exerciseCatalog.js
git commit -m "feat(exercícios): liga os cinco exercícios do piloto às partituras"
```

---

### Task 3: componente `ExerciseScore`

- [ ] **Step 1: criar `src/components/ExerciseScore.jsx`** com o conteúdo
  exato abaixo:

```jsx
/**
 * Partitura inline do exercício/levada (Piloto — partituras tocáveis).
 *
 * Mostra a partitura curta do item (VexFlow) e um botão "Ouvir exemplo" /
 * "Parar" ao lado. O aluno não navega para outra tela: o exemplo está no
 * próprio card, onde o exercício vive.
 *
 * Quem cria o transporte é este componente: `mode: "play"` (nunca
 * "esperar"), um `setInterval` de 25 ms chama `tick()`, e o transporte é
 * descartado ao desmontar — sai da tela, o som para.
 *
 * @param {Object} props
 * @param {string} props.patternId Id do padrão em PATTERN_CATALOG.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Play, Square } from "lucide-react";

import { getPattern } from "../data/patterns/index.js";
import { patternToStaff } from "../lib/patternViews.js";
import { createPatternTransport } from "../lib/patternPlayer.js";
import { ScoreView } from "./ScoreView.jsx";
import { Button } from "./ui.jsx";

/** O timer do transporte: um `tick` a cada 25 ms. */
const TICK_MS = 25;

export function ExerciseScore({ patternId }) {
  const pattern = useMemo(() => getPattern(patternId), [patternId]);
  const staff = useMemo(
    () => (pattern ? patternToStaff(pattern) : null),
    [pattern],
  );

  const transportRef = useRef(null);
  const timerRef = useRef(null);
  const [tocando, setTocando] = useState(false);

  const parar = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }

    transportRef.current?.dispose();
    transportRef.current = null;
    setTocando(false);
  }, []);

  const ouvir = useCallback(() => {
    if (!pattern) return;

    // Se já havia um transporte em aberto (tocando ou não), descarta antes
    // de começar de novo — o botão vira "recomeçar".
    parar();

    const transporte = createPatternTransport({
      pattern,
      bpm: pattern.bpm,
      mode: "play",
      onState: (estado) => {
        if (estado.status === "finished") parar();
      },
    });

    transportRef.current = transporte;
    transporte.start();
    setTocando(true);

    timerRef.current = setInterval(() => {
      transportRef.current?.tick();
    }, TICK_MS);
  }, [pattern, parar]);

  // Desmonta → para tudo. Nada de som fantasma depois de sair da tela.
  useEffect(() => parar, [parar]);

  if (!pattern || !staff) return null;

  return (
    <div className="mt-2 rounded-xl border border-slate-800 bg-slate-900/40 p-2">
      <ScoreView pattern={pattern} staff={staff} />
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
        <p className="min-w-0 flex-1 text-[11px] leading-relaxed text-slate-500">
          {pattern.description}
        </p>
        <Button
          variant="secondary"
          onClick={tocando ? parar : ouvir}
          className="shrink-0"
        >
          {tocando ? (
            <>
              <Square className="h-4 w-4 shrink-0" />
              Parar
            </>
          ) : (
            <>
              <Play className="h-4 w-4 shrink-0" />
              Ouvir exemplo
            </>
          )}
        </Button>
      </div>
    </div>
  );
}
```

Notas de implementação:
- Não usa `progress` nem `highlight` do `ScoreView`: a partitura aparece
  estática (progress = 0 por padrão → começo do papel). Karaoke fica para
  quando o piloto amadurecer.
- `ScoreView` já carrega a fonte Bravura localmente; várias instâncias na
  mesma tela compartilham o cache do navegador/loader.
- O botão reinicia ao clicar durante a reprodução (via `parar()` dentro de
  `ouvir()`).

- [ ] **Step 2: lint**

Run: `npm run lint 2>&1 | tail -4`
Expected: nenhum erro novo nos arquivos tocados (os warnings pré-existentes
de `App.jsx`/`PartituraScreen.jsx` continuam).

- [ ] **Step 3: commit**

```bash
git add src/components/ExerciseScore.jsx
git commit -m "feat(partitura): componente ExerciseScore — partitura inline com ouvir/parar"
```

---

### Task 4: partitura inline no detalhe da rotina

- [ ] **Step 1: `src/screens/RoutineDetailScreen.jsx`** — mudanças
  exatas:

  1. Import (acrescentar sem remover os atuais):

  ```jsx
  import { EXERCISE_CATALOG, EXERCISE_CATEGORIES } from "../data/exerciseCatalog.js";
  import { getLevada } from "../data/levadaCatalog.js";
  import { ExerciseScore } from "../components/ExerciseScore.jsx";
  ```

  2. Dentro do `routine.items.map(...)`, junto das outras resoluções
     (`label`, `pieceId`, `linkedPiece`, `levada`):

  ```jsx
  const exercise = item.exerciseId
    ? EXERCISE_CATALOG.find((entry) => entry.id === item.exerciseId)
    : null;
  const patternId = exercise?.patternId ?? levada?.patternId ?? null;
  ```

  3. Renderizar o bloco **depois** do `{item.notes && (…)}` e **antes**
     do `{(pieceId || levada) && (…)}`:

  ```jsx
  {patternId ? <ExerciseScore patternId={patternId} /> : null}
  ```

  Resultado: exercício com `patternId` ou levada com `patternId` ganham
  partitura + ouvir-exemplo inline; o resto da tela fica intocado (sem
  partitura, sem placeholder).

- [ ] **Step 2: testes + build**

```bash
npm test 2>&1 | grep -E "^ℹ (tests|pass|fail)"
npm run lint 2>&1 | tail -4
npm run build 2>&1 | tail -2
```

Expected: `fail 0`; sem erros novos; `✓ built`.

- [ ] **Step 3: smoke SSR da tela** (mesma técnica que pegou o bug do
  Entertainer) — um script temporário (apagar depois):

```bash
cat > .smoke-routine.cjs << 'EOF'
const React = require('react');
const { renderToString } = require('react-dom/server');
const { RoutineDetailScreen } = require('./src/screens/RoutineDetailScreen.jsx');

const routine = {
  id: 'r1',
  title: 'Piloto',
  description: '',
  createdAt: '2026-11-16T00:00:00.000Z',
  items: [
    { id: 'i1', name: 'Arpejo de tríade', minutes: 6, exerciseId: 'tec-arpejo', category: 'tecnica' },
    { id: 'i2', name: 'Levada bossa 1', minutes: 5, levadaId: 'levada-05', category: 'tecnica' },
    { id: 'i3', name: 'Exercício livre', minutes: 5 },
  ],
};

const html = renderToString(React.createElement(RoutineDetailScreen, {
  routine,
  pieces: [],
  onOpenPiece: () => {},
  onStart: () => {},
  onEdit: () => {},
  onDuplicate: () => {},
  onToggleArchive: () => {},
  onBack: () => {},
}));

console.log('len:', html.length);
console.log('partitura arpejo:', (html.match(/tspan|<svg/g) || []).length > 0 ? 'SVG/tspan presente' : '(SVG só após effects — normal)');
console.log('menciona Ouvir exemplo:', html.includes('Ouvir exemplo'));
process.exit(0);
EOF
npx esbuild .smoke-routine.cjs --bundle --platform=node --format=cjs --jsx=automatic --jsx-import-source=react --outfile=.smoke-routine.bundle.cjs
node .smoke-routine.bundle.cjs
rm -f .smoke-routine.cjs .smoke-routine.bundle.cjs
```

Expected: imprime `menciona Ouvir exemplo: true` e termina sem exceção.
(O `<svg>` só existe depois dos efeitos, então não bloqueia o smoke.)

- [ ] **Step 4: commit**

```bash
git add src/screens/RoutineDetailScreen.jsx
git commit -m "feat(rotina): partitura tocável inline nos exercícios e levadas do piloto"
```

---

### Task 5: diário + verificação final

- [ ] **Step 1: acrescentar entrada em `docs/DIARIO.md`** (seguir o
  formato das entradas existentes): data 16/11/2026, piloto de partituras
  tocáveis (5 patterns de técnica + wiring + `ExerciseScore` inline no
  detalhe da rotina), links para a spec e este plano.

- [ ] **Step 2: verificação final (evidence before completion)**

```bash
npm test 2>&1 | grep -E "^ℹ (tests|pass|fail)"
npm run lint 2>&1 | tail -4
npm run build 2>&1 | tail -2
git status --short
git log --oneline -5
```

Expected: `fail 0`; build `✓ built`; working tree limpo após os commits.

- [ ] **Step 3: pedir ao dono o passo manual** — abrir o app
  (`npm run dev`), criar/abrir uma rotina com os exercícios do piloto e
  conferir: partitura visível, "Ouvir exemplo" toca, "Parar" interrompe,
  nenhum atraso perceptível ao abrir a tela. (O agente não deve declarar
  o visual como verificado por conta própria.)

- [ ] **Step 4: commit final** com o DIARIO (se ainda não commitado).

```bash
git add docs/DIARIO.md
git commit -m "docs: diário — piloto de partituras tocáveis entregue"
```
