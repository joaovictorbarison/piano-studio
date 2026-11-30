# Partituras eruditas tocáveis Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** As seis peças eruditas do catálogo abrem partitura tocável dentro do app, com armadura de bemóis correta, duas mãos nos pentagramas certos e crédito/licença das fontes embutidas.

**Architecture:** MIDIs de domínio público/licenciados viram arquivos estáticos em `public/scores/`; uma tabela pura (`eruditeScores.js`) liga cada `catalogId` ao arquivo, ao tom do catálogo, ao BPM de estudo, ao mapa de faixas e ao crédito. No clique, `PieceDetailScreen` faz `fetch` → `parseSmf` → `midiToPattern` e entrega o `Pattern` ao `PartituraScreen` já existente. `midiToPattern` ganha opções (nunca muda o default do MIDI pessoal) e `midiParaChave` passa a grafar bemóis quando a armadura pede.

**Tech Stack:** React 19, Vite 8, VexFlow 5, `node:test`, oxlint; nenhuma dependência nova.

**Spec:** `docs/superpowers/specs/2026-11-30-partituras-eruditas-tocaveis-design.md`

## Global Constraints

- **Nenhum commit, push ou PR sem consentimento explícito do João.** O step final de cada tarefa é "entrega testada, sem commit"; não executar `git commit`.
- `docs/ROTEIRO-TESTE.md` só ganha checkboxes depois de confirmação explícita do João.
- Não alterar `parseSmf()`, `pieceCatalog.js`, `pieceCatalog.test.js`, `handlePlayMidi`, `AppState`, backup JSON nem esquema do Supabase.
- O catálogo é a fonte autoritativa de `tonic`/`mode`; o meta `0x59` não decide a armadura. O BPM de estudo do catálogo vence o BPM gravado no MIDI.
- Sem PDF nesta fatia; sem dinâmicas, pedal ou ligaduras de frase.
- CC BY-SA 3.0 DE (Cotovia) e CC BY-SA 2.5 (Marcha) exigem crédito, link da licença e registro das adaptações.
- Comandos: `npm test` (`node --test`), `npm run lint` (0 erros), `npm run build` (✓).

## Review Focus

- **Faixa 0 sem notas:** se o mapa não for aplicado, o pentagrama inferior fica vazio — teste de `handMap` na Task 3 cobre as seis configurações e exige duas vozes não vazias.
- **Tom com bemóis:** Fá maior (1) e Sol menor (2) não podem virar sustenidos; e acidente cromático fora da armadura (F♯ em Sol menor, E♭ em Fá maior) não pode virar bemol indevido — testes na Task 4 com os valores exatos.
- **BPM da Cotovia:** o MIDI diz 37, o catálogo diz 108 — teste na Task 2.
- **Arquivo embutido ausente ou caminho errado:** teste na Task 1 verifica `existsSync` para os seis `src`; falha de `fetch` em tempo de clique é verificada no navegador na Task 6 (erro no cartão, sem tela quebrada).
- **MIDI pessoal do aluno:** o conversor sem `options` continua idêntico — teste de default na Task 3 mais `npm test` completo na Task 6.
- **Crédito CC BY-SA visível:** teste SSR na Task 5 procura o texto e o link da licença na tela da peça.

---

### Task 1: Arquivos embutidos e tabela `eruditeScores`

**Files:**
- Create: `public/scores/preludio-em-do-bwv-846.mid`
- Create: `public/scores/traumerei.mid`
- Create: `public/scores/gymnopedie-no-1.mid`
- Create: `public/scores/cotovia-as-estacoes.mid`
- Create: `public/scores/cancao-francesa-antiga.mid`
- Create: `public/scores/marcha-dos-soldados-op68.mid`
- Create: `src/data/eruditeScores.js`
- Create: `src/data/eruditeScores.test.js`
- Create: `docs/CREDITOS-PARTITURAS.md`

**Interfaces:**
- Consumes: `src/data/pieceCatalog.js` (`PIECE_CATALOG`, só no teste, para comparar `bpm`); `piece.catalogId` do modelo salvo.
- Produces: `ERUDITE_SCORES` (array de 6 objetos) e `getEruditeScore(catalogId) → objeto|null` de `src/data/eruditeScores.js`. Cada objeto tem exatamente: `catalogId`, `src` (começa com `/scores/`), `tonic`, `mode`, `bpm`, `handMap` (índice de faixa → `"left"|"right"|"ignore"`), `credit`, `license`, `licenseUrl`, `sourceUrl`.

