# Conteúdo pianochord.org — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Entregar os dados de referência do pianochord.org (acordes, símbolos e progressões), os 15 exercícios novos e os briefings de conteúdo, integrados ao currículo de 12 trilhas do 12 Notas.

**Architecture:** Três arquivos de dados puros em `src/data/` (`chords.js`, `chordSymbols.js`, `progressions.js`), consumidos pela Teoria e pelo motor de partitura. Os exercícios entram no catálogo existente. Os briefings ficam em `docs/` até o Lote 3 definir o formato em código. Nada muda em `APP_VERSION`, telas ou estado.

**Tech Stack:** React 19 + Vite 8 + Tailwind v4 (já instalados) · `node:test` para testes de lógica pura · sem dependências novas.

**Spec:** `docs/superpowers/specs/2026-11-10-trilhas-aprendizagem-design.md`

---

## Global Constraints

- **Runbook do ambiente:** o Node **não está no PATH padrão**. Toda vez que for rodar `npm test`, `npm run lint` ou `npm run build`, usar `export PATH="$HOME/.local/node/bin:$PATH"` antes. Node v26.13.0, npm 11.20.0.
- **Comandos de verificação:** `npm test` (roda `node --test`, sem argumentos — descobre `src/**/*.test.js`), `npm run lint` (oxlint), `npm run build` (vite build).
- **Padrão de teste do projeto:** `node:test` + `node:assert/strict`, **só lógica pura** — não há teste de componente React no projeto e **não se cria um**. Componentes são verificados por `npm run lint` + `npm run build` + conferidos à mão na tela.
- **Padrão de código:** comentários e nomes **em português**; JSDoc em português; lógica pura em `src/lib/`, dados em `src/data/`.
- **Sem dependência nova.** Nada de biblioteca de teoria, notação ou áudio.
- **Offline:** nenhum sample, fonte ou CDN buscado em runtime.
- **Licença:** `docs/LICENCAS.md` recebe **uma linha por fonte** antes do commit que traz a fonte.
- **Base do trabalho (opção A):** a **Fase 1** (Tasks 1–5) sai de `main` agora. A **Fase 2** (Tasks 6–7) **espera o Lote 1 do motor mesclar** (`feature/motor-partitura-lote-1`) — toca em `exerciseCatalog.js` e `patternBuilders.js`, que esse ramo modifica.
- **Conteúdo:** texto próprio em português, com atribuição ao pianochord.org. Nada copiado.

---

## Gate entre as fases

A **Fase 1** (Tasks 1–5) não depende do motor. A **Fase 2** (Tasks 6–7) só começa depois que o Lote 1 do motor estiver mesclado em `main`. O gate é externo: se o trabalho chegar antes do merge, pare na Task 5.

---

## Review Focus

Cinco classes de entrada que o spec implica e que quase nenhum teste de tela pega. Cada linha tem o teste correspondente dentro da task que possui o código.

1. **Enarmonia (`C#` vs `Db`, `F#` vs `Gb`).** A grafia por letra precisa acertar a raiz e os acidentes. → Task 1, teste "respeita a grafia da raiz".
2. **Bemóis/sustenidos duplos.** `bII` em dó bemol gera `Ebb` (não `Eb`). → Task 3, teste "aplica bemol duplo em grau já bemol".
3. **Numeral malformado.** `X` ou `I V` (com espaço) não podem quebrar nem virar acorde errado. → Task 3, teste "pula numeral inválido".
4. **Símbolos parecidos.** `7`, `maj7`, `m7` e `m7b5` são tipos diferentes com fórmulas diferentes. → Task 1, teste "monta sétimas, suspensos e alterados".
5. **Progressão em tom menor.** Os graus vêm da escala menor, não da maior. → Task 3, teste "monta i–iv–V–i em Lá menor".

---

## Mapa de arquivos

**Fase 1 — criados**

| Arquivo | Responsabilidade |
|---|---|
| `src/data/chords.js` | Tipos de acorde, fórmulas em semitons e `buildChord` |
| `src/data/chords.test.js` | Testes do dicionário |
| `src/data/chordSymbols.js` | Guia de símbolos de cifra e notações |
| `src/data/chordSymbols.test.js` | Testes do guia |
| `src/data/progressions.js` | Biblioteca de progressões e `buildProgressionChords` |
| `src/data/progressions.test.js` | Testes da biblioteca |
| `docs/conteudo-trilhas.md` | Briefings de conteúdo por trilha |

**Fase 1 — modificados**

| Arquivo | Mudança |
|---|---|
| `docs/LICENCAS.md` | Seção "Conteúdo de referência" |

**Fase 2 — modificados (pós-merge do Lote 1)**

| Arquivo | Mudança |
|---|---|
| `src/data/exerciseCatalog.js` | 15 exercícios novos |
| `src/data/exerciseCatalog.test.js` | Teste dos exercícios novos |
| `src/data/patternBuilders.js` | `chordTones` passa a consumir `chords.js` |

---

## Fase 1 — Dados de referência (agora, em `main`)

### Task 1: Dicionário de acordes

**Files:**
- Create: `src/data/chords.js`
- Create: `src/data/chords.test.js`

**Interfaces:**
- Consumes: `src/data/theory.js` (`NOTE_TO_PC`).
- Produces:
  - `CHORD_TYPES: Array<{ id: string, symbol: string, label: string, family: string, semitones: number[] }>`
  - `getChordType(typeId: string)` → tipo ou `null`
  - `buildChord(root: string, typeId: string)` → `{ symbol: string, notes: string[], quality: string, semitones: number[] }` ou `null`
  - `chordSymbol(root: string, typeId: string)` → `string` ou `null`
  - `listChordFamilies()` → `string[]`
  - `accidentalName(n: number)` → `""` | `"b"` | `"bb"` | `"#"` | `"##"`
  - `accidentalOffset(texto: string)` → número (`""`→0, `"#"`→1, `"b"`→-1, …)

