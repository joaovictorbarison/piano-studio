# Módulo MIDI — teclado de teclas fixas + layout estável — Plano de Implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Fazer o teclado virtual do módulo MIDI mostrar mais oitavas ao alargar a janela (teclas de 28 px, não teclas esticadas) e impedir que os controles mudem de posição durante a execução.

**Architecture:** Duas mudanças independentes, ambas com testes puros antes da UI. (1) A geometria horizontal passa a derivar a contagem de teclas brancas da largura medida: `teclasVisiveis(largura)` devolve `whiteCount`; `buildKeysForWhiteCount(startMidi, whiteCount)` monta a faixa; `maxStartMidi(whiteCount)` limita o início para a faixa caber até C8. `PianoKeyboard` e `FallingNotes` continuam usando a mesma geometria percentual, então o alinhamento notas↔teclado não muda. (2) A barra de controles vira linhas fixas com um slot de pausa sempre reservado, rótulos dinâmicos com largura fixa e o status em linha própria com altura mínima — o conjunto de elementos e as larguras ficam idênticos em repouso, tocando e pausado.

**Tech Stack:** React 19, Vite 8, Tailwind CSS 4, `node:test` + `esbuild` para os testes SSR já existentes. Sem dependência nova.

**Spec:** `docs/superpowers/specs/2026-12-06-modulo-midi-teclado-fixo-design.md`

## Global Constraints

- Só o módulo MIDI (`PartituraScreen`, `PianoKeyboard`, `FallingNotes`, `TheoryKeyboard` quando compartilha o teclado). Não tocar em PDF/`ScoreViewer`, áudio, transporte, VexFlow nem `patternPlayer`.
- Tecla branca: **28 px** quando a largura permite; mínimo de **2 oitavas (14 teclas brancas)** em telas estreitas; máximo **52 teclas brancas** (piano inteiro A0–C8).
- Nada de novo dependência. Testes com `node --test`; lint com `oxlint`; build com `vite build`.
- Texto em pt-BR. Alvos de toque de 44 px nos controles pequenos.
- Sem scroll horizontal em 390 px e em 844×390 (landscape).
- Durante a execução (idle → running → paused → finished, e `play` ↔ `wait`), o `y` do botão MIDI e do status não pode mudar. O conjunto de elementos e as larguras dos rótulos dinâmicos são fixos por construção.
- Um commit por task. Sem push, sem PR.

## Review Focus

Os cinco modos de falha mais prováveis que o spec implica e que os testes de unidade sozinhos não pegam (cada um ganha um teste na task dona do código, ou uma verificação de smoke explícita):

1. **Redimensionar largo → estreito → largo.** `whiteCount` é recalculado; o início é clampado; no largo as teclas ficam em 28–29 px; no estreito aparecem exatamente 14 brancas; não sobra faixa em branco nem estoura a largura.
2. **Peça aguda (perto de C8).** O início é clampado por `maxStartMidi`; a faixa termina em C8, não passa dele, e as notas da peça continuam dentro do teclado.
3. **Viewport de 320–390 px.** 14 brancas continuam renderizando, as teclas encolhem proporcionalmente, não há scroll horizontal e as colunas das notas caindo continuam alinhadas.
4. **Mudança de estado do transporte e de modo.** Pausar/Continuar aparece e some, "Começar" vira "Parar", o status muda de texto — e nenhum controle acima muda de `y` ou de largura.
5. **`larguraTeclado === 0` ou `ResizeObserver` ausente.** O teclado cai no padrão de 14 brancas, sem `NaN` em estilo e sem crash.
6. **`TheoryKeyboard` (fora do MIDI) usa o mesmo `PianoKeyboard`.** Precisa continuar renderizando 14 brancas após a troca de prop.

---

## File Structure