- [ ] **Step 1: Escrever o teste que falha**

Em `src/data/eruditeScores.test.js`, importar `existsSync` de `node:fs`, `join` de `node:path`, `fileURLToPath` de `node:url`, definir `ROOT = fileURLToPath(new URL("../..", import.meta.url))` e usar:

```js
import { ERUDITE_SCORES, getEruditeScore } from "./eruditeScores.js";
import { PIECE_CATALOG } from "./pieceCatalog.js";

const ESPERADO = [
  ["preludio-em-do-bwv-846", "C", "major", 80, { 1: "left", 2: "right" }],
  ["traumerei", "F", "major", 66, { 1: "right", 2: "left" }],
  ["gymnopedie-no-1", "D", "major", 60, { 1: "right", 2: "left" }],
  ["cotovia-as-estacoes", "G", "minor", 108, { 1: "right", 2: "left" }],
  ["cancao-francesa-antiga", "G", "minor", 100, { 1: "right", 2: "left" }],
  ["marcha-dos-soldados-op68", "G", "major", 112, { 1: "right", 3: "left" }],
];

test("seis partituras embutidas, com arquivo presente e metadados do catálogo", () => {
  assert.equal(ERUDITE_SCORES.length, 6);
  for (const [id, tonic, mode, bpm, maos] of ESPERADO) {
    const score = getEruditeScore(id);
    assert.ok(score, id);
    assert.equal(score.tonic, tonic, id);
    assert.equal(score.mode, mode, id);
    assert.equal(score.bpm, bpm, id);
    assert.equal(score.bpm, PIECE_CATALOG.find((p) => p.id === id).bpm, id);
    assert.ok(existsSync(join(ROOT, "public", score.src.replace(/^\//, ""))), id);
    assert.ok(score.credit && score.license && score.licenseUrl && score.sourceUrl, id);
    assert.deepEqual(score.handMap, { 0: "ignore", ...maos, ...(id === "marcha-dos-soldados-op68" ? { 2: "ignore" } : {}) }, id);
  }
  assert.equal(getEruditeScore("minueto-em-sol"), null);
});
```

- [ ] **Step 2: Rodar o teste e verificar que falha**

Run: `node --test src/data/eruditeScores.test.js`
Expected: FAIL — módulo `./eruditeScores.js` não encontrado.

- [ ] **Step 3: Copiar os MIDIs e criar o módulo e os créditos**

Copiar os arquivos já baixados em `/private/var/folders/h6/g60wt7z52590h39snx736qb00000gp/T/opencode/eruditas-recon/` (se algum faltar, usar as URLs exatas da seção "Fontes conferidas" do spec):

```bash
cp .../bach.mid                 public/scores/preludio-em-do-bwv-846.mid
cp .../traumerei.mid            public/scores/traumerei.mid
cp .../gymnopie.mid             public/scores/gymnopedie-no-1.mid
cp .../cotovia-pianomidi.mid    public/scores/cotovia-as-estacoes.mid
cp .../french.mid               public/scores/cancao-francesa-antiga.mid
cp .../marcha.mid               public/scores/marcha-dos-soldados-op68.mid
```

Em `eruditeScores.js`, exportar `ERUDITE_SCORES` com os seis objetos acima e `getEruditeScore(catalogId)` (`ERUDITE_SCORES.find(...) ?? null`). Valores fixos por peça:

| `catalogId` | `src` | crédito | licença / URL | `sourceUrl` |
|---|---|---|---|---|
| `preludio-em-do-bwv-846` | `/scores/preludio-em-do-bwv-846.mid` | `Mutopia Project (domínio público)` | `Domínio público` / `https://www.mutopiaproject.org/legal.html#publicdomain` | `https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=5` |
| `traumerei` | `/scores/traumerei.mid` | `Mutopia Project (domínio público)` | `Domínio público` / `https://www.mutopiaproject.org/legal.html#publicdomain` | `https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=504` |
| `gymnopedie-no-1` | `/scores/gymnopedie-no-1.mid` | `Mutopia Project (domínio público)` | `Domínio público` / `https://www.mutopiaproject.org/legal.html#publicdomain` | `https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=37` |
| `cotovia-as-estacoes` | `/scores/cotovia-as-estacoes.mid` | `Bernd Krueger / piano-midi.de` | `CC BY-SA 3.0 DE` / `https://creativecommons.org/licenses/by-sa/3.0/de/deed.en` | `https://www.piano-midi.de/tschai.htm` |
| `cancao-francesa-antiga` | `/scores/cancao-francesa-antiga.mid` | `Mutopia Project (domínio público)` | `Domínio público` / `https://www.mutopiaproject.org/legal.html#publicdomain` | `https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=2080` |
| `marcha-dos-soldados-op68` | `/scores/marcha-dos-soldados-op68.mid` | `Mutopia Project / Philippe Hézaine` | `CC BY-SA 2.5` / `https://creativecommons.org/licenses/by-sa/2.5/` | `https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=650` |