- [ ] **Step 1: Write the failing test**

`src/data/chords.test.js`:

```js
import test from "node:test";
import assert from "node:assert/strict";

import { NOTE_TO_PC } from "./theory.js";
import {
  CHORD_TYPES,
  buildChord,
  chordSymbol,
  getChordType,
  listChordFamilies,
} from "./chords.js";

test("a tabela tem ids únicos e campos obrigatórios", () => {
  const ids = new Set();
  const familias = new Set([
    "tríade", "sétima", "sexta", "extensão", "suspenso", "adicionado", "alterado",
  ]);

  for (const type of CHORD_TYPES) {
    assert.ok(type.id, "todo tipo precisa de id");
    assert.equal(ids.has(type.id), false, `id repetido: ${type.id}`);
    ids.add(type.id);
    assert.ok(type.symbol !== undefined);
    assert.ok(type.label.trim().length > 0);
    assert.ok(familias.has(type.family), `família inválida: ${type.family}`);
    assert.ok(Array.isArray(type.semitones) && type.semitones.length >= 3);
    assert.equal(type.semitones[0], 0);
  }
});

test("a tabela cobre a taxonomia do pianochord", () => {
  const ids = CHORD_TYPES.map((type) => type.id);
  for (const esperado of [
    "maj", "min", "dim", "aug", "dom7", "maj7", "min7", "mM7", "dim7",
    "m7b5", "aug7", "maj6", "min6", "6/9", "dom9", "maj9", "min9", "dom11",
    "dom13", "maj13", "min13", "m11", "sus2", "sus4", "7sus4", "add2",
    "add9", "add11", "7b5", "7#5", "7b9", "7#9", "7#11", "13b9",
  ]) {
    assert.ok(ids.includes(esperado), `falta o tipo: ${esperado}`);
  }
});

test("buildChord monta a tríade maior de Dó", () => {
  assert.deepEqual(buildChord("C", "maj"), {
    symbol: "C",
    notes: ["C", "E", "G"],
    quality: "Maior",
    semitones: [0, 4, 7],
  });
});

test("buildChord monta a tríade menor com bemol", () => {
  const chord = buildChord("C", "min");
  assert.equal(chord.symbol, "Cm");
  assert.deepEqual(chord.notes, ["C", "Eb", "G"]);
});

test("buildChord respeita a grafia da raiz", () => {
  assert.deepEqual(buildChord("F#", "maj").notes, ["F#", "A#", "C#"]);
  assert.deepEqual(buildChord("Gb", "maj").notes, ["Gb", "Bb", "Db"]);
  assert.deepEqual(buildChord("Bb", "maj").notes, ["Bb", "D", "F"]);
  assert.deepEqual(buildChord("Db", "maj").notes, ["Db", "F", "Ab"]);
});

test("buildChord monta sétimas, suspensos e alterados", () => {
  assert.deepEqual(buildChord("C", "dom7").notes, ["C", "E", "G", "Bb"]);
  assert.equal(buildChord("C", "dom7").symbol, "C7");
  assert.deepEqual(buildChord("C", "maj7").notes, ["C", "E", "G", "B"]);
  assert.deepEqual(buildChord("C", "min7").notes, ["C", "Eb", "G", "Bb"]);
  assert.deepEqual(buildChord("C", "m7b5").notes, ["C", "Eb", "Gb", "Bb"]);
  assert.equal(buildChord("C", "m7b5").symbol, "Cm7b5");
  assert.deepEqual(buildChord("C", "dim7").notes, ["C", "Eb", "Gb", "Bbb"]);
  assert.deepEqual(buildChord("C", "sus2").notes, ["C", "D", "G"]);
  assert.deepEqual(buildChord("C", "sus4").notes, ["C", "F", "G"]);
  assert.deepEqual(buildChord("C", "7#9").notes, ["C", "E", "G", "Bb", "D#"]);
  assert.deepEqual(buildChord("C", "add9").notes, ["C", "E", "G", "D"]);
});

test("buildChord é correto para as 12 raízes e todos os tipos", () => {
  const roots = ["C", "C#", "Db", "D", "D#", "Eb", "E", "F", "F#", "Gb", "G", "G#", "Ab", "A", "A#", "Bb", "B"];
  for (const root of roots) {
    for (const type of CHORD_TYPES) {
      const chord = buildChord(root, type.id);
      assert.ok(chord, `${root} ${type.id}`);
      assert.equal(chord.notes.length, type.semitones.length);
      assert.equal(chord.symbol, `${root}${type.symbol}`);
      const pcs = chord.notes.map((n) => NOTE_TO_PC[n]);
      const esperado = type.semitones.map((s) => (((NOTE_TO_PC[root] + s) % 12) + 12) % 12);
      assert.deepEqual(pcs, esperado, `${root} ${type.id}`);
    }
  }
});

test("buildChord devolve null para tipo ou raiz desconhecida", () => {
  assert.equal(buildChord("C", "nao-existe"), null);
  assert.equal(buildChord("H", "maj"), null);
  assert.equal(buildChord("", "maj"), null);
});

test("chordSymbol monta o símbolo", () => {
  assert.equal(chordSymbol("C", "maj"), "C");
  assert.equal(chordSymbol("A", "min7"), "Am7");
  assert.equal(chordSymbol("F#", "maj7"), "F#maj7");
  assert.equal(chordSymbol("C", "nao-existe"), null);
});

test("getChordType e listChordFamilies", () => {
  assert.equal(getChordType("maj").label, "Maior");
  assert.equal(getChordType("nao-existe"), null);
  const families = listChordFamilies();
  for (const familia of ["tríade", "sétima", "sexta", "extensão", "suspenso", "adicionado", "alterado"]) {
    assert.ok(families.includes(familia), `falta a família: ${familia}`);
  }
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `export PATH="$HOME/.local/node/bin:$PATH" && npm test`
Expected: FAIL — `Cannot find module './chords.js'`.

- [ ] **Step 3: Implement `src/data/chords.js`**

Defina `CHORD_TYPES` com os 33 tipos abaixo, nesta ordem:

```js
export const CHORD_TYPES = [
  { id: "maj", symbol: "", label: "Maior", family: "tríade", semitones: [0, 4, 7] },
  { id: "min", symbol: "m", label: "Menor", family: "tríade", semitones: [0, 3, 7] },
  { id: "dim", symbol: "°", label: "Diminuto", family: "tríade", semitones: [0, 3, 6] },
  { id: "aug", symbol: "aug", label: "Aumentado", family: "tríade", semitones: [0, 4, 8] },
  { id: "dom7", symbol: "7", label: "Dominante 7", family: "sétima", semitones: [0, 4, 7, 10] },
  { id: "maj7", symbol: "maj7", label: "Maior 7", family: "sétima", semitones: [0, 4, 7, 11] },
  { id: "min7", symbol: "m7", label: "Menor 7", family: "sétima", semitones: [0, 3, 7, 10] },
  { id: "mM7", symbol: "mM7", label: "Menor maior 7", family: "sétima", semitones: [0, 3, 7, 11] },
  { id: "dim7", symbol: "dim7", label: "Diminuto 7", family: "sétima", semitones: [0, 3, 6, 9] },
  { id: "m7b5", symbol: "m7b5", label: "Meio-diminuto 7", family: "sétima", semitones: [0, 3, 6, 10] },
  { id: "aug7", symbol: "aug7", label: "Aumentado 7", family: "sétima", semitones: [0, 4, 8, 10] },
  { id: "maj6", symbol: "6", label: "Maior 6", family: "sexta", semitones: [0, 4, 7, 9] },
  { id: "min6", symbol: "m6", label: "Menor 6", family: "sexta", semitones: [0, 3, 7, 9] },
  { id: "6/9", symbol: "6/9", label: "Maior 6/9", family: "sexta", semitones: [0, 4, 7, 9, 14] },
  { id: "dom9", symbol: "9", label: "Dominante 9", family: "extensão", semitones: [0, 4, 7, 10, 14] },
  { id: "maj9", symbol: "maj9", label: "Maior 9", family: "extensão", semitones: [0, 4, 7, 11, 14] },
  { id: "min9", symbol: "m9", label: "Menor 9", family: "extensão", semitones: [0, 3, 7, 10, 14] },
  { id: "dom11", symbol: "11", label: "Dominante 11", family: "extensão", semitones: [0, 4, 7, 10, 14, 17] },
  { id: "dom13", symbol: "13", label: "Dominante 13", family: "extensão", semitones: [0, 4, 7, 10, 14, 17, 21] },
  { id: "maj13", symbol: "maj13", label: "Maior 13", family: "extensão", semitones: [0, 4, 7, 11, 14, 17, 21] },
  { id: "min13", symbol: "m13", label: "Menor 13", family: "extensão", semitones: [0, 3, 7, 10, 14, 17, 21] },
  { id: "m11", symbol: "m11", label: "Menor 11", family: "extensão", semitones: [0, 3, 7, 10, 14, 17] },
  { id: "sus2", symbol: "sus2", label: "Suspenso 2", family: "suspenso", semitones: [0, 2, 7] },
  { id: "sus4", symbol: "sus4", label: "Suspenso 4", family: "suspenso", semitones: [0, 5, 7] },
  { id: "7sus4", symbol: "7sus4", label: "Dominante 7 suspenso 4", family: "suspenso", semitones: [0, 5, 7, 10] },
  { id: "add2", symbol: "add2", label: "Adicionado 2", family: "adicionado", semitones: [0, 2, 4, 7] },
  { id: "add9", symbol: "add9", label: "Adicionado 9", family: "adicionado", semitones: [0, 4, 7, 14] },
  { id: "add11", symbol: "add11", label: "Adicionado 11", family: "adicionado", semitones: [0, 4, 7, 17] },
  { id: "7b5", symbol: "7b5", label: "Dominante 7 bemol 5", family: "alterado", semitones: [0, 4, 6, 10] },
  { id: "7#5", symbol: "7#5", label: "Dominante 7 sustenido 5", family: "alterado", semitones: [0, 4, 8, 10] },
  { id: "7b9", symbol: "7b9", label: "Dominante 7 bemol 9", family: "alterado", semitones: [0, 4, 7, 10, 13] },
  { id: "7#9", symbol: "7#9", label: "Dominante 7 sustenido 9", family: "alterado", semitones: [0, 4, 7, 10, 15] },
  { id: "7#11", symbol: "7#11", label: "Dominante 7 sustenido 11", family: "alterado", semitones: [0, 4, 7, 10, 14, 18] },
  { id: "13b9", symbol: "13b9", label: "Dominante 13 bemol 9", family: "alterado", semitones: [0, 4, 7, 10, 13, 21] },
];
```

Implemente a grafia **por letra**:

- `LETTERS = ["C","D","E","F","G","A","B"]` e `NATURAL_PC = { C:0, D:2, E:4, F:5, G:7, A:9, B:11 }`.
- `accidentalOffset(texto)`: `""`→0, `"#"`→1, `"##"`→2, `"b"`→-1, `"bb"`→-2; anything else → 0.
- `accidentalName(n)`: -2→`"bb"`, -1→`"b"`, 0→`""`, 1→`"#"`, 2→`"##"`.
- `buildChord(root, typeId)`:
  - `getChordType(typeId)` → se `null`, devolve `null`.
  - `rootLetter = root[0]`, `rootAcc = root.slice(1)`; se `rootLetter` não está em `LETTERS`, devolve `null`.
  - `rootPc = (NATURAL_PC[rootLetter] + accidentalOffset(rootAcc))`.
  - Para cada `semitone` na posição `i` da fórmula, a letra é `LETTERS[(rootIndex + i * 2) % 7]`; o alvo é `(((rootPc + semitone) % 12) + 12) % 12`; o acidente é `accidentalName(((alvo - NATURAL_PC[letra] + 6) % 12) - 6)`.
  - Devolve `{ symbol: root + type.symbol, notes, quality: type.label, semitones: type.semitones }`.
- `chordSymbol(root, typeId)` → `root + type.symbol`, ou `null` se o tipo não existe.
- `getChordType(typeId)` → o tipo ou `null`.
- `listChordFamilies()` → as 7 famílias, na ordem da tabela.

- [ ] **Step 4: Run test to verify it passes**

Run: `export PATH="$HOME/.local/node/bin:$PATH" && npm test`
Expected: PASS — os testes de `chords.test.js` verdes e os anteriores continuam verdes.

- [ ] **Step 5: Commit**

```bash
git add src/data/chords.js src/data/chords.test.js
git commit -m "feat: dicionário de acordes com fórmulas e grafia por letra"
```

---

### Task 2: Guia de símbolos de cifra

**Files:**
- Create: `src/data/chordSymbols.js`
- Create: `src/data/chordSymbols.test.js`

**Interfaces:**
- Consumes: `src/data/chords.js` (`CHORD_TYPES`).
- Produces:
  - `SYMBOL_GUIDE: Array<{ typeId: string, symbol: string, name: string, example: string }>`
  - `SYMBOL_NOTATION: Array<{ notation: string, meaning: string, example: string }>`
  - `getSymbolGuide()` → `SYMBOL_GUIDE`
  - `searchSymbolGuide(query: string)` → `SYMBOL_GUIDE`

- [ ] **Step 1: Write the failing test**

`src/data/chordSymbols.test.js`:

```js
import test from "node:test";
import assert from "node:assert/strict";