- `src/lib/keyboardGeometry.js` — fonte única da geometria. Recebe as funções puras novas: `teclasVisiveis`, `buildKeysForWhiteCount`, `maxStartMidi`, constantes `PIANO_KEY_WIDTH`, `MIN_VISIBLE_WHITE_KEYS`, `MAX_WHITE_KEYS`. `buildKeys` e `geometriaDoTeclado` ficam como estão.
- `src/lib/keyboardGeometry.test.js` — testes de unidade das funções novas e das bordas (largura 0/inválida, faixa no topo, piano inteiro, contagem acima do disponível).
- `src/components/PianoKeyboard.jsx` — troca `octaves` por `whiteCount` e usa `buildKeysForWhiteCount`.
- `src/components/FallingNotes.jsx` — idem, para as colunas continuarem casando com as teclas.
- `src/components/TheoryKeyboard.jsx` — passa `whiteCount={14}` (era `octaves={2}`).
- `src/screens/PartituraScreen.jsx` — mede a largura, deriva `whiteCount`, clampa o início, passa a prop e reestrutura a barra de controles em linhas estáveis.
- `src/screens/PartituraScreen.ssr.test.mjs` — SSR do teclado com `whiteCount`, clamp do topo e contrato do layout estável.

---

### Task 1: Geometria — teclas visíveis, faixa por brancas e limite do topo

**Files:**
- Modify: `src/lib/keyboardGeometry.js`
- Test: `src/lib/keyboardGeometry.test.js`

**Interfaces:**
- Consumes: `WHITE_PITCHES`, `BLACK_PITCHES` (já existem no arquivo).
- Produces:
  - `PIANO_KEY_WIDTH: 28`
  - `MIN_VISIBLE_WHITE_KEYS: 14`
  - `MAX_WHITE_KEYS: 52`
  - `teclasVisiveis(largura: number) -> { keyWidth: number, whiteCount: number }`
  - `buildKeysForWhiteCount(startMidi: number, whiteCount: number) -> { whiteKeys: number[], blackKeys: Array<{ midi: number, whitesBefore: number }> }`
  - `maxStartMidi(whiteCount: number) -> number`

- [ ] **Step 1: Escrever os testes que falham**

No topo de `src/lib/keyboardGeometry.test.js`, acrescente os nomes novos ao import existente:

```js
import {
  BLACK_KEY_WIDTH_RATIO,
  MAX_WHITE_KEYS,
  MIN_VISIBLE_WHITE_KEYS,
  PIANO_KEY_WIDTH,
  buildKeys,
  buildKeysForWhiteCount,
  geometriaDoTeclado,
  maxStartMidi,
  teclasVisiveis,
} from "./keyboardGeometry.js";
```

No fim do arquivo, adicione:

