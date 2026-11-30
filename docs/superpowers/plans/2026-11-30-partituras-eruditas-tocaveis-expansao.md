# Expansão das partituras eruditas tocáveis Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Elevar de 11 para 18 o número de peças do catálogo marcadas e tocáveis, embutindo 7 MIDIs licenciados e fazendo o catálogo reconhecer partituras eruditas.

**Architecture:** `ERUDITE_SCORES` continua o registro único das partituras embutidas; `getEruditeScore(catalogId)` é a fonte da verdade usada pela tela da peça e, via `getCatalogPlayback`, pelo catálogo. O fluxo de play existente (`parseSmf` → `midiToPattern` → `onOpenPatternDraft`) permanece; apenas o conversor ganha duas fórmulas de compasso e a tabela de armadura ganha `Db/major`.

**Tech Stack:** React + Vite, VexFlow, `node:test`, esbuild para testes SSR, MIDIs do Mutopia Project.

**Spec:** `docs/superpowers/specs/2026-11-30-partituras-eruditas-tocaveis-expansao-design.md`

## Global Constraints

- 18 de 24 peças tocáveis: 5 com `patternId`, 6 já embutidas, 7 novas; 6 protegidas (`yesterday`, `imagine`, `garota-de-ipanema`, `carinhoso`, `choros-no-1`, `marina`) continuam apenas como link.
- Baixar somente `.mid`; nunca `.ly`, `.pdf` ou preview. Domínio público Mutopia: licença `Domínio público`, URL `https://www.mutopiaproject.org/legal.html#publicdomain`.
- Catálogo é autoritativo para `tonic`/`mode`; BPM de estudo do catálogo vence o BPM gravado no MIDI.
- `tonic` de Clair de Lune é `Db`; `FIFTHS_POR_ARMADURA["Db/major"] = -5`. F♯ cromático continua `f#`.
- Não alterar `parseSmf()`, `pieceCatalog.js`, `handlePlayMidi`, `AppState`, backup JSON, Supabase nem `docs/ROTEIRO-TESTE.md`.
- Nenhum commit, push ou PR: mudanças ficam no worktree até consentimento explícito do João.
- Sem dinâmicas, pedal ou ligaduras de frase.

## Review Focus

- Peça protegida nunca pode receber selo/botão de partitura tocável — teste em `catalogPlayability.test.js` com `yesterday`.
- BPM do MIDI diverge do catálogo (Greensleeves 160→90, The Entertainer 72→100, Minueto 140→108) — teste em `eruditeScores.test.js` compara `score.bpm` com `PIECE_CATALOG`.
- Fórmulas `3/8`/`9/8` não podem cair para `4/4` com compassos errados — teste em `midiToPattern.test.js`.
- Clair de Lune precisa de cinco bemóis e F♯ cromático não pode virar bemol — teste em `scoreViewConversion.test.js`.
- MIDI ausente/inválido não pode levar a tela quebrada — fluxo de erro já existe em `PieceDetailScreen`; verificação em navegador cobre o download dos 13 arquivos.

---

### Task 1: Compassos 3/8 e 9/8 no conversor

**Files:**
- Modify: `src/lib/midiToPattern.js:82-91`
- Modify: `src/lib/pattern.js:88-89,236-243`
- Test: `src/lib/midiToPattern.test.js`, `src/lib/pattern.test.js`

**Interfaces:**
- Consumes: nada de tasks anteriores.
- Produces: `midiToPattern(parsed, options)` inalterado na assinatura; `temposPorCompasso` passa a conter `"3/8": 6` e `"9/8": 18`; `beatsPerBar("3/8") === 1.5` e `beatsPerBar("9/8") === 4.5`, mantendo `2/4`→2, `3/4`→3, `4/4`→4 e desconhecido→4.

- [ ] **Step 1: Escrever testes que falham**

Em `src/lib/pattern.test.js`, acrescentar ao teste existente de `beatsPerBar`:

```js
  assert.equal(beatsPerBar("3/8"), 1.5);
  assert.equal(beatsPerBar("9/8"), 4.5);
  assert.equal(stepsPerBar({ timeSignature: "3/8", stepsPerBeat: 4 }), 6);
  assert.equal(stepsPerBar({ timeSignature: "9/8", stepsPerBeat: 4 }), 18);
```

Em `src/lib/midiToPattern.test.js`:

```js
test("compassos 3/8 e 9/8 usam 6 e 18 passos por compasso", () => {
  const m3 = {
    bpm: 72, timeSignature: "3/8", resolution: 480,
    tracks: [{ events: [] }, { events: [] }],
    notes: [{ midi: 60, startTick: 720, durTick: 720, velocity: 90, track: 1 }],
  };
  const p3 = midiToPattern(m3, { title: "3/8" });
  assert.equal(p3.timeSignature, "3/8");
  assert.equal(p3.bars, 2);

  const m9 = {
    bpm: 66, timeSignature: "9/8", resolution: 480,
    tracks: [{ events: [] }, { events: [] }],
    notes: [{ midi: 60, startTick: 0, durTick: 2160, velocity: 90, track: 1 }],
  };
  const p9 = midiToPattern(m9, { title: "9/8" });
  assert.equal(p9.timeSignature, "9/8");
  assert.equal(p9.bars, 1);
});
```

- [ ] **Step 2: Rodar e confirmar falha**

Run: `node --test src/lib/midiToPattern.test.js src/lib/pattern.test.js`
Expected: FAIL — `normalizePattern` reescreve `"3/8"`/`"9/8"` para `"4/4"` e `beatsPerBar` devolve 4 para fórmulas não listadas.

- [ ] **Step 3: Implementar**

Em `temposPorCompasso`, adicionar exatamente `"3/8": 6` e `"9/8": 18`. Em `src/lib/pattern.js`, incluir `"3/8"` e `"9/8"` em `PATTERN_TIME_SIGNATURES` e fazer `beatsPerBar` devolver `(numerador * 4) / denominador`; para `2/4`, `3/4`, `4/4` e assinaturas desconhecidas o resultado continua 2, 3, 4 e 4. Não mexer em `parseSmf`, `stepsPerBeat` nem na quantização. `ScoreView.jsx` não muda nesta tarefa: a verificação em navegador da Task 6 confirma as barras e a armadura.

- [ ] **Step 4: Rodar e confirmar passe**

Run: `node --test src/lib/midiToPattern.test.js src/lib/pattern.test.js`
Expected: PASS.

### Task 2: Armadura de Ré bemol maior

**Files:**
- Modify: `src/lib/scoreViewConversion.js:118-125`
- Test: `src/lib/scoreViewConversion.test.js:57-77`

**Interfaces:**
- Consumes: nada.
- Produces: `midiParaChave(midi, key)` com `FIFTHS_POR_ARMADURA["Db/major"] = -5`.

- [ ] **Step 1: Escrever teste que falha**

Dentro do teste existente `midiParaChave grafia bemóis da armadura e mantém cromáticos com sustenido`, acrescentar:

```js
  const Db = { tonic: "Db", mode: "major" };
  assert.equal(midiParaChave(61, Db), "db/4");
  assert.equal(midiParaChave(63, Db), "eb/4");
  assert.equal(midiParaChave(66, Db), "gb/4");
  assert.equal(midiParaChave(68, Db), "ab/4");
  assert.equal(midiParaChave(70, Db), "bb/4");
  assert.equal(midiParaChave(66, { tonic: "C", mode: "major" }), "f#/4");
```

- [ ] **Step 2: Rodar e confirmar falha**

Run: `node --test src/lib/scoreViewConversion.test.js`
Expected: FAIL — sem a entrada `Db/major`, MIDI 61 vira `c#/4`.

- [ ] **Step 3: Implementar**

Adicionar `"Db/major": -5` a `FIFTHS_POR_ARMADURA`, mantendo as cinco entradas existentes e a lógica de `midiParaChave`.

- [ ] **Step 4: Rodar e confirmar passe**

Run: `node --test src/lib/scoreViewConversion.test.js`
Expected: PASS.

### Task 3: Sete MIDIs e entradas em ERUDITE_SCORES

**Files:**
- Create: `public/scores/ode-a-alegria.mid`, `public/scores/fur-elise.mid`, `public/scores/greensleeves.mid`, `public/scores/minueto-em-sol.mid`, `public/scores/clair-de-lune.mid`, `public/scores/the-entertainer.mid`, `public/scores/brilha-brilha.mid`
- Modify: `src/data/eruditeScores.js:16-89`
- Test: `src/data/eruditeScores.test.js`, `src/screens/PieceDetailScreen.ssr.test.mjs`, `src/lib/midiToPattern.test.js` (exceção de Greensleeves no teste genérico de `handMap`)