Em `docs/CREDITOS-PARTITURAS.md`: lista as seis fontes com os mesmos crédito/licença/URLs e uma linha dizendo que os `Pattern`s gerados pelo app são adaptações dessas edições, redistribuídas sob a mesma licença quando CC BY-SA.

- [ ] **Step 4: Rodar o teste e verificar que passa**

Run: `node --test src/data/eruditeScores.test.js`
Expected: PASS (1 teste).

- [ ] **Step 5: Entregar sem commit**

Não executar `git commit`.

### Task 2: `midiToPattern` com `tonic`, `mode` e `bpm` por opção

**Files:**
- Modify: `src/lib/midiToPattern.js:52-65`, `src/lib/midiToPattern.js:119-130`
- Test: `src/lib/midiToPattern.test.js`

**Interfaces:**
- Consumes: `normalizePattern` de `src/lib/pattern.js` (já preserva `tonic`, `mode`, `bpm`); helper `parsedDoisAcks` do próprio arquivo de teste.
- Produces: `midiToPattern(parsed, options = {})` passando a aceitar `options.tonic` (string), `options.mode` (string), `options.bpm` (número); sem `options`, `tonic`/`mode` ficam `null` e `bpm` continua o do arquivo.

- [ ] **Step 1: Escrever os testes que falham**

Acrescentar a `src/lib/midiToPattern.test.js`:

```js
test("options preenchem tonic/mode e o bpm de estudo vence o do MIDI", () => {
  const parsed = parsedDoisAcks({
    bpm: 37,
    notes: [
      { midi: 48, startTick: 0, durTick: 240, velocity: 90, track: 0 },
      { midi: 60, startTick: 240, durTick: 240, velocity: 90, track: 1 },
    ],
  });

  const pattern = midiToPattern(parsed, {
    title: "Cotovia", tonic: "G", mode: "minor", bpm: 108,
  });

  assert.equal(pattern.tonic, "G");
  assert.equal(pattern.mode, "minor");
  assert.equal(pattern.bpm, 108);
});

test("sem options, tonic/mode continuam nulos e o bpm vem do arquivo", () => {
  const parsed = parsedDoisAcks({
    bpm: 70,
    notes: [{ midi: 60, startTick: 0, durTick: 240, velocity: 90, track: 1 }],
  });
  const pattern = midiToPattern(parsed, { title: "Aluno" });
  assert.equal(pattern.tonic, null);
  assert.equal(pattern.mode, null);
  assert.equal(pattern.bpm, 70);
});
```

- [ ] **Step 2: Rodar os testes e verificar que falham**

Run: `node --test src/lib/midiToPattern.test.js`
Expected: FAIL no primeiro teste (`pattern.tonic` é `null`, `pattern.bpm` é `37`).

- [ ] **Step 3: Implementar as opções em `midiToPattern`**

Atualizar o JSDoc de `options` e o objeto passado a `normalizePattern`: `tonic: options?.tonic ?? null`, `mode: options?.mode ?? null`, `bpm: Math.round(Number(options?.bpm) || Number(parsed?.bpm) || 120)`. Manter `title`, `timeSignature`, `bars` e `voices` como estão.

- [ ] **Step 4: Rodar os testes e verificar que passam**

Run: `node --test src/lib/midiToPattern.test.js`
Expected: PASS (todos, inclusive os testes pré-existentes de quantização/percussão).

- [ ] **Step 5: Entregar sem commit**

Não executar `git commit`.

### Task 3: `options.handMap` para as duas mãos

**Files:**
- Modify: `src/lib/midiToPattern.js:34-50`, `src/lib/midiToPattern.js:79-101`
- Test: `src/lib/midiToPattern.test.js`

**Interfaces:**
- Consumes: `ERUDITE_SCORES` e `getEruditeScore` da Task 1; `parsedDoisAcks` do arquivo de teste.
- Produces: `options.handMap` como objeto `{ [track: number]: "left"|"right"|"ignore" }`. Quando presente, **só as faixas listadas como `left`/`right` entram no Pattern**; faixas `ignore` ou ausentes são descartadas. Quando ausente, a regra atual permanece intacta.