```js
// ---- teclasVisiveis: largura → contagem de brancas ------------------------

test("teclasVisiveis: largura inválida/zero usa o padrão de 2 oitavas a 28 px", () => {
  for (const largura of [0, -10, Number.NaN, undefined, null, "x"]) {
    assert.deepEqual(teclasVisiveis(largura), {
      keyWidth: PIANO_KEY_WIDTH,
      whiteCount: MIN_VISIBLE_WHITE_KEYS,
    });
  }
});

test("teclasVisiveis: telas estreitas mantêm 14 brancas e encolhem a tecla", () => {
  const caso = teclasVisiveis(312);
  assert.equal(caso.whiteCount, 14);
  assert.ok(Math.abs(caso.keyWidth - 312 / 14) < 1e-9);
});

test("teclasVisiveis: a partir de 392 px a tecla fica fixa em 28 px e entram mais oitavas", () => {
  assert.deepEqual(teclasVisiveis(392), { keyWidth: 28, whiteCount: 14 });
  assert.deepEqual(teclasVisiveis(744), { keyWidth: 28, whiteCount: 26 });
  assert.deepEqual(teclasVisiveis(984), { keyWidth: 28, whiteCount: 35 });
  assert.deepEqual(teclasVisiveis(1464), { keyWidth: 28, whiteCount: 52 });
});

test("teclasVisiveis: nunca passa do piano inteiro (52 brancas)", () => {
  assert.equal(teclasVisiveis(4000).whiteCount, MAX_WHITE_KEYS);
  assert.equal(MAX_WHITE_KEYS, 52);
});

test("teclasVisiveis: largura real da branca fica entre 28 e 29 px no desktop", () => {
  for (const largura of [392, 744, 984, 1464]) {
    const { whiteCount } = teclasVisiveis(largura);
    const px = largura / whiteCount;
    assert.ok(px >= 28 && px < 29, `${largura}: ${px}`);
  }
});

// ---- buildKeysForWhiteCount: faixa por contagem de brancas ----------------

test("buildKeysForWhiteCount: começo em branca equivale ao buildKeys por oitavas", () => {
  assert.deepEqual(buildKeysForWhiteCount(48, 14), buildKeys(48, 2));
});

test("buildKeysForWhiteCount: conta exata de brancas e pretas entre elas", () => {
  const { whiteKeys, blackKeys } = buildKeysForWhiteCount(60, 14);
  assert.equal(whiteKeys.length, 14);
  assert.equal(whiteKeys[0], 60); // C4
  assert.equal(whiteKeys.at(-1), 83); // B5
  assert.equal(blackKeys.length, 10);
  assert.deepEqual(blackKeys[0], { midi: 61, whitesBefore: 1 });
});

test("buildKeysForWhiteCount: piano inteiro A0–C8 = 52 brancas e 36 pretas", () => {
  const { whiteKeys, blackKeys } = buildKeysForWhiteCount(21, 52);
  assert.equal(whiteKeys.length, 52);
  assert.equal(whiteKeys[0], 21);
  assert.equal(whiteKeys.at(-1), 108);
  assert.equal(blackKeys.length, 36);
});

test("buildKeysForWhiteCount: faixa no topo termina em C8 sem passar dele", () => {
  const { whiteKeys, blackKeys } = buildKeysForWhiteCount(86, 14);
  assert.equal(whiteKeys.length, 14);
  assert.equal(whiteKeys.at(-1), 108);
  assert.ok(blackKeys.every((k) => k.midi < 108));
});

test("buildKeysForWhiteCount: contagem inválida usa 14; acima do disponível para no topo", () => {
  assert.equal(buildKeysForWhiteCount(60, 0).whiteKeys.length, 14);
  assert.equal(buildKeysForWhiteCount(60, Number.NaN).whiteKeys.length, 14);
  const topo = buildKeysForWhiteCount(60, 999);
  assert.ok(topo.whiteKeys.length <= 52);
  assert.equal(topo.whiteKeys.at(-1), 108);
});

// ---- maxStartMidi: limite para a faixa caber até C8 ----------------------

test("maxStartMidi: devolve a primeira branca que ainda cabe até C8", () => {
  assert.equal(maxStartMidi(14), 86); // D6
  assert.equal(maxStartMidi(35), 50); // D3
  assert.equal(maxStartMidi(52), 21); // A0
  assert.equal(maxStartMidi(1), 108); // C8
});

test("maxStartMidi: inválido não restringe (A0)", () => {
  assert.equal(maxStartMidi(0), 21);
  assert.equal(maxStartMidi(Number.NaN), 21);
});

test("maxStartMidi: com o início máximo, a faixa tem exatamente N brancas até C8", () => {
  for (const n of [14, 21, 35, 52]) {
    const inicio = maxStartMidi(n);
    const { whiteKeys } = buildKeysForWhiteCount(inicio, n);
    assert.equal(whiteKeys.length, n, `n=${n}`);
    assert.equal(whiteKeys.at(-1), 108);
  }
});
```

- [ ] **Step 2: Rodar os testes e confirmar que falham**

Run: `node --test src/lib/keyboardGeometry.test.js`
Expected: FAIL — `teclasVisiveis`, `buildKeysForWhiteCount`, `maxStartMidi`, `MAX_WHITE_KEYS`, `MIN_VISIBLE_WHITE_KEYS` e `PIANO_KEY_WIDTH` não existem.

- [ ] **Step 3: Implementar as funções puras**

Em `src/lib/keyboardGeometry.js`, depois das constantes existentes, adicione as três constantes e a lista de brancas do piano:

```js
/** Largura nominal da tecla branca, em pixels, no desktop. */
export const PIANO_KEY_WIDTH = 28;

/** Mínimo de teclas brancas visíveis: 2 oitavas. */
export const MIN_VISIBLE_WHITE_KEYS = 14;

/** As 52 teclas brancas do piano A0–C8, na ordem. */
const PIANO_WHITE_KEYS = (() => {
  const keys = [];
  for (let midi = 21; midi <= 108; midi += 1) {
    if (WHITE_PITCHES.includes(((midi % 12) + 12) % 12)) keys.push(midi);
  }
  return keys;
})();

/** O piano inteiro: 52 teclas brancas (A0–C8). */
export const MAX_WHITE_KEYS = PIANO_WHITE_KEYS.length;
```