import { CHORD_TYPES } from "./chords.js";
import {
  SYMBOL_GUIDE,
  SYMBOL_NOTATION,
  getSymbolGuide,
  searchSymbolGuide,
} from "./chordSymbols.js";

test("o guia cobre todos os tipos de chords.js", () => {
  const guideTypeIds = new Set(SYMBOL_GUIDE.map((entry) => entry.typeId));
  for (const type of CHORD_TYPES) {
    assert.ok(guideTypeIds.has(type.id), `falta no guia: ${type.id}`);
  }
});

test("cada entrada do guia tem símbolo, nome e exemplo", () => {
  for (const entry of SYMBOL_GUIDE) {
    assert.ok(entry.symbol !== undefined);
    assert.ok(entry.name.trim().length > 0);
    assert.ok(entry.example.trim().length > 0);
  }
});

test("searchSymbolGuide encontra por símbolo, nome e id", () => {
  const porSimbolo = searchSymbolGuide("m7");
  assert.ok(porSimbolo.some((entry) => entry.typeId === "min7"));

  const porNome = searchSymbolGuide("meio-diminuto");
  assert.ok(porNome.some((entry) => entry.typeId === "m7b5"));

  const porId = searchSymbolGuide("dom7");
  assert.ok(porId.some((entry) => entry.typeId === "dom7"));
});