- [ ] **Step 1: Escrever os testes que falham**

Importar `ERUDITE_SCORES` de `../data/eruditeScores.js` no topo e acrescentar:

```js
test("handMap ignora faixas de controle e coloca cada mão na faixa certa", () => {
  const parsed = parsedDoisAcks({
    notes: [
      { midi: 36, startTick: 0, durTick: 240, velocity: 90, track: 0 },
      { midi: 60, startTick: 0, durTick: 240, velocity: 90, track: 1 },
      { midi: 67, startTick: 240, durTick: 240, velocity: 90, track: 2 },
      { midi: 72, startTick: 480, durTick: 240, velocity: 90, track: 3 },
    ],
  });

  const pattern = midiToPattern(parsed, {
    title: "Marcha",
    handMap: { 0: "ignore", 1: "right", 2: "ignore", 3: "left" },
  });

  assert.deepEqual(pattern.voices.find((v) => v.hand === "left").notes.map((n) => n.midi), [[72]]);
  assert.deepEqual(pattern.voices.find((v) => v.hand === "right").notes.map((n) => n.midi), [[60]]); // faixa 2 é "ignore"
});

test("cada handMap das seis peças deixa as duas mãos com notas", () => {
  for (const score of ERUDITE_SCORES) {
    const tracks = Object.keys(score.handMap).map(Number);
    const parsed = parsedDoisAcks({
      notes: tracks.map((track) => ({
        midi: 48 + track, startTick: 0, durTick: 240, velocity: 90, track,
      })),
    });
    const pattern = midiToPattern(parsed, { title: score.catalogId, handMap: score.handMap });
    assert.ok(pattern.voices.find((v) => v.hand === "left")?.notes.length, score.catalogId);
    assert.ok(pattern.voices.find((v) => v.hand === "right")?.notes.length, score.catalogId);
  }
});
```

- [ ] **Step 2: Rodar os testes e verificar que falham**

Run: `node --test src/lib/midiToPattern.test.js`
Expected: FAIL — o primeiro teste devolve as notas das faixas 0, 1, 2 e 3 na mão direita.

- [ ] **Step 3: Implementar `handMap`**

Em `maoDa`, aceitar um quarto parâmetro `handMap`; quando ele existe, devolver `handMap[nota.track]` (a função só é chamada para faixas válidas). No laço de notas de `midiToPattern`, quando `handMap` existe, `continue` se `handMap[String(nota.track)]` não for `"left"` nem `"right"`; ao chamar `maoDa`, passar o mapa. Com `handMap`, forçar `solo = false` (a divisão por registro não se aplica). Não tocar em `medianaInferior` nem no caminho sem `handMap`.

- [ ] **Step 4: Rodar os testes e verificar que passam**

Run: `node --test src/lib/midiToPattern.test.js`
Expected: PASS (inclusive "duas faixas: faixa 0 → mão esquerda" e "solo: abaixo/igual da mediana").

- [ ] **Step 5: Entregar sem commit**

Não executar `git commit`.

### Task 4: Grafia de bemóis no pentagrama

**Files:**
- Modify: `src/lib/scoreViewConversion.js:112-118`
- Modify: `src/lib/scoreViewConversion.test.js`
- Modify: `src/components/ScoreView.jsx:306`

**Interfaces:**
- Consumes: `staff.key` de `patternToStaff` (`{ tonic: string, mode: string }`); `chaveParaVexflow` já existente em `ScoreView.jsx:74-78`.
- Produces: `midiParaChave(midi, key)` com `key` opcional; sem `key`, comportamento idêntico ao atual. Com `key`, usa bemol só para letras alteradas pela armadura.

- [ ] **Step 1: Escrever os testes que falham**

Acrescentar a `src/lib/scoreViewConversion.test.js`:

```js
test("midiParaChave grafia bemóis da armadura e mantém cromáticos com sustenido", async () => {
  const { midiParaChave } = await import("./scoreViewConversion.js");
  const Gm = { tonic: "G", mode: "minor" }; // Si♭, Mi♭
  const F = { tonic: "F", mode: "major" };  // só Si♭
  const D = { tonic: "D", mode: "major" };  // F♯, C♯
  const G = { tonic: "G", mode: "major" };  // só F♯

  assert.equal(midiParaChave(58, Gm), "bb/3");
  assert.equal(midiParaChave(63, Gm), "eb/4");
  assert.equal(midiParaChave(70, Gm), "bb/4");
  assert.equal(midiParaChave(66, Gm), "f#/4");
  assert.equal(midiParaChave(70, F), "bb/4");
  assert.equal(midiParaChave(63, F), "d#/4");
  assert.equal(midiParaChave(66, F), "f#/4");
  assert.equal(midiParaChave(66, D), "f#/4");
  assert.equal(midiParaChave(61, D), "c#/4");
  assert.equal(midiParaChave(63, D), "d#/4");
  assert.equal(midiParaChave(66, G), "f#/4");
  assert.equal(midiParaChave(61, G), "c#/4");
  assert.equal(midiParaChave(61, { tonic: "C", mode: "major" }), "c#/4");
  assert.equal(midiParaChave(61), "c#/4");
});
```

- [ ] **Step 2: Rodar o teste e verificar que falha**

Run: `node --test src/lib/scoreViewConversion.test.js`
Expected: FAIL em `midiParaChave(58, Gm)` — devolve `a#/3`.

- [ ] **Step 3: Implementar a grafia sensível à armadura**

Em `scoreViewConversion.js`, manter a tabela de nomes com sustenido como fallback e acrescentar uma tabela de nomes com bemol (`c`, `db`, `d`, `eb`, `e`, `f`, `gb`, `g`, `ab`, `a`, `bb`, `b`). Derivar `fifths` de `key` por uma tabela pequena indexada por `${tonic}/${mode}`: `C/major → 0`, `F/major → -1`, `G/minor → -2`, `D/major → 2`, `G/major → 1` (sem `key`, `fifths = 0`). Com `fifths < 0`, as letras da armadura são as primeiras `|fifths|` de `["b","e","a","d","g","c","f"]`; com `fifths > 0`, as primeiras `fifths` de `["f","c","g","d","a","e","b"]`. Escolher o nome com bemol apenas quando a letra do bemol estiver na lista da armadura; nos demais casos usar o nome com sustenido atual. Não alterar `decomporPassos`, `durParaVexflow` nem o cálculo da oitava.

- [ ] **Step 4: Passar `staff.key` no ScoreView**

Trocar `ScoreView.jsx:306` de `.map(midiParaChave)` por `.map((midi) => midiParaChave(midi, staff?.key))` — o `map` original passaria o índice como segundo argumento. Não mexer em `chaveParaVexflow` nem nos `addKeySignature`.

- [ ] **Step 5: Rodar os testes e verificar que passam**

Run: `node --test src/lib/scoreViewConversion.test.js && npm run lint`
Expected: PASS; lint sem erros.

- [ ] **Step 6: Conferir no navegador que o VexFlow não duplica acidente**

Com `npm run dev`, abrir uma peça em Sol menor e uma em Fá maior, verificar que a armadura mostra bemóis e que nenhuma nota da armadura ganha um bemol desenhado ao lado. Se houver duplicação, aplicar `Accidental.applyAccidentals` ou suprimir o acidente explícito **apenas no `ScoreView.jsx`**, sem mudar o contrato dos dados nem os testes desta tarefa.

- [ ] **Step 7: Entregar sem commit**

Não executar `git commit`.

### Task 5: Botão e crédito na tela da peça

**Files:**
- Modify: `src/screens/PieceDetailScreen.jsx:43-47`, `src/screens/PieceDetailScreen.jsx:67-96`, `src/screens/PieceDetailScreen.jsx:174-205`, `src/screens/PieceDetailScreen.jsx:302-317`
- Test: `src/screens/PieceDetailScreen.ssr.test.mjs` (novo; seguir o padrão de bundling com esbuild de `src/screens/LibraryScreen.ssr.test.mjs`)

**Interfaces:**
- Consumes: `getEruditeScore` da Task 1; `parseSmf` e `midiToPattern` já importados; `onOpenPatternDraft(pattern)` do `App.jsx:768`.
- Produces: `handlePlayEruditeScore` (interno ao componente) e a renderização condicional do botão e da linha de crédito.

- [ ] **Step 1: Escrever o teste SSR que falha**

Criar `src/screens/PieceDetailScreen.ssr.test.mjs` com o mesmo helper `render()` de `LibraryScreen.ssr.test.mjs`, chamando `renderToString(React.createElement(PieceDetailScreen, { piece, sessions: [], requestConfirm: () => {}, onBack: () => {}, onUpdate: () => {}, onDelete: () => {}, onOpenPattern: () => {}, onOpenPatternDraft: () => {} }))`. Usar `piece = { id: "p1", catalogId: "traumerei", title: "Träumerei", key: "Fá maior", bpm: 66, source: "public-domain", stage: "praticando", notes: "", attachments: [] }`.