`teclasVisiveis`: converta com `Number(largura)`. Inválida/≤0 → `{ keyWidth: 28, whiteCount: 14 }`. Se `largura >= 14 * 28`, `whiteCount = min(52, floor(largura / 28))` e `keyWidth = 28`. Senão, `whiteCount = 14` e `keyWidth = largura / 14`.

`maxStartMidi`: `n = round(Number(whiteCount))`; inválido/≤0 → `PIANO_WHITE_KEYS[0]` (21); senão limite `n` a `[1, 52]` e devolva `PIANO_WHITE_KEYS[PIANO_WHITE_KEYS.length - n]`.

`buildKeysForWhiteCount`:
- `total = round(Number(whiteCount))`; inválido/≤0 → `MIN_VISIBLE_WHITE_KEYS`; limite a `[1, MAX_WHITE_KEYS]`.
- `primeiro` = `startMidi` arredondado e limitado a `[21, 108]`; avance até a primeira branca (`WHITE_PITCHES`).
- Colete brancas de `primeiro` até 108 até ter `total` (ou até C8).
- `ultima = whiteKeys.at(-1)`; colete as pretas com `midi` em `(primeiro, ultima)`; `whitesBefore` = quantidade de brancas menores que `midi`.
- Devolva `{ whiteKeys, blackKeys }`.

- [ ] **Step 4: Rodar os testes e confirmar que passam**

Run: `node --test src/lib/keyboardGeometry.test.js`
Expected: PASS (todos os testes do arquivo).

- [ ] **Step 5: Commit**

```bash
git add src/lib/keyboardGeometry.js src/lib/keyboardGeometry.test.js
git commit -m "feat(midi): geometria do teclado por contagem de brancas (teclas de 28 px)"
```

---

### Task 2: Componentes passam a receber `whiteCount`

**Files:**
- Modify: `src/components/PianoKeyboard.jsx`
- Modify: `src/components/FallingNotes.jsx`
- Modify: `src/components/TheoryKeyboard.jsx`
- Test: `src/screens/PartituraScreen.ssr.test.mjs` (novo teste SSR do `PianoKeyboard`)

**Interfaces:**
- Consumes: `buildKeysForWhiteCount` da Task 1.
- Produces: `PianoKeyboard` e `FallingNotes` aceitam `whiteCount: number = 14` no lugar de `octaves`. `TheoryKeyboard` renderiza 14 brancas.

- [ ] **Step 1: Escrever o teste SSR que falha**

No fim de `src/screens/PartituraScreen.ssr.test.mjs`, adicione:

```js
test("SSR PianoKeyboard: whiteCount define exatamente o número de teclas brancas", { timeout: 60000 }, () => {
  const entry = `
const React = require("react");
const { renderToString } = require("react-dom/server");
const { PianoKeyboard } = require(${JSON.stringify(join(ROOT, "src/components/PianoKeyboard.jsx"))});
const html14 = renderToString(React.createElement(PianoKeyboard, { startMidi: 60, whiteCount: 14 }));
const html21 = renderToString(React.createElement(PianoKeyboard, { startMidi: 60, whiteCount: 21 }));
const html52 = renderToString(React.createElement(PianoKeyboard, { startMidi: 21, whiteCount: 52 }));
process.stdout.write(JSON.stringify({ html14, html21, html52 }));
`;

  const data = JSON.parse(bundleAndRun(entry));
  const brancas = (html) => (html.match(/min-h-24/g) || []).length;

  assert.equal(brancas(data.html14), 14);
  assert.equal(brancas(data.html21), 21);
  assert.equal(brancas(data.html52), 52);

  // Com 14 brancas a partir de C4, a faixa termina em B5.
  assert.ok(data.html14.includes('aria-label="C4"'));
  assert.ok(data.html14.includes('aria-label="B5"'));
  assert.ok(!data.html14.includes('aria-label="C6"'));
});
```

