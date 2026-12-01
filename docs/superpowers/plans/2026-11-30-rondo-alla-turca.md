# Rondó alla turca Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [x]`) syntax for tracking.

**Goal:** Embutir o "Rondó alla turca" (Mozart, K.331) no catálogo como 14ª partitura erudita tocável.

**Architecture:** O MIDI do Mutopia #108 entra em `public/scores/` e é registrado em `ERUDITE_SCORES`; a peça entra em `PIECE_CATALOG`. `getCatalogPlayback` já reconhece a partitura pelo `catalogId`, sem código novo de tela.

**Tech Stack:** React + Vite, `node:test`, MIDI do Mutopia Project.

**Spec:** `docs/superpowers/specs/2026-11-30-rondo-alla-turca-design.md`

## Global Constraints

- Catálogo: 25 peças (24 → 25). Partituras embutidas: 14 (13 → 14).
- Catálogo é autoritativo para `tonic`/`mode`; BPM de estudo 120 vence o BPM 60 gravado no MIDI.
- `handMap`: `{ 0: "ignore", 1: "right", 2: "left" }`.
- Baixar somente `.mid`. Licença `Domínio público`, URL `https://www.mutopiaproject.org/legal.html#publicdomain`, fonte `https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=108`.
- Não alterar `parseSmf`, `midiToPattern`, telas, `catalogPlayability`, `AppState`, backups nem Supabase.
- Nenhum commit, push ou PR sem consentimento explícito do João (consentimento dado em 2026-11-30 para o commit desta peça; push/PR seguem proibidos).

## Review Focus

- A peça precisa de selo e botão "Ver partitura" no catálogo — teste em `catalogPlayability.test.js`/verificação; não pode virar peça só de link.
- Compasso 2/4 e duas mãos: o `handMap` precisa mapear faixa 1 → `right` e 2 → `left`, senão o Pattern perde uma mão (teste genérico de `midiToPattern.test.js`).
- Contagens fixas não podem ficar desatualizadas — `pieceCatalog.test.js` e `eruditeScores.test.js`.
- Crédito/licença/fonte precisam aparecer — `eruditeScores.test.js` confere os campos.

---

### Task 1: MIDI e registros da peça

**Files:**
- Create: `public/scores/rondo-alla-turca.mid`
- Modify: `src/data/pieceCatalog.js:494` (ao fim de `PIECE_CATALOG`)
- Modify: `src/data/eruditeScores.js:200` (ao fim de `ERUDITE_SCORES`)
- Test: `src/data/pieceCatalog.test.js:65-68,70-173`, `src/data/eruditeScores.test.js:12-60`

**Interfaces:**
- Consumes: `MUTOPIA_LICENSE`, `MUTOPIA_LICENSE_URL` já definidos em `eruditeScores.js`; `getEruditeScore(catalogId)` inalterado.
- Produces: `getCatalogPiece("rondo-alla-turca")` e `getEruditeScore("rondo-alla-turca")` devolvem objeto.

- [x] **Step 1: Escrever os testes que falham**

Em `pieceCatalog.test.js`, trocar o teste das contagens para 25 e acrescentar a entrada ao fim de `ERUDITAS_ESPERADAS`:

```js
test("catálogo tem 25 peças com ids únicos", () => {
  assert.equal(PIECE_CATALOG.length, 25);
  assert.equal(new Set(PIECE_CATALOG.map((p) => p.id)).size, 25);
});
```

```js
  {
    id: "rondo-alla-turca",
    title: "Rondó alla turca (Sonata nº 11, K.331)",
    composer: "Wolfgang Amadeus Mozart",
    level: "intermediario",
    key: "Lá menor",
    bpm: 120,
    timeSignature: "2/4",
    externalUrl: "https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=108",
    externalLabel: "Mutopia Project — Rondó alla turca, KV 331 (PDF e MIDI)",
    license: "Domínio público — Mozart (†1791); edição Mutopia/IMSLP em domínio público",
  },
```