**Interfaces:**
- Consumes: nada das tasks anteriores para os dados; Task 1 garante os compassos e Task 2 a armadura quando as partituras forem tocadas.
- Produces: 13 entradas em `ERUDITE_SCORES`; `getEruditeScore("minueto-em-sol")` passa a devolver objeto (não `null`).

- [ ] **Step 1: Baixar os MIDIs**

```bash
curl -fsSL -o public/scores/ode-a-alegria.mid https://www.mutopiaproject.org/ftp/BeethovenLv/ode/ode.mid
curl -fsSL -o public/scores/fur-elise.mid https://www.mutopiaproject.org/ftp/BeethovenLv/WoO59/fur_Elise_WoO59/fur_Elise_WoO59.mid
curl -fsSL -o public/scores/greensleeves.mid https://www.mutopiaproject.org/ftp/Traditional/Greensleaves/Greensleaves.mid
curl -fsSL -o public/scores/minueto-em-sol.mid https://www.mutopiaproject.org/ftp/BachJS/BWVAnh114/anna-magdalena-04/anna-magdalena-04.mid
curl -fsSL -o public/scores/clair-de-lune.mid https://www.mutopiaproject.org/ftp/DebussyC/L75/debussy_Ste_Bergamesq_Clair/debussy_Ste_Bergamesq_Clair.mid
curl -fsSL -o public/scores/the-entertainer.mid https://www.mutopiaproject.org/ftp/JoplinS/entertainer/entertainer.mid
curl -fsSL -o public/scores/brilha-brilha.mid https://www.mutopiaproject.org/ftp/MozartWA/KV265/guitar-duo-complete/guitar-duo-complete.mid
```

Conferir com `file public/scores/*.mid`: todos devem ser `Standard MIDI data`.

- [ ] **Step 2: Escrever testes que falham**

Em `eruditeScores.test.js`: trocar `assert.equal(ERUDITE_SCORES.length, 6)` por `13`; estender `ESPERADO` com as sete tuplas exatas:

```js
  ["ode-a-alegria", "C", "major", 100, { 1: "right", 2: "left" }],
  ["fur-elise", "A", "minor", 72, { 1: "right", 2: "left" }],
  ["greensleeves", "A", "minor", 90, { 1: "right" }],
  ["minueto-em-sol", "G", "major", 108, { 1: "right", 2: "left" }],
  ["clair-de-lune", "Db", "major", 66, { 1: "right", 2: "left" }],
  ["the-entertainer", "C", "major", 100, { 1: "right", 2: "left" }],
  ["brilha-brilha", "C", "major", 100, { 1: "right", 2: "left", 3: "ignore", 4: "ignore", 5: "ignore", 6: "ignore", 7: "ignore", 8: "ignore", 9: "ignore", 10: "ignore", 11: "ignore", 12: "ignore", 13: "ignore", 14: "ignore", 15: "ignore", 16: "ignore", 17: "ignore", 18: "ignore", 19: "ignore", 20: "ignore", 21: "ignore", 22: "ignore", 23: "ignore", 24: "ignore", 25: "ignore", 26: "ignore" }],
```

A asserção final vira `assert.ok(getEruditeScore("minueto-em-sol"))` e `assert.equal(getEruditeScore("yesterday"), null)`. Acrescentar, para as sete novas, `assert.equal(score.credit, "Mutopia Project (domínio público)")`, `assert.equal(score.license, "Domínio público")` e `assert.equal(score.licenseUrl, "https://www.mutopiaproject.org/legal.html#publicdomain")`, além de `sourceUrl` com o número de Mutopia indicado na tabela da Step 4.

Em `PieceDetailScreen.ssr.test.mjs`: trocar o caso negativo de `catalogId: "minueto-em-sol"` para `"yesterday"` e adicionar teste positivo com `minueto-em-sol` esperando `Ver partitura tocável` e `Partitura:`. Em `midiToPattern.test.js`, o teste genérico que percorre `ERUDITE_SCORES` continua exigindo mão direita para todas as partituras, mas pula a asserção de mão esquerda apenas para `greensleeves` (MIDI real com notas só na faixa 1); nenhuma produção é alterada.

- [ ] **Step 3: Rodar e confirmar falha**