- [ ] **Step 2: Rodar e confirmar que falha**

Run: `node --test src/screens/PartituraScreen.ssr.test.mjs`
Expected: FAIL no teste novo — `whiteCount` ainda é ignorado, então `html21` e `html52` continuam com 14 brancas.

- [ ] **Step 3: Trocar a prop nos componentes**

`src/components/PianoKeyboard.jsx`:
- Troque o import `buildKeys` por `buildKeysForWhiteCount`.
- Na assinatura, troque `octaves = 2` por `whiteCount = 14`.
- Troque `buildKeys(startMidi, octaves)` por `buildKeysForWhiteCount(startMidi, whiteCount)`.

`src/components/FallingNotes.jsx`:
- Mesmo import e mesma troca.
- Na assinatura, troque `octaves = 2` por `whiteCount = 14`; atualize o JSDoc de `octaves` para `whiteCount`.
- Troque `buildKeys(startMidi, octaves)` por `buildKeysForWhiteCount(startMidi, whiteCount)`.

`src/components/TheoryKeyboard.jsx` (linha ~214):
```jsx
<PianoKeyboard startMidi={60} whiteCount={14} highlight={highlighted} />
```

- [ ] **Step 4: Rodar e confirmar que passa**

Run: `node --test src/screens/PartituraScreen.ssr.test.mjs`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/components/PianoKeyboard.jsx src/components/FallingNotes.jsx src/components/TheoryKeyboard.jsx src/screens/PartituraScreen.ssr.test.mjs
git commit -m "feat(midi): teclado e notas caindo por whiteCount"
```

---

### Task 3: Tela usa a largura medida e clampa o início no topo do piano

**Files:**
- Modify: `src/screens/PartituraScreen.jsx`
- Test: `src/screens/PartituraScreen.ssr.test.mjs`

**Interfaces:**
- Consumes: `teclasVisiveis` e `maxStartMidi` da Task 1; `whiteCount` da Task 2.
- Produces: `startTeclado` sempre dentro de `[21, maxStartMidi(whiteCount)]`; `PianoKeyboard` e `FallingNotes` recebem `whiteCount`; setas de navegação usam o limite dinâmico.

- [ ] **Step 1: Escrever o teste SSR que falha**

Perto de `PATTERN` em `src/screens/PartituraScreen.ssr.test.mjs`, adicione:

```js
const HIGH_PATTERN = {
  ...PATTERN,
  id: "teste-midi-agudo",
  voices: [
    {
      hand: "right",
      notes: [
        { step: 0, dur: 4, midi: [107], vel: 1, accent: false, every: null, tie: null, notation: null },
      ],
    },
  ],
  chords: [],
};
```

No fim do arquivo, adicione:

```js
test("SSR PartituraScreen: janela do teclado clampa no topo do piano (não passa de C8)", { timeout: 60000 }, () => {
  const entry = `
const React = require("react");
const { renderToString } = require("react-dom/server");
const { PartituraScreen } = require(${JSON.stringify(join(ROOT, "src/screens/PartituraScreen.jsx"))});
const { normalizePattern } = require(${JSON.stringify(join(ROOT, "src/lib/pattern.js"))});

const pattern = normalizePattern(${JSON.stringify(HIGH_PATTERN)});
const html = renderToString(React.createElement(PartituraScreen, {
  pattern,
  onBack: () => {},
  onFinish: () => {},
}));

process.stdout.write(html);
`;

  const html = bundleAndRun(entry);
  const keyboardIndex = html.indexOf('aria-label="Teclado virtual"');
  const keyboardHtml = html.slice(keyboardIndex);

  // SSR não mede largura: o padrão é 14 brancas. A peça é aguda (B7), então
  // o início é clampado para a faixa ainda caber até C8 (D6..C8).
  assert.ok(keyboardHtml.includes('aria-label="D6"'), "primeira branca D6");
  assert.ok(keyboardHtml.includes('aria-label="C8"'), "última branca C8");
  assert.ok(!keyboardHtml.includes('aria-label="C4"'), "não começa mais em C4");
});
```

- [ ] **Step 2: Rodar e confirmar que falha**

Run: `node --test src/screens/PartituraScreen.ssr.test.mjs`
Expected: FAIL — a tela ainda usa o teto antigo de oitavas e começa em C4.

- [ ] **Step 3: Trocar a janela de oitavas por `whiteCount`**

Em `src/screens/PartituraScreen.jsx`:
- Importe `teclasVisiveis` e `maxStartMidi` de `../lib/keyboardGeometry.js` (mantenha o `WHITE_PITCHES` local usado por `alignWhite`).
- Substitua o `useMemo` de `octavesTeclado` (linhas ~285–291) por:
```js
const { whiteCount } = useMemo(
  () => teclasVisiveis(larguraTeclado),
  [larguraTeclado],
);