test("searchSymbolGuide ignora acentos e maiúsculas", () => {
  assert.equal(
    searchSymbolGuide("SÉTIMA").length,
    searchSymbolGuide("setima").length,
  );
});

test("as notações especiais estão documentadas", () => {
  const notacoes = SYMBOL_NOTATION.map((entry) => entry.notation);
  for (const esperada of ["/", "no3", "OMIT", "alt", "+", "-"]) {
    assert.ok(notacoes.includes(esperada), `falta a notação: ${esperada}`);
  }
});

test("getSymbolGuide devolve uma cópia", () => {
  const guia = getSymbolGuide();
  guia.pop();
  assert.equal(getSymbolGuide().length, SYMBOL_GUIDE.length);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `export PATH="$HOME/.local/node/bin:$PATH" && npm test`
Expected: FAIL — `Cannot find module './chordSymbols.js'`.

- [ ] **Step 3: Implement `src/data/chordSymbols.js`**

- `SYMBOL_GUIDE`: uma entrada por tipo de `CHORD_TYPES`, com `typeId`, `symbol`, `name` (o `label` do tipo) e `example` (o símbolo aplicado a dó: `"C"`, `"Cm"`, `"C°"`, `"Caug"`, `"C7"`, `"Cmaj7"`, `"Cm7"`, `"CmM7"`, `"Cdim7"`, `"Cm7b5"`, `"Caug7"`, `"C6"`, `"Cm6"`, `"C6/9"`, `"C9"`, `"Cmaj9"`, `"Cm9"`, `"C11"`, `"C13"`, `"Cmaj13"`, `"Cm13"`, `"Cm11"`, `"Csus2"`, `"Csus4"`, `"C7sus4"`, `"Cadd2"`, `"Cadd9"`, `"Cadd11"`, `"C7b5"`, `"C7#5"`, `"C7b9"`, `"C7#9"`, `"C7#11"`, `"C13b9"`).
- `SYMBOL_NOTATION`: as seis entradas abaixo, nesta ordem:

```js
export const SYMBOL_NOTATION = [
  { notation: "/", meaning: "Baixo alternativo (inversão)", example: "C/E" },
  { notation: "no3", meaning: "Acorde sem a terça", example: "Cno3" },
  { notation: "OMIT", meaning: "Nota omitida, em sobrescrito", example: "C^OMIT3" },
  { notation: "alt", meaning: "Alterado; escolha a alteração", example: "F7(alt)" },
  { notation: "+", meaning: "Sustenido ou aumentado", example: "F+ = Faug" },
  { notation: "-", meaning: "Bemol ou menor", example: "C-7 = Cm7" },
];
```

- `getSymbolGuide()` devolve uma **cópia** de `SYMBOL_GUIDE`.
- `searchSymbolGuide(query)` normaliza (sem acento, minúsculas) e filtra por `typeId`, `symbol`, `name` e `example`.

- [ ] **Step 4: Run test to verify it passes**

Run: `export PATH="$HOME/.local/node/bin:$PATH" && npm test`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/data/chordSymbols.js src/data/chordSymbols.test.js
git commit -m "feat: guia de símbolos de cifra"
```

---

### Task 3: Biblioteca de progressões

**Files:**
- Create: `src/data/progressions.js`
- Create: `src/data/progressions.test.js`

**Interfaces:**
- Consumes: `src/data/theory.js` (`getScale`), `src/data/chords.js` (`buildChord`).
- Produces:
  - `PROGRESSIONS: Array<{ id, name, style, level, numerals, description, source }>`
  - `getProgression(id: string)` → progressão ou `null`
  - `parseNumeral(numeral: string)` → `{ degree: number, accidental: ""|"b"|"#", qualityMark: ""|"°"|"ø", suffix: string, upper: boolean }` ou `null`
  - `buildProgressionChords(progression: { numerals: string[] }, tonic: string, mode: "major"|"minor")` → `Array<{ numeral: string, symbol: string, notes: string[] }>`

- [ ] **Step 1: Write the failing test**

`src/data/progressions.test.js`:

```js
import test from "node:test";
import assert from "node:assert/strict";

import {
  PROGRESSIONS,
  buildProgressionChords,
  getProgression,
  parseNumeral,
} from "./progressions.js";

test("a biblioteca tem ids únicos e campos obrigatórios", () => {
  const ids = new Set();
  for (const progressao of PROGRESSIONS) {
    assert.ok(progressao.id, "toda progressão precisa de id");
    assert.equal(ids.has(progressao.id), false, `id repetido: ${progressao.id}`);
    ids.add(progressao.id);
    assert.ok(progressao.name.trim().length > 0);
    assert.ok(progressao.style.trim().length > 0);
    assert.ok(["iniciante", "basico", "intermediario", "avancado"].includes(progressao.level));
    assert.ok(Array.isArray(progressao.numerals) && progressao.numerals.length > 0);
  }
});

test("a biblioteca cobre as 24 progressões previstas", () => {
  assert.equal(PROGRESSIONS.length, 24);
});

test("buildProgressionChords monta I–V–vi–IV em Dó", () => {
  const chords = buildProgressionChords(
    { numerals: ["I", "V", "vi", "IV"] },
    "C",
    "major",
  );
  assert.deepEqual(chords.map((c) => c.symbol), ["C", "G", "Am", "F"]);
  assert.deepEqual(chords.map((c) => c.notes), [
    ["C", "E", "G"],
    ["G", "B", "D"],
    ["A", "C", "E"],
    ["F", "A", "C"],
  ]);
});

test("buildProgressionChords monta i–iv–V–i em Lá menor", () => {
  const chords = buildProgressionChords(
    { numerals: ["i", "iv", "V", "i"] },
    "A",
    "minor",
  );
  assert.deepEqual(chords.map((c) => c.symbol), ["Am", "Dm", "E", "Am"]);
});

test("buildProgressionChords monta ii–V–I com sétimas", () => {
  const chords = buildProgressionChords(
    { numerals: ["ii7", "V7", "Imaj7"] },
    "C",
    "major",
  );
  assert.deepEqual(chords.map((c) => c.symbol), ["Dm7", "G7", "Cmaj7"]);
});

test("buildProgressionChords aplica acidentes", () => {
  const chords = buildProgressionChords(
    { numerals: ["bVII", "IV", "I"] },
    "C",
    "major",
  );
  assert.deepEqual(chords.map((c) => c.symbol), ["Bb", "F", "C"]);
  assert.deepEqual(chords[0].notes, ["Bb", "D", "F"]);
});

test("buildProgressionChords monta vii° em Sol maior", () => {
  const chords = buildProgressionChords(
    { numerals: ["vii°", "I"] },
    "G",
    "major",
  );
  assert.deepEqual(chords.map((c) => c.symbol), ["F#dim", "G"]);
  assert.deepEqual(chords[0].notes, ["F#", "A", "C"]);
});

test("buildProgressionChords aplica bemol duplo em grau já bemol", () => {
  const chords = buildProgressionChords(
    { numerals: ["bII"] },
    "Db",
    "major",
  );
  assert.deepEqual(chords.map((c) => c.symbol), ["Ebb"]);
  assert.deepEqual(chords[0].notes, ["Ebb", "Gb", "Bbb"]);
});

test("buildProgressionChords pula numeral inválido", () => {
  const chords = buildProgressionChords(
    { numerals: ["I", "X", "V"] },
    "C",
    "major",
  );
  assert.deepEqual(chords.map((c) => c.symbol), ["C", "G"]);
});

test("buildProgressionChords devolve vazio para tom desconhecido", () => {
  assert.deepEqual(buildProgressionChords({ numerals: ["I"] }, "H", "major"), []);
});

test("parseNumeral lê grau, acidente, qualidade e sufixo", () => {
  assert.deepEqual(parseNumeral("V7"), {
    degree: 5, accidental: "", qualityMark: "", suffix: "7", upper: true,
  });
  assert.deepEqual(parseNumeral("bVII"), {
    degree: 7, accidental: "b", qualityMark: "", suffix: "", upper: true,
  });
  assert.deepEqual(parseNumeral("vii°"), {
    degree: 7, accidental: "", qualityMark: "°", suffix: "", upper: false,
  });
  assert.deepEqual(parseNumeral("iim7"), {
    degree: 2, accidental: "", qualityMark: "", suffix: "m7", upper: false,
  });
  assert.equal(parseNumeral("X"), null);
  assert.equal(parseNumeral("I V"), null);
  assert.equal(parseNumeral(""), null);
});

test("getProgression encontra pelo id e devolve null quando não existe", () => {
  assert.equal(getProgression("p-1-5-6-4")?.name, "I–V–vi–IV");
  assert.equal(getProgression("nao-existe"), null);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `export PATH="$HOME/.local/node/bin:$PATH" && npm test`
Expected: FAIL — `Cannot find module './progressions.js'`.

- [ ] **Step 3: Implement `src/data/progressions.js`**

Defina `PROGRESSIONS` com as 24 entradas abaixo (a `source` de cada uma é
`{ label: "pianochord.org", url: "https://www.pianochord.org/progressions.html" }`):

| id | name | style | level | numerals |
|---|---|---|---|---|
| `p-1-4-5` | I–IV–V | Pop/Rock | iniciante | `["I","IV","V"]` |
| `p-1-5-6-4` | I–V–vi–IV | Pop/Rock | iniciante | `["I","V","vi","IV"]` |
| `p-1-6-4-5` | I–vi–IV–V | Pop/Rock | iniciante | `["I","vi","IV","V"]` |
| `p-1-4-5-1` | I–IV–V–I | Clássico | iniciante | `["I","IV","V","I"]` |
| `p-1-5-4` | I–V–IV | Rock | iniciante | `["I","V","IV"]` |
| `p-1-4-6-5` | I–IV–vi–V | Pop | básico | `["I","IV","vi","V"]` |
| `p-1-6-5-4` | I–vi–V–IV | Pop | básico | `["I","vi","V","IV"]` |
| `p-1-3-6-4-5-1` | I–iii–vi–IV–V–I | Pop/Folk | iniciante | `["I","iii","vi","IV","V","I"]` |
| `p-1-b7-4` | I–bVII–IV | Rock | básico | `["I","bVII","IV"]` |
| `p-1-5-b7-4` | I–V–bVII–IV | Pop/Rock | básico | `["I","V","bVII","IV"]` |
| `p-1-b7-b6-5` | I–bVII–bVI–V | Rock | intermediário | `["I","bVII","bVI","V"]` |
| `p-1-b3-b7` | I–bIII–bVII | Rock | intermediário | `["I","bIII","bVII"]` |
| `p-1-b6-5` | I–bVI–V | Pop/Rock | intermediário | `["I","bVI","V"]` |
| `p-1-b3-4` | I–bIII–IV | Rock | intermediário | `["I","bIII","IV"]` |
| `p-2-5-1` | ii–V–I | Jazz | intermediário | `["ii7","V7","Imaj7"]` |
| `p-1-6-2-5` | I–vi–ii–V | Jazz | intermediário | `["Imaj7","vim7","iim7","V7"]` |
| `p-1-6-2-5-1` | I–vi–ii–V–I | Jazz | intermediário | `["Imaj7","vim7","iim7","V7","Imaj7"]` |
| `p-2-5-1-6` | ii–V–I–vi | Jazz | intermediário | `["iim7","V7","Imaj7","vim7"]` |
| `p-1-2-5-1` | I–ii–V–I | Jazz | intermediário | `["Imaj7","iim7","V7","Imaj7"]` |
| `p-1-4-b7-3-6-2-5-1` | I–IV–bVII–iii–vi–ii–V–I | Jazz | intermediário | `["Imaj7","IVmaj7","bVIImaj7","iiim7","vim7","iim7","V7","Imaj7"]` |
| `p-5-3-6-2-5-1` | V–iii–vi–ii–V–I | Jazz | avançado | `["V7","iiim7","vim7","iim7","V7","Imaj7"]` |
| `p-1-4-2-5` | I–IV–ii–V | Jazz | intermediário | `["Imaj7","IVmaj7","iim7","V7"]` |
| `p-1-4-5-4` | I–IV–V–IV | Pop/Rock | iniciante | `["I","IV","V","IV"]` |
| `p-1-4` | I–IV | Pop | iniciante | `["I","IV"]` |

**Parser de numerais** (`parseNumeral`):

- Acidente inicial: `^(b|#)?`.
- Romano (o mais longo primeiro): `VII|VI|IV|III|II|I|vii|vi|iv|iii|ii|i`. `upper` = começa com maiúscula.
- Marca de qualidade opcional: `(°|ø)?`.
- Sufixo opcional (o mais longo primeiro): `maj7|m7|6/9|add9|sus4|sus|13|11|9|7|6`.
- Se sobrar qualquer caractere, devolve `null`.

**Tipo a partir do numeral** (`typeFromNumeral`):

| qualityMark | suffix | upper | typeId |
|---|---|---|---|
| `°` | `""` | qualquer | `dim` |
| `°` | `"7"` | qualquer | `dim7` |
| `ø` | qualquer | qualquer | `m7b5` |
| `""` | `""` | true | `maj` |
| `""` | `""` | false | `min` |
| `""` | `"7"` | true | `dom7` |
| `""` | `"7"` | false | `min7` |
| `""` | `"maj7"` | qualquer | `maj7` |
| `""` | `"m7"` | qualquer | `min7` |
| `""` | `"9"` | true | `dom9` |
| `""` | `"9"` | false | `min9` |
| `""` | `"11"` | true | `dom11` |
| `""` | `"11"` | false | `m11` |
| `""` | `"13"` | true | `dom13` |
| `""` | `"13"` | false | `min13` |
| `""` | `"6"` | true | `maj6` |
| `""` | `"6"` | false | `min6` |
| `""` | `"6/9"` | qualquer | `6/9` |
| `""` | `"sus"` ou `"sus4"` | qualquer | `sus4` |
| `""` | `"add9"` | qualquer | `add9` |
| outro | | | `null` |

**Raiz a partir do numeral**:

- `scale = getScale(tonic, mode)`; se `null`, devolve `null`.
- `natural = scale[degree - 1]` (ex.: `getScale("G","major")[6]` = `"F#"`).
- Se não há acidente, a raiz é `natural`.
- Se há acidente, aplica à letra: `letra = natural[0]`; `atual = accidentalOffset(natural.slice(1))`; `delta = accidental === "b" ? -1 : 1`; raiz = `letra + accidentalName(atual + delta)`.

**`buildProgressionChords`**:

- Se `getScale(tonic, mode)` for `null`, devolve `[]`.
- Para cada numeral: `parseNumeral` → se `null`, **pula**; `typeFromNumeral` → se `null`, **pula**; monta a raiz; `buildChord(raiz, typeId)` → se `null`, **pula**; acrescenta `{ numeral, symbol, notes }`.
- `accidentalName` e `accidentalOffset` são reutilizados de `chords.js`
  (Task 1), que os exporta.

- [ ] **Step 4: Run test to verify it passes**

Run: `export PATH="$HOME/.local/node/bin:$PATH" && npm test`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/data/progressions.js src/data/progressions.test.js
git commit -m "feat: biblioteca de progressões transponíveis"
```

---

### Task 4: Briefings de conteúdo por trilha

**Files:**
- Create: `docs/conteudo-trilhas.md`

**Interfaces:**
- Consumes: `chords.js`, `progressions.js`, `exerciseCatalog.js`.
- Produces: um documento de conteúdo, sem código.

- [ ] **Step 1: Escrever `docs/conteudo-trilhas.md`**

Transcreva o **mapa de integração por trilha** da spec (Seção 4) para o
documento, uma seção por trilha das 12. Para cada lição prevista
(`l-enarmonia`, `l-maos-no-teclado`, `l-cifras-para-leitura`, `l-taxonomia`,
`l-formulas`, `l-simbolos`, `l-omissao`, `l-polegar`, `l-romanos`,
`l-transposicao`, `l-prog-comuns`, `l-prog-jazz`, `l-passing`, `l-blues`,
`l-substituicoes`, `l-emprestimo`, `l-tensoes`, `l-alterados`, `l-inversoes`,
`l-voicings`, `l-quebrados`, `l-tecnicas`, `l-quebrados-levada`, `l-penta`,
`l-ouvir-tocar`), escreva: título, objetivo em uma frase, os blocos de
conteúdo (texto, exemplo, dica) e o exercício do catálogo sugerido. Use os
dados de `chords.js` e `progressions.js` para os exemplos (símbolos e notas
corretos). Cite a fonte do pianochord em cada seção.

- [ ] **Step 2: Revisar o documento**

Confira à mão:
- as 12 trilhas têm seção;
- cada lição tem um `exerciseId` que existe no catálogo **ou** está marcada
  como "exercício novo (Fase 2)";
- os exemplos de acorde usam os símbolos e notas corretos (confira alguns com
  `buildChord`);
- cada seção cita a fonte.

- [ ] **Step 3: Commit**

```bash
git add docs/conteudo-trilhas.md
git commit -m "docs: briefings de conteúdo por trilha"
```

---

### Task 5: Licenciamento

**Files:**
- Modify: `docs/LICENCAS.md`

- [ ] **Step 1: Acrescentar a seção "Conteúdo de referência"**

Antes das "Regras", acrescente:

```markdown
## Conteúdo de referência

| Conteúdo | Tipo | Fonte | Licença | Data |
|---|---|---|---|---|
| Acordes, fórmulas, símbolos, progressões e técnicas | Referência para texto próprio | pianochord.org | Uso educacional não-comercial com atribuição | 10/11/2026 |

O conteúdo do pianochord.org foi usado **apenas como referência**: o texto foi
escrito do zero, em português, e nenhum diagrama, áudio ou trecho literal foi
copiado. Cada lição e cada dado de referência registra a fonte.
```

- [ ] **Step 2: Commit**

```bash
git add docs/LICENCAS.md
git commit -m "docs: registra a fonte do conteúdo de referência"
```

---

## Fase 2 — Exercícios e integração (pós-merge do Lote 1)

> **Gate:** só começar depois que `feature/motor-partitura-lote-1` estiver
> mesclado em `main`.

### Task 6: Exercícios novos no catálogo

**Files:**
- Modify: `src/data/exerciseCatalog.js`
- Modify: `src/data/exerciseCatalog.test.js`

**Interfaces:**
- Consumes: nada de novo.
- Produces: 15 exercícios novos no `EXERCISE_CATALOG`.

- [ ] **Step 1: Write the failing test**

Acrescente a `src/data/exerciseCatalog.test.js`:

```js
test("os 15 exercícios novos do pianochord estão no catálogo", () => {
  const ids = [
    "tec-dedilhado-triades", "tec-escala-dol-polegar", "tec-arpejo-setima",
    "tec-baixo-alberti", "tec-valsa-34", "tec-voice-leading",
    "tec-shell-voicing", "tec-rootless-voicing", "tec-acorde-quebrado-pedal",
    "tec-passing-chord", "teo-reconhecer-qualidades", "teo-reconhecer-inversoes",
    "teo-montar-progressao", "teo-substituir-acordes", "cri-tocar-por-ouvido",
  ];
  for (const id of ids) {
    assert.ok(getCatalogExercise(id), `falta o exercício: ${id}`);
  }
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `export PATH="$HOME/.local/node/bin:$PATH" && npm test`
Expected: FAIL — `getCatalogExercise` devolve `null` para os ids novos.

- [ ] **Step 3: Implement os 15 exercícios em `src/data/exerciseCatalog.js`**

Acrescente ao `EXERCISE_CATALOG`, na categoria indicada:

| id | name | category | minutes | guidance |
|---|---|---|---|---|
| `tec-dedilhado-triades` | Dedilhado de tríades | tecnica | 6 | 1-3-5 na direita, 5-3-1 na esquerda; evite o polegar nas teclas pretas. |
| `tec-escala-dol-polegar` | Escala de dó com polegar | tecnica | 8 | O polegar passa por baixo após o 3º dedo; suba e desça sem tensão. |
| `tec-arpejo-setima` | Arpejo de sétima | tecnica | 8 | Tônica, terça, quinta e sétima, subindo e descendo. |
| `tec-baixo-alberti` | Baixo de Alberti | tecnica | 6 | Baixo, agudo, médio, agudo — em colcheias, com a mão em arco. |
| `tec-valsa-34` | Valsa (3/4) | tecnica | 6 | Baixo no 1, acorde no 2 e no 3; sinta a acentuação da valsa. |
| `tec-voice-leading` | Voice leading | tecnica | 8 | Mova o mínimo entre dois acordes; use inversões para economizar. |
| `tec-shell-voicing` | Shell voicing | tecnica | 6 | Root + 3ª + 7ª; omita a 5ª e ouça o som "aberto". |
| `tec-rootless-voicing` | Rootless voicing | tecnica | 6 | 3ª + 7ª + 9ª; sem a fundamental, como um baixista cobre a raiz. |
| `tec-acorde-quebrado-pedal` | Acorde quebrado com pedal | tecnica | 6 | Use o pedal de sustain para ligar as notas sem buracos. |
| `tec-passing-chord` | Passing chord | tecnica | 6 | Um acorde cromático entre dois acordes da tonalidade. |
| `teo-reconhecer-qualidades` | Reconhecer qualidades | teoria | 5 | Ouça e identifique maior, menor, diminuto e aumentado. |
| `teo-reconhecer-inversoes` | Reconhecer inversões | teoria | 5 | Ouça e identifique a posição do baixo. |
| `teo-montar-progressao` | Montar progressão | teoria | 5 | Dados os numerais, monte os acordes no tom pedido. |
| `teo-substituir-acordes` | Substituir acordes | teoria | 5 | Troque um acorde por um substituto válido. |
| `cri-tocar-por-ouvido` | Tocar por ouvido | criatividade | 8 | Melodia simples com a mão direita, sem partitura. |

- [ ] **Step 4: Run test to verify it passes**

Run: `export PATH="$HOME/.local/node/bin:$PATH" && npm test`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/data/exerciseCatalog.js src/data/exerciseCatalog.test.js
git commit -m "feat: 15 exercícios novos do conteúdo de referência"
```

---

### Task 7: Integração com o motor

**Files:**
- Modify: `src/data/patternBuilders.js`
- Modify: `src/data/patternBuilders.test.js`

**Interfaces:**
- Consumes: `src/data/chords.js` (`CHORD_TYPES`), `src/data/progressions.js` (`PROGRESSIONS`, `buildProgressionChords`).
- Produces: `chordTones` delega a `chords.js`; `progressionPattern` novo.

- [ ] **Step 1: Write the failing test**

Acrescente a `src/data/patternBuilders.test.js`:

```js
test("chordTones continua com a mesma saída após a integração", () => {
  assert.deepEqual(chordTones(60, "maj"), [60, 64, 67]);
  assert.deepEqual(chordTones(60, "min"), [60, 63, 67]);
  assert.deepEqual(chordTones(60, "dom7"), [60, 64, 67, 70]);
  assert.deepEqual(chordTones(60, "m7b5"), [60, 63, 66, 70]);
  assert.deepEqual(chordTones(60, "sus2"), [60, 62, 67]);
});

test("progressionPattern monta uma progressão da biblioteca", () => {
  const p = progressionPattern({
    id: "prog-teste",
    title: "I–V–vi–IV em Dó",
    progressionId: "p-1-5-6-4",
    tonic: "C",
    mode: "major",
    bars: 4,
  });
  assert.equal(p.voices.length, 2);
  assert.deepEqual(p.chords.map((c) => c.symbol), ["C", "G", "Am", "F"]);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `export PATH="$HOME/.local/node/bin:$PATH" && npm test`
Expected: FAIL — `progressionPattern` não existe.

- [ ] **Step 3: Implement a integração**

- `chordTones(rootMidi, type)`: mantenha a mesma saída, mas delegue a
  `chords.js` (converta `rootMidi` para nome de nota, chame `buildChord`, e
  converta os nomes de volta para MIDI). Os tipos aceitos continuam os mesmos.
- `progressionPattern({ id, title, progressionId, tonic, mode, bars, level, bpm, timeSignature })`:
  - `buildProgressionChords(getProgression(progressionId), tonic, mode)`;
  - distribui os acordes ao longo de `bars` compassos (um acorde por compasso
    ou subdivisão, a critério do implementador);
  - devolve um `Pattern` com **2 vozes**: `left` com a fundamental de cada
    acorde (uma oitava abaixo) e `right` com as demais notas do acorde;
    `chords` traz os símbolos na ordem.
- **Não** altere o comportamento de `cadencePattern` nem de nenhum construtor
  existente.

- [ ] **Step 4: Run test to verify it passes**

Run: `export PATH="$HOME/.local/node/bin:$PATH" && npm test`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/data/patternBuilders.js src/data/patternBuilders.test.js
git commit -m "feat: patternBuilders consome o dicionário de acordes e as progressões"
```

---

## O que este plano não faz

- Não cria telas (a tela de Aulas é o Lote 3 do motor).
- Não muda `APP_VERSION` nem o estado.
- Não cria `Pattern`s para as lições — isso é Lote 2/3.
- Não integra `chordSymbols.js` com o quiz.
- Não traduz o conteúdo para outros idiomas.

---

## Verificação final da Fase 1

Depois da Task 5, rodar os três comandos e conferir:

- [ ] `export PATH="$HOME/.local/node/bin:$PATH" && npm test` — todos verdes.
- [ ] `npm run lint` — sem erros (avisos já conhecidos são aceitáveis).
- [ ] `npm run build` — o app compila.
- [ ] `docs/LICENCAS.md` tem a seção "Conteúdo de referência".
- [ ] `docs/conteudo-trilhas.md` cobre as 12 trilhas.
- [ ] Nada de `APP_VERSION`, telas ou estado novo no `git diff`.

## Verificação final da Fase 2

Depois da Task 7, rodar os três comandos e conferir:

- [ ] `export PATH="$HOME/.local/node/bin:$PATH" && npm test` — todos verdes.
- [ ] `npm run lint` — sem erros.
- [ ] `npm run build` — o app compila.
- [ ] `chordTones` continua com a mesma saída (o teste da Task 7 prova).
- [ ] `patternBuilders.js` e `exerciseCatalog.js` não quebraram nada do motor.