```js
test("peça erudita mostra botão de partitura tocável e crédito da fonte", { timeout: 60000 }, () => {
  const html = renderPiece({ catalogId: "traumerei" });
  assert.match(html, /Ver partitura tocável/);
  assert.match(html, /Partitura:/);
  assert.match(html, /Domínio público/);
});

test("peça sem partitura embutida não mostra o botão nem o crédito", { timeout: 60000 }, () => {
  const html = renderPiece({ catalogId: "minueto-em-sol" });
  assert.doesNotMatch(html, /Ver partitura tocável/);
  assert.doesNotMatch(html, /Partitura:/);
});
```

- [ ] **Step 2: Rodar o teste e verificar que falha**

Run: `node --test src/screens/PieceDetailScreen.ssr.test.mjs`
Expected: FAIL — HTML não contém "Partitura:"; segundo teste pode passar.

- [ ] **Step 3: Implementar o botão e a linha de crédito**

Importar `getEruditeScore`; calcular `const eruditeScore = getEruditeScore(piece.catalogId);` no corpo do componente. Acrescentar `handlePlayEruditeScore`: limpa `attachmentError`, liga `openingAttachment`, faz `fetch(eruditeScore.src)`, `arrayBuffer()`, `parseSmf(new Uint8Array(...))`, `midiToPattern(parsed, { title: piece.title, ...eruditeScore })`, desliga o estado e chama `onOpenPatternDraft(pattern)`; em `catch`, desliga o estado e escreve a mensagem em `setAttachmentError` (nunca navegar para tela quebrada). Substituir o bloco do botão em `304-317` por: botão do MIDI embutido quando `eruditeScore && onOpenPatternDraft`, senão o botão atual de `piece.patternId`, senão nada; rótulo "Ver partitura tocável" / "Abrindo partitura…" com o ícone `Music`. Inserir depois dos badges (antes da descrição) a linha `"Partitura: {eruditeScore.credit} · {eruditeScore.license}"` com `<a href={eruditeScore.licenseUrl} target="_blank" rel="noreferrer">` e `sourceUrl` como segundo link. Não alterar `handlePlayMidi`.

- [ ] **Step 4: Rodar o teste e verificar que passa**

Run: `node --test src/screens/PieceDetailScreen.ssr.test.mjs`
Expected: PASS (2 testes).

- [ ] **Step 5: Entregar sem commit**

Não executar `git commit`.

### Task 6: Verificação completa

**Files:** nenhum (somente leitura e execução).

**Interfaces:**
- Consumes: saída das Tasks 1–5.
- Produces: evidência dos portões pedidos pelo João.

- [ ] **Step 1: Suíte e qualidade**

Run: `npm test && npm run lint && npm run build`
Expected: todos os testes passando; lint com 0 erros; build com ✓.

- [ ] **Step 2: Conferir arquivos no build**

Run: `ls dist/scores`
Expected: seis `.mid`, um por `catalogId`.

- [ ] **Step 3: Conferir as duas URLs**

Run: `curl -s -o /dev/null -w '%{http_code}\n' http://localhost:5173/` e o mesmo para `http://192.168.15.18:5173/`
Expected: `200` nas duas.

- [ ] **Step 4: Conferir no navegador, uma peça por vez**

Para cada um dos seis `catalogId`: adicionar ao repertório, abrir, clicar em "Ver partitura tocável", verificar armadura (BWV 846 nenhuma; Träumerei 1 bemol; Gymnopédie 2 sustenidos; Cotovia 2 bemóis; Canção Francesa 2 bemóis; Marcha 1 sustenido), pentagramas superior e inferior com notas e som no play nas abas Pentagrama / Notas caindo / Grade.

- [ ] **Step 5: Conferir crédito e falha controlada**

Nas seis peças, verificar a linha de crédito na tela; em Cotovia e Marcha, abrir o link da licença CC BY-SA. Renomear temporariamente um `.mid` em `public/scores/` e recarregar: o clique deve mostrar mensagem no bloco de erro, sem tela quebrada; restaurar o arquivo. Confirmar também que o MIDI pessoal anexado continua abrindo pelo botão antigo.

- [ ] **Step 6: Encerrar sem mexer no roteiro nem commitar**

`docs/ROTEIRO-TESTE.md` fica como está até o João confirmar; nenhum `git commit`, `push` ou PR.