const inicioMaximoTeclado = useMemo(
  () => maxStartMidi(whiteCount),
  [whiteCount],
);
```
- Substitua `startTeclado` (linhas ~296–302) por:
```js
const startTeclado = useMemo(
  () =>
    alignWhite(
      Math.max(21, Math.min(inicioTeclado, inicioMaximoTeclado)),
    ),
  [inicioTeclado, inicioMaximoTeclado],
);
```
- Depois dos estados `inicioTecladoTarget`/`inicioTeclado`, adicione o efeito que traz o alvo de volta quando a janela cresce:
```js
useEffect(() => {
  setInicioTecladoTarget((atual) => Math.min(atual, inicioMaximoTeclado));
}, [inicioMaximoTeclado]);
```
- Em `moverTeclado`, troque o teto fixo `61` por `inicioMaximoTeclado` e inclua a dependência:
```js
const moverTeclado = useCallback((delta) => {
  setInicioTecladoTarget((start) => {
    const alvo = alignWhite(start + delta * 12);
    return Math.max(21, Math.min(inicioMaximoTeclado, alvo));
  });
  // eslint-disable-next-line react-hooks/exhaustive-deps -- alignWhite é estável
}, [inicioMaximoTeclado]);
```
- Em `FallingNotes` e `PianoKeyboard`, troque `octaves={octavesTeclado}` por `whiteCount={whiteCount}`.
- Nas setas, troque `disabled={octavesTeclado >= 7 || inicioTecladoTarget <= 21}` por `disabled={inicioTecladoTarget <= 21}` e `disabled={octavesTeclado >= 7 || inicioTecladoTarget >= 108 - octavesTeclado * 12 + 1}` por `disabled={inicioTecladoTarget >= inicioMaximoTeclado}`.

- [ ] **Step 4: Rodar e confirmar que passa**

Run: `node --test src/screens/PartituraScreen.ssr.test.mjs`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/screens/PartituraScreen.jsx src/screens/PartituraScreen.ssr.test.mjs
git commit -m "feat(midi): teclado cresce em oitavas com teclas fixas e clampa no topo"
```

---

### Task 4: Barra de controles em linhas estáveis

**Files:**
- Modify: `src/screens/PartituraScreen.jsx`
- Test: `src/screens/PartituraScreen.ssr.test.mjs`

**Interfaces:**
- Consumes: nada das tasks anteriores além do JSX atual.
- Produces: marcadores `data-row="modo"`, `data-row="transporte"`, `data-slot="pausa"`, `data-acao="transporte"`, `data-acao="midi"`; status com `min-h-5`; larguras fixas nos rótulos dinâmicos.

- [ ] **Step 1: Escrever o teste SSR que falha**

No fim de `src/screens/PartituraScreen.ssr.test.mjs`, adicione:

```js
test("SSR PartituraScreen: controles em linhas estáveis (slot de pausa e status com altura)", { timeout: 60000 }, () => {
  const entry = `
const React = require("react");
const { renderToString } = require("react-dom/server");
const { PartituraScreen } = require(${JSON.stringify(join(ROOT, "src/screens/PartituraScreen.jsx"))});
const { normalizePattern } = require(${JSON.stringify(join(ROOT, "src/lib/pattern.js"))});

const pattern = normalizePattern(${JSON.stringify(PATTERN)});
const html = renderToString(React.createElement(PartituraScreen, {
  pattern,
  onBack: () => {},
  onFinish: () => {},
}));