Run: `node --test src/data/eruditeScores.test.js src/screens/PieceDetailScreen.ssr.test.mjs`
Expected: FAIL — `ERUDITE_SCORES.length` é 6 e a peça protegida ainda não é usada no caso negativo.

- [ ] **Step 4: Implementar as entradas**

Cada objeto em `ERUDITE_SCORES` segue a forma dos seis existentes (`catalogId`, `src`, `tonic`, `mode`, `bpm`, `handMap`, `credit`, `license`, `licenseUrl`, `sourceUrl`). Usar as constantes `MUTOPIA_LICENSE` e `MUTOPIA_LICENSE_URL` já definidas. Valores das novas entradas:

| `catalogId` | `src` | `tonic`/`mode` | `bpm` | `sourceUrl` | `handMap` |
|---|---|---|---|---|---|
| `ode-a-alegria` | `/scores/ode-a-alegria.mid` | `C`/`major` | 100 | `.../piece-info.cgi?id=528` | `{0:"ignore",1:"right",2:"left"}` |
| `fur-elise` | `/scores/fur-elise.mid` | `A`/`minor` | 72 | `.../piece-info.cgi?id=931` | `{0:"ignore",1:"right",2:"left"}` |
| `greensleeves` | `/scores/greensleeves.mid` | `A`/`minor` | 90 | `.../piece-info.cgi?id=109` | `{0:"ignore",1:"right"}` |
| `minueto-em-sol` | `/scores/minueto-em-sol.mid` | `G`/`major` | 108 | `.../piece-info.cgi?id=75` | `{0:"ignore",1:"right",2:"left"}` |
| `clair-de-lune` | `/scores/clair-de-lune.mid` | `Db`/`major` | 66 | `.../piece-info.cgi?id=1778` | `{0:"ignore",1:"right",2:"left"}` |
| `the-entertainer` | `/scores/the-entertainer.mid` | `C`/`major` | 100 | `.../piece-info.cgi?id=263` | `{0:"ignore",1:"right",2:"left"}` |
| `brilha-brilha` | `/scores/brilha-brilha.mid` | `C`/`major` | 100 | `.../piece-info.cgi?id=2236` | `{0:"ignore",1:"right",2:"left",3..26:"ignore"}` |

`sourceUrl` completo é sempre `https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=<número>`; `credit` e licenças conforme Global Constraints.

- [ ] **Step 5: Rodar e confirmar passe**

Run: `node --test src/data/eruditeScores.test.js src/screens/PieceDetailScreen.ssr.test.mjs`
Expected: PASS.

### Task 4: Catálogo reconhece partituras embutidas

**Files:**
- Create: `src/lib/catalogPlayability.js`, `src/lib/catalogPlayability.test.js`
- Modify: `src/screens/PieceCatalogScreen.jsx:27-41` (imports), `:361-365`, `:401-403`, `:411-420`

**Interfaces:**
- Consumes: `getEruditeScore(catalogId)` de `src/data/eruditeScores.js` (Task 3) e `getPattern(patternId)` de `src/data/patterns/index.js`.
- Produces: `getCatalogPlayback(item)` → `null | { kind: "pattern", patternId: string } | { kind: "score", catalogId: string }`.

- [ ] **Step 1: Escrever teste que falha**

```js
import { getCatalogPlayback } from "./catalogPlayability.js";

test("catalog playback reconhece pattern, partitura embutida e protegida", () => {
  assert.deepEqual(getCatalogPlayback({ id: "ciranda-cirandinha", patternId: "pat-brasil-ciranda" }), { kind: "pattern", patternId: "pat-brasil-ciranda" });
  assert.deepEqual(getCatalogPlayback({ id: "minueto-em-sol" }), { kind: "score", catalogId: "minueto-em-sol" });
  assert.equal(getCatalogPlayback({ id: "yesterday" }), null);
  assert.equal(getCatalogPlayback({}), null);
});
```

- [ ] **Step 2: Rodar e confirmar falha**

Run: `node --test src/lib/catalogPlayability.test.js`
Expected: FAIL — módulo não existe.

- [ ] **Step 3: Implementar helper**

`src/lib/catalogPlayability.js` exporta `getCatalogPlayback(item)`: se `item.patternId` e `getPattern(item.patternId)`, devolver `{kind:"pattern", patternId}`; senão, se `getEruditeScore(item.id)`, devolver `{kind:"score", catalogId: item.id}`; senão `null`.