Renomear o teste de `seis peças eruditas...` para `sete peças eruditas...`.

Em `eruditeScores.test.js`, atualizar o nome e a contagem, acrescentar a tupla e a fonte:

```js
test("quatorze partituras embutidas, com arquivo presente e metadados do catálogo", () => {
  assert.equal(ERUDITE_SCORES.length, 14);
```

```js
  ["rondo-alla-turca", "A", "minor", 120, { 1: "right", 2: "left" }],
```

```js
  "rondo-alla-turca": 108,
```

- [x] **Step 2: Rodar e confirmar falha**

Run: `node --test src/data/pieceCatalog.test.js src/data/eruditeScores.test.js`
Expected: FAIL — contagens em 24/13 e peça/partitura ausentes.

- [x] **Step 3: Baixar o MIDI**

```bash
curl -fsSL -o public/scores/rondo-alla-turca.mid https://www.mutopiaproject.org/ftp/MozartWA/KV331/KV331_3_RondoAllaTurca/KV331_3_RondoAllaTurca.mid
file public/scores/rondo-alla-turca.mid
```

Expected: `Standard MIDI data (format 1) using 3 tracks at 1/384`.

- [x] **Step 4: Registrar a peça no catálogo**

Ao fim de `PIECE_CATALOG`, antes do `];`:

```js
  {
    id: "rondo-alla-turca",
    title: "Rondó alla turca (Sonata nº 11, K.331)",
    composer: "Wolfgang Amadeus Mozart",
    genre: "Clássico",
    level: "intermediario",
    key: "Lá menor",
    bpm: 120,
    timeSignature: "2/4",
    source: "public-domain",
    externalUrl: "https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=108",
    externalLabel: "Mutopia Project — Rondó alla turca, KV 331 (PDF e MIDI)",
    license: "Domínio público — Mozart (†1791); edição Mutopia/IMSLP em domínio público",
    notation: "",
    description:
      "Terceiro movimento da Sonata nº 11 em Lá maior: marcha turca em Lá menor e 2/4, com passagens rápidas. Estude em trechos curtos e aumente o BPM aos poucos.",
  },
```

- [x] **Step 5: Registrar a partitura embutida**

Ao fim de `ERUDITE_SCORES`, antes do `];`:

```js
  {
    catalogId: "rondo-alla-turca",
    src: "/scores/rondo-alla-turca.mid",
    tonic: "A",
    mode: "minor",
    bpm: 120,
    handMap: { 0: "ignore", 1: "right", 2: "left" },
    credit: "Mutopia Project (domínio público)",
    license: MUTOPIA_LICENSE,
    licenseUrl: MUTOPIA_LICENSE_URL,
    sourceUrl: "https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=108",
  },
```

- [x] **Step 6: Rodar e confirmar passe**

Run: `node --test src/data/pieceCatalog.test.js src/data/eruditeScores.test.js src/lib/midiToPattern.test.js src/lib/catalogPlayability.test.js`
Expected: PASS.

### Task 2: Créditos da 14ª partitura

**Files:**
- Modify: `docs/CREDITOS-PARTITURAS.md:3-20`

- [x] **Step 1: Atualizar o documento**

Trocar "As treze partituras" por "As quatorze partituras" e acrescentar a linha ao fim da tabela:

```md
| Rondó alla turca, Sonata nº 11 K.331 (Mozart) | `rondo-alla-turca.mid` | Mutopia Project (domínio público) | Domínio público | https://www.mutopiaproject.org/legal.html#publicdomain | https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=108 |
```

- [x] **Step 2: Conferir a contagem**

Run: `grep -c '^| .*\.mid' docs/CREDITOS-PARTITURAS.md`
Expected: `14`.

### Task 3: Verificação final

- [x] **Step 1: Portões locais**

Run: `npm test && npm run lint && npm run build`
Expected: testes PASS, lint exit 0, build ✓.

- [x] **Step 2: Commit autorizado**

Run: `git status --short`
Expected: mudanças revisadas e commitadas; nenhum push.