process.stdout.write(html);
`;

  const html = bundleAndRun(entry);
  const tagFor = (marker) => {
    const i = html.indexOf(marker);
    assert.ok(i >= 0, `presente: ${marker}`);
    return html.slice(html.lastIndexOf("<", i), html.indexOf(">", i));
  };

  // Duas linhas de controle com papéis estáveis.
  assert.ok(html.includes('data-row="modo"'), "linha de modo/mãos/loop");
  assert.ok(html.includes('data-row="transporte"'), "linha de transporte");

  // O slot de pausa existe mesmo parado: Pausar/Continuar não deslocam nada.
  const slotTag = tagFor('data-slot="pausa"');
  assert.ok(/\bw-32\b/.test(slotTag), `slot com largura fixa: ${slotTag}`);

  // Status em linha própria, com altura reservada. O marcador é próprio do
  // módulo MIDI: o ScoreView também usa role="status" para o loading.
  const statusTag = tagFor('data-status="modulo-midi"');
  assert.ok(/\bmin-h-5\b/.test(statusTag), `status com altura reservada: ${statusTag}`);

  // Rótulos dinâmicos com largura fixa.
  const transporteTag = tagFor('data-acao="transporte"');
  assert.ok(/\bw-32\b/.test(transporteTag), `Começar/Parar com largura fixa: ${transporteTag}`);

  const midiTag = tagFor('data-acao="midi"');
  assert.ok(/\bw-64\b/.test(midiTag), `Conectar/Desconectar com largura fixa: ${midiTag}`);
});
```

- [ ] **Step 2: Rodar e confirmar que falha**

Run: `node --test src/screens/PartituraScreen.ssr.test.mjs`
Expected: FAIL — não existem `data-row`, `data-slot` nem as larguras fixas.

- [ ] **Step 3: Reestruturar o JSX**

Em `src/screens/PartituraScreen.jsx`, no bloco que hoje começa em `<div className="flex flex-wrap items-center gap-2">` (linha ~735) e termina no status (linha ~947):

1. Troque o contêiner externo por `<div className="space-y-2">`.
2. Coloque modo, mãos e loop dentro de `<div data-row="modo" className="flex flex-wrap items-center gap-2">`.
3. Coloque andamento, slider de BPM, volume, zoom, slot de pausa, Começar/Parar e MIDI dentro de `<div data-row="transporte" className="flex flex-wrap items-center gap-2">`.
4. Substitua os dois botões condicionais de pausa por um slot sempre renderizado:
```jsx
<div
  data-slot="pausa"
  className="flex h-11 w-32 shrink-0 items-center justify-center"
>
  {tocando && mode === "play" && estado?.status === "running" && (
    <Button onClick={handlePausarRetomar} variant="ghost" className="w-full px-2">
      <Pause className="h-4 w-4 shrink-0 mr-2" /> Pausar
    </Button>
  )}
  {estado?.status === "paused" && (
    <Button onClick={handlePausarRetomar} variant="ghost" className="w-full px-2">
      <Play className="h-4 w-4 shrink-0 mr-2" /> Continuar
    </Button>
  )}
</div>
```
5. No botão Começar/Parar, adicione `data-acao="transporte"` e troque `className="shrink-0"` por `className="w-32 shrink-0"`.
6. No botão MIDI, adicione `data-acao="midi"` e troque `className="h-11"` por `className="h-11 w-64 shrink-0 whitespace-nowrap"`.
7. Dê largura fixa aos números que podem ganhar dígito: no valor do BPM, `className="min-w-20 px-1 text-center font-mono text-sm font-bold tabular-nums text-slate-100"`; no valor do volume, `className="min-w-12 px-1 text-right font-mono text-sm font-bold tabular-nums text-slate-100"`.
8. Mova o status para fora da linha de transporte, logo depois dela, dentro do contêiner `space-y-2`. Use `data-status="modulo-midi"` para o teste SSR distinguir esse status do loading do `ScoreView` (que também tem `role="status"`):
```jsx
<p
  role="status"
  data-status="modulo-midi"
  className="min-h-5 text-[11px] text-slate-500"
>
  {statusLabel}
</p>
```
9. Mova também o aviso `!midiSuportado` para depois do status, mantendo o texto atual.