- [ ] **Step 4: Ligar na tela**

Em `PieceCatalogScreen.jsx`, importar `getCatalogPlayback`, calcular `const playback = getCatalogPlayback(item)` dentro do mapa de cards e usar `playback` nas duas ocorrências do selo “Partitura tocável”. No bloco do botão, substituir a condição `item.patternId && onOpenPattern` por `playback`, com `onClick` que chama `onOpenPattern(playback.patternId)` quando `kind === "pattern"` e `onOpenCatalogPiece(item)` quando `kind === "score"`. Manter o texto “Ver partitura”.

- [ ] **Step 5: Rodar testes e lint**

Run: `node --test src/lib/catalogPlayability.test.js && npm run lint`
Expected: PASS, sem erros de lint.

### Task 5: Créditos das 13 partituras

**Files:**
- Modify: `docs/CREDITOS-PARTITURAS.md`

**Interfaces:**
- Consumes: tabela de fontes da Task 3 e os metadados de `ERUDITE_SCORES`.
- Produces: documento com 13 linhas, uma por arquivo em `public/scores/`.

- [ ] **Step 1: Atualizar o documento**

Trocar “As seis partituras” por “As treze partituras” e acrescentar sete linhas com colunas `Peça | Arquivo | Crédito | Licença | Licença (URL) | Fonte`, usando exatamente os valores da tabela:

| Peça | Arquivo | Fonte |
|---|---|---|
| Ode à Alegria (Beethoven) | `ode-a-alegria.mid` | https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=528 |
| Für Elise, WoO 59 (Beethoven) | `fur-elise.mid` | https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=931 |
| Greensleeves (Tradicional) | `greensleeves.mid` | https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=109 |
| Minueto em Sol, BWV Anh. 114 (Bach/Petzold) | `minueto-em-sol.mid` | https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=75 |
| Clair de Lune, L75 (Debussy) | `clair-de-lune.mid` | https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=1778 |
| The Entertainer (Joplin) | `the-entertainer.mid` | https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=263 |
| Brilha, Brilha, Estrelinha / Ah Vous Dirai-Je Maman (Mozart) | `brilha-brilha.mid` | https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=2236 |

Crédito `Mutopia Project (domínio público)`, licença `Domínio público`, URL `https://www.mutopiaproject.org/legal.html#publicdomain` em todas as sete linhas.

- [ ] **Step 2: Conferir contagem**

Run: `grep -c '^| .*\.mid' docs/CREDITOS-PARTITURAS.md`
Expected: `13`.

### Task 6: Verificação final sem commit

**Files:**
- Modify (fora do repositório): `/private/var/folders/h6/g60wt7z52590h39snx736qb00000gp/T/opencode/eruditas-browser/verify-all.mjs`

**Interfaces:**
- Consumes: tasks 1–5 completas e servidor Vite em `http://localhost:5173/`.
- Produces: relatório de verificação; nenhuma mudança em `docs/ROTEIRO-TESTE.md`.

- [ ] **Step 1: Portões locais**

Run: `npm test && npm run lint && npm run build`
Expected: testes PASS (contagem maior que a anterior de 500), lint exit 0, build ✓.

- [ ] **Step 2: Arquivos servidos**

Run: `for f in preludio-em-do-bwv-846 traumerei gymnopedie-no-1 cotovia-as-estacoes cancao-francesa-antiga marcha-dos-soldados-op68 ode-a-alegria fur-elise greensleeves minueto-em-sol clair-de-lune the-entertainer brilha-brilha; do curl -s -o /dev/null -w "$f %{http_code} %{content_type}\n" http://localhost:5173/scores/$f.mid; done`
Expected: 13 linhas com `200 audio/midi`.

- [ ] **Step 3: Navegador**

Estender o script CDP externo de 6 para 18 peças tocáveis: no catálogo, selo “Partitura tocável” e botão “Ver partitura” presentes; na tela da peça, crédito/licença/fonte visíveis e play abre a partitura; Clair de Lune com armadura de bemóis; nenhum erro de console. Conferir também que as 6 protegidas não têm selo e mantêm link externo.

- [ ] **Step 4: Confirmar ausência de commit**

Run: `git status --short && git log -1 --oneline`
Expected: mudanças listadas como unstaged/untracked; `HEAD` ainda em `658553e`. Não executar `git add`, `git commit`, `git push` nem abrir PR.