- [ ] **Step 4: Rodar e confirmar que passa**

Run: `node --test src/screens/PartituraScreen.ssr.test.mjs`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/screens/PartituraScreen.jsx src/screens/PartituraScreen.ssr.test.mjs
git commit -m "fix(midi): controles em linhas estáveis (pausa, status e rótulos sem deslocar)"
```

---

### Task 5: Verificação final (suíte, lint, build e smoke no navegador)

**Files:**
- Nenhum arquivo de produção. Só verificação.

- [ ] **Step 1: Suíte completa**

Run: `npm test`
Expected: 0 falhas (todos os testes, incluindo os novos).

- [ ] **Step 2: Lint**

Run: `npm run lint`
Expected: 0 erros (warnings pré-existentes são aceitáveis; nenhum erro novo).

- [ ] **Step 3: Build**

Run: `npm run build`
Expected: `✓ built in ...` sem erro.

- [ ] **Step 4: Smoke no navegador (dev server em `http://127.0.0.1:5173/`)**

Com uma peça do módulo MIDI aberta, meça no console do navegador:

```js
// Contagem de brancas e largura real da tecla.
const brancas = [...document.querySelectorAll('[aria-label="Teclado virtual"] button')]
  .filter((b) => b.className.includes("min-h-24"));
const caixa = document.querySelector('[aria-label="Teclado virtual"]').getBoundingClientRect();
({ brancas: brancas.length, larguraTecla: caixa.width / brancas.length });
```

Verifique:
- Em **1200 px** e **1920 px** de viewport: `larguraTecla` entre 28 e 29 px e mais brancas que as 14 do celular (idealmente 26–52).
- Em **390×844** e **844×390**: `document.documentElement.scrollWidth <= window.innerWidth` (sem scroll horizontal) e 14 brancas.
- Em repouso, tocando (Ouvir) e aguardando (Esperar): o `getBoundingClientRect().top` do botão `[data-acao="midi"]` e do status `[data-status="modulo-midi"]` é idêntico nos três estados (tolerância 0 px).
- Na aba "Notas caindo": as colunas das notas continuam sobre as teclas (conferência visual; a geometria é a mesma função).
- Alternar "Conectar/Desconectar teclado MIDI" não muda a largura do botão (já garantido por `w-64`; se não houver dispositivo MIDI, confira a classe no DOM).

- [ ] **Step 5: Registrar o que não foi verificado**

No relatório final, liste explicitamente: medição de tecla em larguras intermediárias não testadas, comportamento em navegador sem `ResizeObserver`, e qualquer item do smoke que não tenha sido executado.

---

## Self-Review

**Cobertura do spec:**
- Tecla fixa de 28 px e mais oitavas → Task 1 (`teclasVisiveis`) + Task 3 (tela).
- Mínimo de 2 oitavas em telas estreitas → Task 1 + Task 3.
- Teto no piano inteiro (52 brancas) → Task 1 + Task 3 (`maxStartMidi`).
- Alinhamento notas↔teclado → Task 2 (mesma `buildKeysForWhiteCount` nos dois componentes).
- Nada muda de posição durante a execução → Task 4 (linhas, slot, larguras fixas, status com `min-h`).
- `TheoryKeyboard` sem regressão → Task 2.
- Testes/lint/build/smoke → Task 5.

**Consistência de tipos:** `whiteCount` é sempre `number`; `teclasVisiveis` devolve `{ keyWidth, whiteCount }`; `maxStartMidi` devolve `number`; `buildKeysForWhiteCount` devolve `{ whiteKeys, blackKeys }` com a mesma forma de `buildKeys`. Os nomes usados na tela batem com os exportados na Task 1.

**Review Focus:** cada item tem teste ou verificação explícita — (1) e (2) nos testes de `teclasVisiveis`/`maxStartMidi` e no SSR `HIGH_PATTERN`; (3) no smoke de 390 px; (4) no teste SSR de layout + smoke de `y`; (5) no teste de largura inválida/zero; (6) no teste SSR do `PianoKeyboard` e no uso do `TheoryKeyboard`.
