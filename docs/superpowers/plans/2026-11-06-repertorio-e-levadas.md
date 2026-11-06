# Repertório e Levadas — Plano de Implementação (Fase 2)

> **For agentic workers:** REQUIRED SUB-SKILL: Use `subagent-driven-development`
> (recomendado) ou `executing-plans` para implementar este plano tarefa a tarefa.
> Os passos usam caixas (`- [ ]`) para acompanhamento.

**Goal:** Trazer música real para dentro do app: catálogo de peças, repertório
pessoal, anexos locais, vínculo com rotina/sessão, catálogo de levadas e prática
com metrônomo — sem embutir conteúdo protegido.

**Architecture:** O domínio continua sendo a única fonte de verdade: `AppState`
ganha `pieces`, e rotinas/sessões ganham vínculos opcionais (`pieceIds`,
`levadaId`). Catálogos são arquivos de dados somente leitura. Anexos binários
ficam no IndexedDB; o estado salvo guarda apenas metadados. A interface segue o
padrão existente: telas em `src/screens`, componentes em `src/components`, e o
`App.jsx` liga estado, navegação e ações.

**Tech Stack:** React 19, Vite 8, Tailwind 4, `node:test`, IndexedDB nativo,
metrônomo Web Audio existente. Sem dependências novas.

**Spec:** `docs/PLANO-DESENVOLVIMENTO.md` (seção 6 — Fase 2) e
`docs/IDEIAS-FUTURO.md` (seções 10, 11 e 12).

## Global Constraints

- `APP_VERSION` passa de 1 para **2**; dados da versão 1 continuam abrindo.
- Mobile-first: testar em **390 px**, sem rolagem horizontal na página.
- Alvos de toque com pelo menos **44×44 px**.
- Funcionar **offline**; nenhuma chamada de rede é necessária para o núcleo.
- **Nenhuma dependência nova.**
- Conteúdo protegido **não** é embutido: só metadados, link legal ou arquivo
  pessoal do aluno.
- Anexos: **PDF ou imagem**, limite de **10 MB por arquivo**; ficam no
  IndexedDB e **não** entram no backup JSON.
- Toda tarefa termina com `npm test`, `npm run lint` e `npm run build`.
- Não commitar `docs/IDEIAS-FUTURO.md` sem autorização explícita do João.

## Review Focus

1. **Estado/backup antigo sem `pieces`** (versão 1) precisa abrir e importar sem
   perder rotinas, sessões ou configurações — testado na Tarefa 2.
2. **Arquivo grande ou de tipo errado** precisa ser recusado com mensagem clara,
   sem quebrar a tela — testado na Tarefa 5.
3. **Peça excluída ainda referenciada por rotina/sessão** precisa continuar
   legível pelo nome gravado no item (snapshot) — testado na Tarefa 4.
4. **Backup com anexos** precisa avisar que os arquivos não vão no JSON —
   testado na Tarefa 5 e verificado na Tarefa 11.
5. **Busca com acento e maiúsculas** (“Für Elise”, “Ode à Alegria”) precisa
   encontrar o item — testado na Tarefa 4.

---

## Task 1: Modelo de domínio (F2-01)

**Files:**
- Modify: `src/domain.js`
- Modify: `src/domain.test.js`
- Modify: `src/lib/storage.test.js` (somente as asserções de versão)

**Interfaces:**
- Consumes: `createId`, `TIME_SIGNATURES`, `DEFAULT_TIME_SIGNATURE`, `clampBpm`,
  `clampVolume`.
- Produces:
  - `APP_VERSION = 2`
  - `LEVELS`, `PIECE_SOURCES`, `PIECE_STAGES`
  - `normalizeLevel(value) -> string|null`
  - `createPiece(input) -> Piece`
  - `updatePiece(piece, changes) -> Piece`
  - `createRoutineItem` com `pieceIds: string[]` e `levadaId: string|null`
  - `createRoutine` com `level: string|null` e `targetMinutes: number|null`
  - `createSettings` com `level: string|null`
  - `createEmptyState` com `pieces: []`
  - `normalizeState` normalizando `pieces`
  - `isValidState` aceitando `pieces` opcional
  - `createPracticeSession`/`getSessionItems` preservando `pieceIds`

- [ ] **Step 1: Escrever os testes que falham**

Adicione ao final de `src/domain.test.js`:

```js
test("createPiece normaliza campos e usa padrões seguros", () => {
  const piece = createPiece({
    title: "  Ode à Alegria ",
    composer: "Beethoven",
    source: "public-domain",
    level: "iniciante",
    stage: "polindo",
    bpm: "100",
    timeSignature: "4/4",
  });

  assert.equal(piece.title, "Ode à Alegria");
  assert.equal(piece.level, "iniciante");
  assert.equal(piece.stage, "polindo");
  assert.equal(piece.bpm, 100);
  assert.equal(piece.source, "public-domain");
  assert.equal(piece.attachment, null);
  assert.ok(piece.id.startsWith("pec_"));
});

test("createPiece recusa fonte, nível e estágio desconhecidos", () => {
  const piece = createPiece({
    title: "Peça",
    source: "internet",
    level: "expert",
    stage: "terminada",
    bpm: -10,
  });

  assert.equal(piece.source, "user-file");
  assert.equal(piece.level, null);
  assert.equal(piece.stage, "aprendendo");
  assert.equal(piece.bpm, null);
});

test("updatePiece mantém id e data de criação", () => {
  const piece = createPiece({
    title: "Peça",
    createdAt: "2026-01-01T00:00:00.000Z",
  });
  const updated = updatePiece(piece, { stage: "memorizada", notes: "ok" });

  assert.equal(updated.id, piece.id);
  assert.equal(updated.createdAt, piece.createdAt);
  assert.equal(updated.stage, "memorizada");
  assert.equal(updated.notes, "ok");
});

test("rotina guarda nível, meta, peça e levada", () => {
  const item = createRoutineItem({
    name: "Ode à Alegria",
    pieceIds: ["pec_1"],
    levadaId: "levada-01",
  });
  const routine = createRoutine({
    title: "Repertório",
    level: "basico",
    targetMinutes: 30,
    items: [item],
  });

  assert.deepEqual(item.pieceIds, ["pec_1"]);
  assert.equal(item.levadaId, "levada-01");
  assert.equal(routine.level, "basico");
  assert.equal(routine.targetMinutes, 30);
});

test("duplicateRoutine copia vínculos e configuração", () => {
  const original = createRoutine({
    title: "Original",
    level: "iniciante",
    targetMinutes: 20,
    items: [{ name: "Peça", pieceIds: ["pec_1"], levadaId: "levada-02" }],
  });
  const copy = duplicateRoutine(original);

  assert.deepEqual(copy.items[0].pieceIds, ["pec_1"]);
  assert.equal(copy.items[0].levadaId, "levada-02");
  assert.equal(copy.level, "iniciante");
  assert.equal(copy.targetMinutes, 20);
});

test("sessão guarda pieceIds por exercício", () => {
  const session = createPracticeSession({
    minutes: 5,
    items: [
      {
        name: "Ode à Alegria",
        seconds: 120,
        completed: true,
        pieceIds: ["pec_1"],
      },
    ],
  });

  assert.deepEqual(session.items[0].pieceIds, ["pec_1"]);
  assert.deepEqual(getSessionItems(session)[0].pieceIds, ["pec_1"]);
});

test("estado vazio começa com pieces e nível nulo", () => {
  const state = createEmptyState();

  assert.deepEqual(state.pieces, []);
  assert.equal(state.settings.level, null);
});

test("estado antigo sem pieces continua válido e normaliza para a versão 2", () => {
  const old = {
    version: 1,
    settings: { userName: "João" },
    routines: [],
    sessions: [],
  };

  assert.equal(isValidState(old), true);
  const normalized = normalizeState(old);
  assert.equal(normalized.version, 2);
  assert.deepEqual(normalized.pieces, []);
});

test("isValidState recusa peças malformadas", () => {
  const state = {
    version: 2,
    settings: {},
    routines: [],
    sessions: [],
    pieces: [{ title: "Sem id" }],
  };

  assert.equal(isValidState(state), false);
});
```

Atualize os `deepEqual` existentes de itens de sessão para incluir
`pieceIds: []`:
- `src/domain.test.js` (teste de `createPracticeSession`);
- `src/domain.test.js` (teste de `getSessionItems` formato novo);
- `src/domain.test.js` (teste de `getSessionItems` formato antigo);
- `src/lib/backup.test.js` (teste de `createBackupPayload`).

Atualize também o teste “createEmptyState começa na versão 1” para “versão 2”.

Em `src/lib/storage.test.js`, troque as três asserções `state.version, 1` por
`state.version, 2` (elas verificam o estado vazio atual, não a migração).

Adicione aos imports de `src/domain.test.js`:
`createPiece`, `normalizeState`, `updatePiece`.

- [ ] **Step 2: Rodar os testes e confirmar que falham**

Run: `npm test`
Expected: FAIL porque `createPiece`/`updatePiece`/`normalizeLevel` ainda não
existem e os itens ainda não têm `pieceIds`.

- [ ] **Step 3: Implementar no `src/domain.js`**

Adicione as constantes:

```js
export const LEVELS = [
  { id: "iniciante", label: "Iniciante" },
  { id: "basico", label: "Básico" },
  { id: "intermediario", label: "Intermediário" },
  { id: "avancado", label: "Avançado" },
];

export const PIECE_SOURCES = [
  { id: "public-domain", label: "Domínio público" },
  { id: "link", label: "Link externo" },
  { id: "user-file", label: "Arquivo pessoal" },
];

export const PIECE_STAGES = [
  { id: "aprendendo", label: "Aprendendo" },
  { id: "polindo", label: "Polindo" },
  { id: "memorizada", label: "Memorizada" },
];
```

Implemente `normalizeLevel`, `normalizeAttachment` (privado), `createPiece` e
`updatePiece` com as assinaturas acima. Regras:
- `title` vazio → `"Nova peça"`;
- `source` inválido → `"user-file"`;
- `stage` inválido → `"aprendendo"`;
- `level` inválido → `null`;
- `bpm` não positivo → `null`;
- `timeSignature` inválido → `DEFAULT_TIME_SIGNATURE`;
- `attachment` só existe se tiver `id`; guarda `{ id, name, type, size }`.

Atualize:
- `APP_VERSION` para `2` e o comentário “hoje: 1”;
- `createRoutineItem` (novos campos);
- `createRoutine` (`level`, `targetMinutes`);
- `duplicateRoutine` (copiar os novos campos);
- `normalizeSessionItem` (`pieceIds: []` quando ausente);
- `getSessionItems` (devolver `pieceIds`; `[]` em sessões antigas);
- `createSettings` (`level: normalizeLevel(input.level)`);
- `createEmptyState` (`pieces: []`);
- `normalizeState` (`pieces: (state.pieces ?? []).map(createPiece)`);
- `isValidState` (validar `pieces` só quando existir).

- [ ] **Step 4: Rodar os testes e confirmar que passam**

Run: `npm test`
Expected: PASS em todos os testes de domínio e backup.

- [ ] **Step 5: Commit**

```bash
git add src/domain.js src/domain.test.js src/lib/storage.test.js src/lib/backup.test.js
git commit -m "feat: modelo de peças, levadas e vínculos da Fase 2"
```

---

## Task 2: Migração e backup (F2-01)

**Files:**
- Modify: `src/lib/storage.js`
- Modify: `src/lib/storage.test.js`
- Modify: `src/lib/backup.js`
- Modify: `src/lib/backup.test.js`

**Interfaces:**
- Consumes: `APP_VERSION`, `normalizeState`, `isValidState`, `createPiece`.
- Produces: `migrateState` explícito para versão 1 → 2; backup com `pieces`;
  `parseBackupFile` devolvendo `pieces` (contagem).

- [ ] **Step 1: Escrever os testes que falham**

Em `src/lib/storage.test.js`, adicione:

```js
test("loadState migra dados da versão 1 para a versão 2", () => {
  const oldState = {
    version: 1,
    settings: { userName: "João", theme: "dark", onboardingDone: true },
    routines: [
      {
        id: "rot_1",
        title: "Rotina antiga",
        description: "",
        items: [
          {
            id: "item_1",
            name: "Escala",
            minutes: 5,
            notes: "",
            exerciseId: null,
            category: null,
          },
        ],
        archived: false,
        createdAt: "2026-01-01T00:00:00.000Z",
        updatedAt: "2026-01-01T00:00:00.000Z",
      },
    ],
    sessions: [],
    updatedAt: "2026-01-01T00:00:00.000Z",
  };
  const storage = createMemoryStorage({
    [STORAGE_KEY]: JSON.stringify(oldState),
  });

  const state = loadState(storage);

  assert.equal(state.version, 2);
  assert.deepEqual(state.pieces, []);
  assert.equal(state.routines[0].title, "Rotina antiga");
  assert.deepEqual(state.routines[0].items[0].pieceIds, []);
});
```

Atualize as asserções `state.version, 1` para `2` (três ocorrências).

Em `src/lib/backup.test.js`, adicione:

```js
test("createBackupPayload inclui peças e não inclui blobs", () => {
  const state = sampleState();
  state.pieces.push(
    createPiece({
      title: "Ode à Alegria",
      source: "public-domain",
      attachment: {
        id: "att_1",
        name: "ode.pdf",
        type: "application/pdf",
        size: 1000,
      },
    }),
  );

  const payload = createBackupPayload(state);

  assert.equal(payload.data.pieces.length, 1);
  assert.equal(payload.data.pieces[0].title, "Ode à Alegria");
  assert.equal(payload.data.pieces[0].attachment.id, "att_1");
  assert.equal("blob" in payload.data.pieces[0].attachment, false);
});

test("parseBackupFile conta peças e aceita backup antigo sem pieces", () => {
  const state = sampleState();
  const current = parseBackupFile(JSON.stringify(createBackupPayload(state)));
  assert.equal(current.pieces, 0);

  state.pieces.push(createPiece({ title: "Peça" }));
  const withPiece = parseBackupFile(JSON.stringify(createBackupPayload(state)));
  assert.equal(withPiece.pieces, 1);
  assert.equal(withPiece.state.pieces[0].title, "Peça");

  const old = {
    version: 1,
    settings: state.settings,
    routines: state.routines,
    sessions: state.sessions,
    updatedAt: state.updatedAt,
  };
  const legacy = parseBackupFile(JSON.stringify(old));
  assert.equal(legacy.ok, true);
  assert.equal(legacy.pieces, 0);
});
```

Adicione `createPiece` aos imports de `src/lib/backup.test.js`.

- [ ] **Step 2: Rodar os testes e confirmar que falham**

Run: `npm test`
Expected: FAIL porque `migrateState` ainda não é explícito e o backup não
inclui `pieces`.

- [ ] **Step 3: Implementar**

Em `src/lib/storage.js`, torne a migração explícita:

```js
export function migrateState(state) {
  return normalizeState({
    ...state,
    pieces: state.pieces ?? [],
  });
}
```

Em `src/lib/backup.js`:
- `createBackupPayload.data` inclui `pieces: state.pieces ?? []`;
- `parseBackupFile` devolve `pieces: state.pieces.length`;
- atualize o comentário do formato para citar `pieces`.

- [ ] **Step 4: Rodar os testes e confirmar que passam**

Run: `npm test`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/lib/storage.js src/lib/storage.test.js src/lib/backup.js src/lib/backup.test.js
git commit -m "feat: migração para versão 2 e backup com peças"
```

---

## Task 3: Catálogo de peças e filtros (F2-02)

**Files:**
- Create: `src/data/pieceCatalog.js`
- Create: `src/data/pieceCatalog.test.js`

**Interfaces:**
- Consumes: `createPiece`, `LEVELS` de `../domain.js`.
- Produces:
  - `PIECE_GENRES: string[]`
  - `PIECE_CATALOG: CatalogPiece[]`
  - `getCatalogPiece(id) -> CatalogPiece|null`
  - `normalizePieceSearch(value) -> string`
  - `filterPieces({ query, genre, level, key }) -> CatalogPiece[]`
  - `createPieceFromCatalog(catalogPiece) -> Piece`

- [ ] **Step 1: Escrever os testes que falham**

Crie `src/data/pieceCatalog.test.js`:

```js
import test from "node:test";
import assert from "node:assert/strict";

import {
  PIECE_CATALOG,
  PIECE_GENRES,
  createPieceFromCatalog,
  filterPieces,
  getCatalogPiece,
} from "./pieceCatalog.js";

test("catálogo inicial tem 10 peças com ids únicos", () => {
  assert.equal(PIECE_CATALOG.length, 10);
  assert.equal(new Set(PIECE_CATALOG.map((p) => p.id)).size, 10);
});

test("Ode à Alegria é domínio público e Yesterday é link", () => {
  const ode = getCatalogPiece("ode-a-alegria");
  const yesterday = getCatalogPiece("yesterday");

  assert.equal(ode.source, "public-domain");
  assert.ok(ode.notation.includes("Mi"));
  assert.equal(yesterday.source, "link");
  assert.equal(yesterday.notation, "");
  assert.ok(yesterday.externalUrl.startsWith("https://"));
});

test("filterPieces busca por título e compositor sem acento", () => {
  assert.deepEqual(
    filterPieces({ query: "fur" }).map((p) => p.id),
    ["fur-elise"],
  );
  assert.deepEqual(
    filterPieces({ query: "beethoven" }).map((p) => p.id).sort(),
    ["fur-elise", "ode-a-alegria"],
  );
  assert.deepEqual(
    filterPieces({ query: "ALEGRIA" }).map((p) => p.id),
    ["ode-a-alegria"],
  );
});

test("filterPieces combina gênero, nível e tom", () => {
  const classicos = filterPieces({ genre: "Clássico" });
  assert.ok(classicos.every((p) => p.genre === "Clássico"));

  const iniciantes = filterPieces({ level: "iniciante" });
  assert.ok(iniciantes.every((p) => p.level === "iniciante"));

  const emDo = filterPieces({ key: "Dó maior" });
  assert.ok(emDo.every((p) => p.key === "Dó maior"));
});

test("createPieceFromCatalog vira uma peça pessoal com snapshot", () => {
  const piece = createPieceFromCatalog(getCatalogPiece("ode-a-alegria"));

  assert.equal(piece.catalogId, "ode-a-alegria");
  assert.equal(piece.title, "Ode à Alegria");
  assert.equal(piece.source, "public-domain");
  assert.equal(piece.stage, "aprendendo");
  assert.ok(piece.id.startsWith("pec_"));
});
```

- [ ] **Step 2: Rodar os testes e confirmar que falham**

Run: `node --test src/data/pieceCatalog.test.js`
Expected: FAIL com “Cannot find module”.

- [ ] **Step 3: Criar o catálogo**

Crie `src/data/pieceCatalog.js` com:

```js
export const PIECE_GENRES = [
  "Clássico",
  "Pop",
  "Folk",
  "Bossa Nova",
  "Ragtime",
  "Infantil",
];

export const PIECE_CATALOG = [/* 10 entradas abaixo */];
```

Entradas exatas (campos `id, title, composer, genre, level, key, bpm,
timeSignature, source, externalUrl, externalLabel, license, notation,
description`):

| id | title | composer | genre | level | key | bpm | time | source | externalUrl | license |
|---|---|---|---|---|---|---|---|---|---|---|
| `ode-a-alegria` | Ode à Alegria | Ludwig van Beethoven | Clássico | iniciante | Dó maior | 100 | 4/4 | public-domain | — | Domínio público |
| `yesterday` | Yesterday | John Lennon / Paul McCartney | Pop | intermediario | Fá maior | 96 | 4/4 | link | `https://www.thebeatles.com/` | Uso pessoal (link) |
| `fur-elise` | Für Elise | Ludwig van Beethoven | Clássico | intermediario | Lá menor | 72 | 3/4 | public-domain | — | Domínio público |
| `greensleeves` | Greensleeves | Tradicional | Folk | iniciante | Lá menor | 90 | 6/8 | public-domain | — | Domínio público |
| `minueto-em-sol` | Minueto em Sol | Christian Petzold | Clássico | iniciante | Sol maior | 108 | 3/4 | public-domain | — | Domínio público |
| `clair-de-lune` | Clair de Lune | Claude Debussy | Clássico | avancado | Ré bemol maior | 66 | 9/8 | public-domain | — | Domínio público |
| `the-entertainer` | The Entertainer | Scott Joplin | Ragtime | intermediario | Dó maior | 100 | 2/4 | public-domain | — | Domínio público |
| `imagine` | Imagine | John Lennon | Pop | basico | Dó maior | 76 | 4/4 | link | `https://www.johnlennon.com/` | Uso pessoal (link) |
| `garota-de-ipanema` | Garota de Ipanema | Antônio Carlos Jobim / Vinicius de Moraes | Bossa Nova | intermediario | Fá maior | 130 | 4/4 | link | `https://www.jobim.org/` | Uso pessoal (link) |
| `brilha-brilha` | Brilha, Brilha, Estrelinha | Tradicional | Infantil | iniciante | Dó maior | 100 | 4/4 | public-domain | — | Domínio público |

Notação textual:
- `ode-a-alegria`:
  `"Mi Mi Fá Sol | Sol Fá Mi Ré | Dó Dó Ré Mi | Mi Ré Ré\nMi Mi Fá Sol | Sol Fá Mi Ré | Dó Dó Ré Mi | Ré Dó Dó"`;
- `brilha-brilha`:
  `"Dó Dó Sol Sol Lá Lá Sol | Fá Fá Mi Mi Ré Ré Dó"`;
- as demais peças de domínio público podem ter `notation: ""` nesta fase.

`description` deve ser uma frase curta de estudo (ex.: “Melodia simples em Dó
maior para leitura e coordenação.”). Para as peças com link, use
`externalLabel` (“Site oficial dos Beatles”, “Site oficial de John Lennon”,
“Instituto Antônio Carlos Jobim”) e `notation: ""`.

Implemente `normalizePieceSearch` removendo acentos com
`normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()`.
`filterPieces` filtra por `query` (título + compositor), `genre`, `level` e
`key`. `createPieceFromCatalog` copia todos os campos para `createPiece`,
incluindo `catalogId: catalogPiece.id`.

- [ ] **Step 4: Rodar os testes e confirmar que passam**

Run: `node --test src/data/pieceCatalog.test.js`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/data/pieceCatalog.js src/data/pieceCatalog.test.js
git commit -m "feat: catálogo inicial de peças e filtros"
```

---

## Task 4: Meu repertório, catálogo e detalhe (F2-03)

**Files:**
- Create: `src/lib/repertoire.js`
- Create: `src/lib/repertoire.test.js`
- Create: `src/screens/RepertoireScreen.jsx`
- Create: `src/screens/PieceCatalogScreen.jsx`
- Create: `src/screens/PieceDetailScreen.jsx`
- Modify: `src/App.jsx`
- Modify: `src/screens/LibraryScreen.jsx`

**Interfaces:**
- Consumes: `PIECE_CATALOG`, `PIECE_GENRES`, `filterPieces`,
  `createPieceFromCatalog`; `PIECE_STAGES`, `LEVELS`, `updatePiece`.
- Produces:
  - `filterRepertoire(pieces, { query, stage }) -> Piece[]`
  - `getPieceById(pieces, id) -> Piece|null`
  - `getPieceTitle(pieces, id, fallback) -> string`
  - Telas `RepertoireScreen`, `PieceCatalogScreen`, `PieceDetailScreen`
  - Navegação: `catalogo`, `repertorio`, `peca`

- [ ] **Step 1: Escrever os testes que falham**

Crie `src/lib/repertoire.test.js`:

```js
import test from "node:test";
import assert from "node:assert/strict";

import { createPiece } from "../domain.js";
import {
  filterRepertoire,
  getPieceById,
  getPieceTitle,
} from "./repertoire.js";

function samplePieces() {
  return [
    createPiece({ id: "pec_1", title: "Ode à Alegria", stage: "polindo" }),
    createPiece({ id: "pec_2", title: "Für Elise", stage: "aprendendo" }),
  ];
}

test("filterRepertoire busca sem acento e filtra por estágio", () => {
  const pieces = samplePieces();

  assert.deepEqual(
    filterRepertoire(pieces, { query: "fur" }).map((p) => p.id),
    ["pec_2"],
  );
  assert.deepEqual(
    filterRepertoire(pieces, { stage: "polindo" }).map((p) => p.id),
    ["pec_1"],
  );
});

test("getPieceById encontra a peça e devolve null quando não existe", () => {
  const pieces = samplePieces();

  assert.equal(getPieceById(pieces, "pec_1").title, "Ode à Alegria");
  assert.equal(getPieceById(pieces, "pec_x"), null);
});

test("getPieceTitle usa o nome gravado quando a peça foi excluída", () => {
  const pieces = samplePieces();

  assert.equal(getPieceTitle(pieces, "pec_1"), "Ode à Alegria");
  assert.equal(
    getPieceTitle(pieces, "pec_x", "Ode à Alegria"),
    "Ode à Alegria",
  );
  assert.equal(getPieceTitle(pieces, "pec_x"), "Peça removida");
});
```

- [ ] **Step 2: Rodar os testes e confirmar que falham**

Run: `node --test src/lib/repertoire.test.js`
Expected: FAIL com “Cannot find module”.

- [ ] **Step 3: Criar o módulo de repertório**

Implemente `src/lib/repertoire.js` com busca sem acentos (mesma normalização da
Tarefa 3), filtro por `stage` e os seletores acima.

- [ ] **Step 4: Criar as telas e ligar no `App.jsx`**

`RepertoireScreen({ pieces, onOpenPiece, onOpenCatalog })`:
- `PageHeader` “Meu repertório”;
- busca e chips de estágio (`PIECE_STAGES`);
- lista de cartões com título, compositor, nível, estágio e badges de fonte;
- `EmptyState` com ação “Explorar catálogo”.

`PieceCatalogScreen({ pieces, onAddPiece, onBack })`:
- busca e filtros por gênero/nível/tom usando `filterPieces`;
- cartões com título, compositor, nível, tom, fonte e botão “Adicionar”;
- botão desabilitado com “Já está no repertório” quando `catalogId` já existe.

`PieceDetailScreen({ piece, requestConfirm, onBack, onUpdate, onDelete })`:
- cabeçalho com título/compositor;
- badges de nível, tom, estágio e fonte;
- `notation` em `<pre className="whitespace-pre-wrap">` quando existir;
- link externo com `target="_blank" rel="noreferrer"` quando existir;
- seletor de estágio e textarea de anotações com botão “Salvar”;
- botão “Excluir peça” com confirmação via `requestConfirm`.

No `App.jsx`:
- importe as três telas e `createPieceFromCatalog`, `updatePiece as
  updatePieceModel`;
- adicione `viewingPiece` com `useState(null)`;
- `SCREEN_TO_TAB` ganha `catalogo`, `repertorio`, `peca` → `"biblioteca"`;
- `navigate` limpa `viewingPiece` quando a tela não é `"peca"`;
- handlers `openCatalog`, `openRepertoire`, `openPiece(piece)`,
  `closePiece`, `addPiece(catalogPiece)` (evita duplicata por `catalogId`),
  `updatePiece(id, changes)`, `deletePiece(piece)` (confirma e remove);
- `renderScreen` ganha os casos `catalogo`, `repertorio`, `peca`;
- no caso `peca`, passe `requestConfirm` para `PieceDetailScreen`;
- `LibraryScreen` passa a listar “Catálogo de peças”, “Meu repertório” e
  “Levadas” (Fase 2), mantendo backing tracks/teoria/aulas na Fase 3.

- [ ] **Step 5: Verificar a tarefa**

Run: `npm test && npm run lint && npm run build`
Expected: testes passando, lint sem novos avisos, build OK.

Verificação manual em 390 px:
- abrir Biblioteca → Catálogo de peças;
- adicionar “Ode à Alegria” e “Yesterday”;
- confirmar que os dois aparecem em Meu repertório;
- abrir o detalhe, mudar o estágio e salvar anotações;
- recarregar a página e confirmar que os dados persistem;
- excluir uma peça e confirmar que some do repertório.

- [ ] **Step 6: Commit**

```bash
git add src/lib/repertoire.js src/lib/repertoire.test.js src/screens/RepertoireScreen.jsx src/screens/PieceCatalogScreen.jsx src/screens/PieceDetailScreen.jsx src/App.jsx src/screens/LibraryScreen.jsx
git commit -m "feat: catálogo e repertório pessoal de peças"
```

---

## Task 5: Anexos locais e aviso de backup (F2-04)

**Files:**
- Create: `src/lib/attachments.js`
- Create: `src/lib/attachments.test.js`
- Modify: `src/screens/PieceDetailScreen.jsx`
- Modify: `src/screens/SettingsScreen.jsx`
- Modify: `src/App.jsx`

**Interfaces:**
- Produces:
  - `ATTACHMENT_MAX_BYTES = 10 * 1024 * 1024`
  - `validateAttachmentFile(file) -> { ok: true } | { ok: false, error: string }`
  - `isAttachmentStorageAvailable() -> boolean`
  - `saveAttachment(file, { id }?) -> Promise<{ ok, attachment } | { ok: false, error }>`
  - `loadAttachment(id) -> Promise<{ ok: true, blob } | { ok: false, error }>`
  - `deleteAttachment(id) -> Promise<{ ok: boolean }>`

- [ ] **Step 1: Escrever os testes que falham**

Crie `src/lib/attachments.test.js`:

```js
import test from "node:test";
import assert from "node:assert/strict";

import {
  ATTACHMENT_MAX_BYTES,
  isAttachmentStorageAvailable,
  validateAttachmentFile,
} from "./attachments.js";

test("validateAttachmentFile aceita PDF e imagem dentro do limite", () => {
  assert.deepEqual(
    validateAttachmentFile({
      name: "partitura.pdf",
      type: "application/pdf",
      size: 2 * 1024 * 1024,
    }),
    { ok: true },
  );
  assert.deepEqual(
    validateAttachmentFile({
      name: "foto.png",
      type: "image/png",
      size: 500 * 1024,
    }),
    { ok: true },
  );
});

test("validateAttachmentFile recusa tipo errado, vazio e grande demais", () => {
  assert.equal(
    validateAttachmentFile({ type: "text/plain", size: 10 }).ok,
    false,
  );
  assert.equal(
    validateAttachmentFile({ type: "application/pdf", size: 0 }).ok,
    false,
  );
  assert.equal(
    validateAttachmentFile({
      type: "application/pdf",
      size: ATTACHMENT_MAX_BYTES + 1,
    }).ok,
    false,
  );
  assert.equal(validateAttachmentFile(null).ok, false);
});

test("isAttachmentStorageAvailable devolve false no Node", () => {
  assert.equal(isAttachmentStorageAvailable(), false);
});
```

- [ ] **Step 2: Rodar os testes e confirmar que falham**

Run: `node --test src/lib/attachments.test.js`
Expected: FAIL com “Cannot find module”.

- [ ] **Step 3: Implementar `src/lib/attachments.js`**

Regras:
- banco `12notas`, store `attachments`, `keyPath: "id"`, versão 1;
- `validateAttachmentFile`: exige `application/pdf` ou `image/*`, tamanho > 0
  e ≤ `ATTACHMENT_MAX_BYTES`; mensagens em português:
  - “Escolha um arquivo.”
  - “Use um PDF ou uma imagem.”
  - “O arquivo está vazio.”
  - “O arquivo passa de 10 MB. Escolha um menor.”
- `saveAttachment(file, { id = createId("att") } = {})` valida, lê o `File`
  como `Blob` e grava `{ id, name, type, size, blob, updatedAt }`; devolve
  `attachment: { id, name, type, size }` (sem o blob).
- `loadAttachment(id)` devolve `{ ok: true, blob }`.
- `deleteAttachment(id)` remove.
- `isAttachmentStorageAvailable()` verifica `typeof indexedDB !== "undefined"`.
- Qualquer erro de IndexedDB vira `{ ok: false, error }`, nunca exceção solta.

- [ ] **Step 4: Ligar a interface**

Em `PieceDetailScreen`:
- seção “Partitura ou foto” com `<input type="file" accept="application/pdf,image/*">`;
- ao escolher arquivo, `saveAttachment` e `onUpdate(piece.id, { attachment })`;
- mostrar nome e tamanho; botões “Abrir” e “Remover”;
- “Abrir” carrega o blob, cria `URL.createObjectURL` e mostra:
  - PDF em `<iframe className="h-[70vh] w-full">`;
  - imagem em `<img className="max-h-[70vh] w-full object-contain">`;
- limpar o object URL no `useEffect` de saída;
- erro de validação/armazenamento em texto vermelho, sem alerta nativo;
- se `isAttachmentStorageAvailable()` for falso, explicar que este navegador
  não permite anexos.

Em `SettingsScreen`:
- nova prop `attachmentCount = 0`;
- no cartão de backup, se `attachmentCount > 0`, mostrar:
  “N arquivo(s) anexado(s) não entram no backup JSON. Baixe cada arquivo na
  peça para não perdê-lo.”

No `App.jsx`, passe `attachmentCount={state.pieces.filter((p) => p.attachment).length}`.

- [ ] **Step 5: Verificar a tarefa**

Run: `npm test && npm run lint && npm run build`
Expected: PASS.

Verificação manual em 390 px:
- anexar um PDF de até 10 MB em “Yesterday”;
- recarregar e abrir o PDF dentro do app;
- tentar anexar um `.txt` e um arquivo acima de 10 MB: mensagem clara;
- remover o anexo;
- abrir Configurações e conferir o aviso de backup quando houver anexo.

- [ ] **Step 6: Commit**

```bash
git add src/lib/attachments.js src/lib/attachments.test.js src/screens/PieceDetailScreen.jsx src/screens/SettingsScreen.jsx src/App.jsx
git commit -m "feat: anexos locais de partitura com aviso de backup"
```

---

## Task 6: Vínculo com rotina e sessão (F2-05)

**Files:**
- Modify: `src/screens/RoutineEditorScreen.jsx`
- Modify: `src/screens/RoutineDetailScreen.jsx`
- Modify: `src/screens/SessionScreen.jsx`
- Modify: `src/screens/SessionDetailScreen.jsx`
- Modify: `src/App.jsx`

**Interfaces:**
- Consumes: `pieces` (AppState), `LEVADA_CATALOG`, `getLevada`,
  `getPieceTitle`, `createRoutineItem`.
- Produces: itens de rotina com `pieceIds`/`levadaId`; resultados de sessão com
  `pieceIds`; telas exibindo o vínculo.

- [ ] **Step 1: Atualizar o editor de rotina**

Em `RoutineEditorScreen({ routine, pieces = [], ... })`, adicione duas seções
depois do exercício livre:

1. **Peças do repertório**
   - `<select>` com as peças ainda não usadas na rotina;
   - botão “Adicionar peça”;
   - cria `createRoutineItem({ name: piece.title, minutes: 10, notes:
     piece.composer ? \`Repertório · ${piece.composer}\` : "Repertório",
     category: "repertorio", pieceIds: [piece.id] })`;
   - não duplica a mesma peça.

2. **Levadas**
   - `<select>` com `LEVADA_CATALOG`;
   - botão “Adicionar levada”;
   - cria `createRoutineItem({ name: levada.name, minutes:
     levada.suggestedMinutes, notes: levada.description, category: "tecnica",
     levadaId: levada.id })`;
   - não duplica a mesma levada.

- [ ] **Step 2: Atualizar detalhe da rotina**

`RoutineDetailScreen` recebe `pieces` e `onOpenPiece`. Para cada item:
- se `item.pieceIds?.[0]`, mostrar “Repertório · {getPieceTitle(...)}” como
  botão que abre a peça; se a peça não existir, mostrar o nome gravado no item
  sem link;
- se `item.levadaId`, mostrar o nome da levada via `getLevada`.

- [ ] **Step 3: Atualizar sessão e detalhe da sessão**

Em `SessionScreen`, ao montar `nextResults`, inclua:
`pieceIds: currentItem.pieceIds ?? []`.

Em `SessionDetailScreen({ session, pieces = [], onBack })`, use
`getSessionItems(session)` e mostre, para cada item com `pieceIds`, os títulos
via `getPieceTitle(pieces, id, item.name)`.

No `App.jsx`:
- passe `pieces` para `RoutineEditorScreen`, `RoutineDetailScreen`,
  `SessionDetailScreen`;
- passe `onOpenPiece` para `RoutineDetailScreen`;
- `viewingSession` continua funcionando; o detalhe resolve os nomes na hora.

- [ ] **Step 4: Verificar a tarefa**

Run: `npm test && npm run lint && npm run build`
Expected: PASS.

Verificação manual em 390 px:
- criar uma rotina e adicionar “Ode à Alegria” e a levada “Pulsos de
  semínima”;
- abrir o detalhe da rotina e tocar no nome da peça;
- iniciar a sessão, avançar pelo exercício da peça, concluir;
- abrir o detalhe da sessão e confirmar que a peça aparece;
- excluir a peça e confirmar que a rotina/sessão antiga continua legível.

- [ ] **Step 5: Commit**

```bash
git add src/screens/RoutineEditorScreen.jsx src/screens/RoutineDetailScreen.jsx src/screens/SessionScreen.jsx src/screens/SessionDetailScreen.jsx src/App.jsx
git commit -m "feat: vínculo de peças e levadas com rotina e sessão"
```

---

## Task 7: Tempo por peça (F2-05)

**Files:**
- Modify: `src/lib/stats.js`
- Modify: `src/lib/stats.test.js`
- Modify: `src/screens/ProgressScreen.jsx`
- Modify: `src/screens/PieceDetailScreen.jsx`
- Modify: `src/App.jsx`

**Interfaces:**
- Produces:
  - `getSecondsByPiece(sessions) -> Map<string, number>`
  - `getPieceSeconds(sessions, pieceId) -> number`
- `ProgressScreen` recebe `pieces`; `PieceDetailScreen` recebe `sessions`.

- [ ] **Step 1: Escrever os testes que falham**

Adicione a `src/lib/stats.test.js`:

```js
test("getSecondsByPiece soma o tempo por peça e ignora sessões antigas", () => {
  const sessions = [
    {
      items: [
        { name: "Ode", seconds: 120, pieceIds: ["pec_1"] },
        { name: "Ode + Elise", seconds: 60, pieceIds: ["pec_1", "pec_2"] },
      ],
    },
    {
      items: [
        { name: "Elise", seconds: 90, pieceIds: ["pec_2"] },
        { name: "Escala", seconds: 300 },
      ],
    },
    { completedItems: ["Ode"] },
  ];

  const totals = getSecondsByPiece(sessions);

  assert.equal(totals.get("pec_1"), 180);
  assert.equal(totals.get("pec_2"), 150);
  assert.equal(getPieceSeconds(sessions, "pec_1"), 180);
  assert.equal(getPieceSeconds(sessions, "pec_x"), 0);
});
```

Adicione `getSecondsByPiece` e `getPieceSeconds` aos imports do teste.

- [ ] **Step 2: Rodar o teste e confirmar que falha**

Run: `node --test src/lib/stats.test.js`
Expected: FAIL porque as funções não existem.

- [ ] **Step 3: Implementar em `src/lib/stats.js`**

```js
export function getSecondsByPiece(sessions) {
  const totals = new Map();

  (Array.isArray(sessions) ? sessions : []).forEach((session) => {
    (Array.isArray(session.items) ? session.items : []).forEach((item) => {
      const seconds = Number(item.seconds);
      if (!Number.isFinite(seconds) || seconds <= 0) return;

      (Array.isArray(item.pieceIds) ? item.pieceIds : []).forEach((pieceId) => {
        totals.set(pieceId, (totals.get(pieceId) ?? 0) + seconds);
      });
    });
  });

  return totals;
}

export function getPieceSeconds(sessions, pieceId) {
  return getSecondsByPiece(sessions).get(pieceId) ?? 0;
}
```

- [ ] **Step 4: Mostrar na interface**

Em `ProgressScreen`, adicione uma seção “Tempo por peça”:
- calcula `getSecondsByPiece(sessions)`;
- cruza com `pieces`;
- ordena do maior para o menor, mostra no máximo 5;
- usa `formatSeconds`;
- se não houver dados, não renderiza a seção (ou mostra texto curto).

Em `PieceDetailScreen`, mostre o total da peça com
`getPieceSeconds(sessions, piece.id)`; o `App.jsx` passa `sessions` para a tela.

No `App.jsx`, passe `pieces` para `ProgressScreen`.

- [ ] **Step 5: Verificar a tarefa**

Run: `npm test && npm run lint && npm run build`
Expected: PASS.

Verificação manual:
- praticar uma rotina com peça por pelo menos 1 minuto;
- abrir Progresso e conferir a seção;
- abrir o detalhe da peça e conferir o total.

- [ ] **Step 6: Commit**

```bash
git add src/lib/stats.js src/lib/stats.test.js src/screens/ProgressScreen.jsx src/screens/PieceDetailScreen.jsx src/App.jsx
git commit -m "feat: tempo de prática por peça"
```

---

## Task 8: Catálogo de levadas (F2-06)

**Files:**
- Create: `src/data/levadaCatalog.js`
- Create: `src/data/levadaCatalog.test.js`

**Interfaces:**
- Produces:
  - `LEVADA_STYLES: string[]`
  - `LEVADA_CATALOG: Levada[]` (30 entradas)
  - `getLevada(id) -> Levada|null`
  - `filterLevadas({ query, style, level }) -> Levada[]`

Cada levada tem:
`id, name, style, level, key, timeSignature, bpmMin, bpmMax, leftHand,
rightHand, rhythmPattern, suggestedMinutes, description, handsTogether`.

- [ ] **Step 1: Escrever os testes que falham**

Crie `src/data/levadaCatalog.test.js`:

```js
import test from "node:test";
import assert from "node:assert/strict";

import {
  LEVADA_CATALOG,
  filterLevadas,
  getLevada,
} from "./levadaCatalog.js";

test("catálogo tem 30 levadas com ids únicos e BPM coerente", () => {
  assert.equal(LEVADA_CATALOG.length, 30);
  assert.equal(new Set(LEVADA_CATALOG.map((l) => l.id)).size, 30);
  assert.ok(LEVADA_CATALOG.every((l) => l.bpmMin <= l.bpmMax));
});

test("as 3 levadas do piloto estão completas", () => {
  for (const id of ["levada-01", "levada-02", "levada-04"]) {
    const levada = getLevada(id);
    assert.ok(levada);
    assert.ok(levada.leftHand.length > 0);
    assert.ok(levada.rightHand.length > 0);
    assert.ok(levada.rhythmPattern.length > 0);
    assert.ok(levada.suggestedMinutes > 0);
  }
});

test("filterLevadas busca por nome e filtra por estilo e nível", () => {
  assert.deepEqual(
    filterLevadas({ query: "blues" }).map((l) => l.id),
    ["levada-04", "levada-11", "levada-12", "levada-14", "levada-22"],
  );
  assert.ok(
    filterLevadas({ style: "Bossa Nova" }).every(
      (l) => l.style === "Bossa Nova",
    ),
  );
  assert.ok(
    filterLevadas({ level: "iniciante" }).every(
      (l) => l.level === "iniciante",
    ),
  );
});
```

- [ ] **Step 2: Rodar o teste e confirmar que falha**

Run: `node --test src/data/levadaCatalog.test.js`
Expected: FAIL com “Cannot find module”.

- [ ] **Step 3: Criar o catálogo**

Copie as 30 linhas da seção 11 de `docs/IDEIAS-FUTURO.md` para
`src/data/levadaCatalog.js`, usando ids `levada-01` a `levada-30`.

Mapeamento:
- `name` ← Nome;
- `style` ← Estilo;
- `level` ← Iniciante/Intermediário/Avançado → `iniciante`/`intermediario`/`avancado`;
- `key` ← Tom;
- `leftHand` ← Mão Esquerda;
- `rightHand` ← Mão Direita;
- `bpmMin`/`bpmMax` ← faixa de BPM;
- `description` ← coluna “O que pratica”;
- `rhythmPattern` ← descrição curta do padrão (ex.: “baixo 1 e 3, acorde 2 e 4”);
- `suggestedMinutes` = 5 para iniciante, 8 para intermediário, 10 para avançado;
- `timeSignature` = `"4/4"`, exceto valsa (`levada-07`) e valsas derivadas, que
  usam `"3/4"`; `handsTogether: true`.

As três do piloto:
- `levada-01` — Pulsos de semínima, Pop/Rock, iniciante, Dó maior, 70–90,
  `leftHand: "C G C G (semínimas)"`,
  `rightHand: "C E G (acordes nos contratempos)"`,
  `rhythmPattern: "baixo em 1-2-3-4; acordes nos contratempos"`, 5 min;
- `levada-02` — Baixo e acorde (oom-pah), Pop/Folk, iniciante, Sol maior,
  80–100, `leftHand: "G D G D (tônica na 1, quinta na 3)"`,
  `rightHand: "G B D (tempos 2 e 4)"`,
  `rhythmPattern: "1 baixo · 2 acorde · 3 baixo · 4 acorde"`, 5 min;
- `levada-04` — Blues básico 12 compassos, Blues, iniciante, Dó maior, 70–100,
  `leftHand: "C F G (semínimas)"`, `rightHand: "C7 F7 G7"`,
  `rhythmPattern: "I–IV–V em 12 compassos"`, 8 min.

Corrija “Akordes” para “Acordes” e “autonomo” para “autônomo” ao transcrever.

Implemente `filterLevadas` com busca sem acentos por nome/style.

- [ ] **Step 4: Rodar o teste e confirmar que passa**

Run: `node --test src/data/levadaCatalog.test.js`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/data/levadaCatalog.js src/data/levadaCatalog.test.js
git commit -m "feat: catálogo de 30 levadas"
```

---

## Task 9: Telas e prática de levadas (F2-07)

**Files:**
- Create: `src/screens/LevadasScreen.jsx`
- Create: `src/screens/LevadaPracticeScreen.jsx`
- Modify: `src/App.jsx`

**Interfaces:**
- Consumes: `LEVADA_CATALOG`, `filterLevadas`, `getLevada`, `Metronome`,
  `createRoutineItem`.
- Produces:
  - `LevadasScreen({ onOpenLevada, onBack })`
  - `LevadaPracticeScreen({ levada, onBack, onStartPractice })`
  - Navegação `levadas`, `levada`
  - Prática livre com a levada e BPM inicial

- [ ] **Step 1: Criar `LevadasScreen`**

- `PageHeader` “Levadas”;
- busca e filtros por estilo/nível (`filterLevadas`);
- cartões com nome, estilo, nível, tom, compasso, faixa de BPM e descrição;
- botão “Praticar” abre `LevadaPracticeScreen`.

- [ ] **Step 2: Criar `LevadaPracticeScreen`**

Mostre:
- nome, estilo, nível, tom e compasso;
- mão esquerda, mão direita e padrão rítmico em blocos separados;
- descrição/orientação;
- `<Metronome initial={{ bpm: levada.bpmMin }} onChange={...} />`;
- contador de repetições com botões “−” e “+”, de 1 a 8, começando em 4;
- botão “Começar prática”.

`onStartPractice(levada)` no `App.jsx`:
- monta uma rotina sintética:
  `{ id: null, title: \`Levada · ${levada.name}\`, items: [createRoutineItem({
  name: levada.name, minutes: levada.suggestedMinutes, notes:
  levada.description, category: "tecnica", levadaId: levada.id })] }`;
- define `sessionMetronome` com `{ bpm: levada.bpmMin, signature:
  levada.timeSignature, volume: 0.6 }`;
- abre `"sessao"`.

No `App.jsx`:
- `SCREEN_TO_TAB` ganha `levadas` e `levada` → `"biblioteca"`;
- `renderScreen` ganha os dois casos;
- `LibraryScreen` já aponta “Levadas” para `"levadas"` (Tarefa 4).

- [ ] **Step 3: Verificar a tarefa**

Run: `npm test && npm run lint && npm run build`
Expected: PASS.

Verificação manual em 390 px:
- abrir Biblioteca → Levadas;
- filtrar por “iniciante”;
- abrir “Pulsos de semínima”;
- conferir textos de mão esquerda/direita e o metrônomo em 70 BPM;
- tocar “Começar prática”, salvar uma sessão e conferir o nome da levada no
  histórico.

- [ ] **Step 4: Commit**

```bash
git add src/screens/LevadasScreen.jsx src/screens/LevadaPracticeScreen.jsx src/App.jsx
git commit -m "feat: telas e prática de levadas com metrônomo"
```

---

## Task 10: Piloto de conteúdo e licenças (F2-08)

**Files:**
- Create: `docs/LICENCAS.md`
- Modify: `src/data/pieceCatalog.js` (se faltar algum texto do piloto)
- Modify: `src/data/pieceCatalog.test.js`
- Modify: `src/data/levadaCatalog.test.js` (se necessário)

**Interfaces:**
- Consumes: catálogos das Tarefas 3 e 8.
- Produces: `docs/LICENCAS.md` com fonte e licença de cada item do piloto;
  garantia de que “Yesterday” não tem notação embutida.

- [ ] **Step 1: Escrever o teste de conteúdo protegido**

Adicione a `src/data/pieceCatalog.test.js`:

```js
test("peças com link não embutem notação e têm fonte legal", () => {
  const protegidas = PIECE_CATALOG.filter((p) => p.source === "link");

  assert.ok(protegidas.length >= 3);
  for (const piece of protegidas) {
    assert.equal(piece.notation, "");
    assert.ok(piece.externalUrl.startsWith("https://"));
    assert.ok(piece.externalLabel.length > 0);
  }
});
```

- [ ] **Step 2: Rodar o teste**

Run: `node --test src/data/pieceCatalog.test.js`
Expected: PASS (ou FAIL se faltar `externalLabel` — corrija o catálogo).

- [ ] **Step 3: Criar `docs/LICENCAS.md`**

Tabela com, no mínimo:

| Conteúdo | Tipo | Fonte | Licença | Data |
|---|---|---|---|---|
| Ode à Alegria | Melodia simplificada em texto | Beethoven (1824) | Domínio público | 06/11/2026 |
| Yesterday | Metadados + link | Site oficial dos Beatles | Uso pessoal (link) | 06/11/2026 |
| Imagine | Metadados + link | Site oficial de John Lennon | Uso pessoal (link) | 06/11/2026 |
| Garota de Ipanema | Metadados + link | Instituto Antônio Carlos Jobim | Uso pessoal (link) | 06/11/2026 |
| 30 levadas | Padrões rítmicos descritos | Descrição original do projeto | Autoral | 06/11/2026 |
| 5 exercícios do piloto | Catálogo interno | Catálogo do 12 Notas | Autoral | 06/11/2026 |

Inclua uma seção “Regras” com:
- obra protegida não entra como partitura/áudio;
- arquivo pessoal fica no aparelho;
- link precisa apontar para fonte legal;
- toda entrada nova atualiza esta tabela.

- [ ] **Step 4: Conferir o piloto**

Verifique manualmente:
- “Ode à Alegria” abre com notação em texto e orientação;
- “Yesterday” abre sem notação, com link e opção de anexo;
- as 3 levadas do piloto aparecem completas;
- os 5 exercícios existem no catálogo:
  `aq-alongamento`, `tec-escala-maior`, `tec-arpejo`, `lei-primeira-vista`,
  `rep-trecho`.

- [ ] **Step 5: Commit**

```bash
git add docs/LICENCAS.md src/data/pieceCatalog.js src/data/pieceCatalog.test.js
git commit -m "docs: licenças e conteúdo do piloto da Fase 2"
```

---

## Task 11: Qualidade e fecho da fase (F2-09)

**Files:**
- Modify: `docs/BACKLOG.md`
- Modify: `docs/TELAS.md`
- Modify: `docs/DIARIO.md`
- Modify: `docs/PLANO-DESENVOLVIMENTO.md`
- Modify: `docs/LICENCAS.md` (se necessário)

**Interfaces:**
- Consumes: tudo das tarefas anteriores.
- Produces: fase documentada, testada e com critérios de aceite verificados.

- [ ] **Step 1: Rodar a bateria completa**

```bash
npm test
npm run lint
npm run build
```

Expected: todos os testes passando; lint sem novos avisos; build OK.

- [ ] **Step 2: Roteiro manual em três tamanhos**

Em 390 px, 768 px e desktop:
- [ ] Biblioteca → Catálogo → adicionar “Ode à Alegria” e “Yesterday”.
- [ ] Anexar um PDF em “Yesterday” e abrir dentro do app.
- [ ] Criar rotina com a peça e com a levada “Pulsos de semínima”.
- [ ] Praticar, concluir e ver o tempo por peça no Progresso.
- [ ] Abrir as 3 levadas e conferir o metrônomo no BPM sugerido.
- [ ] Exportar backup e conferir o aviso de que anexos não entram no JSON.
- [ ] Importar um backup antigo (versão 1) e confirmar que rotinas e sessões
      continuam lá.
- [ ] Nenhuma rolagem horizontal na página.
- [ ] Todos os botões de ação com pelo menos 44×44 px.

- [ ] **Step 3: Atualizar a documentação**

Em `docs/BACKLOG.md`:
- marcar as tarefas F2-01 a F2-09 como concluídas;
- registrar o que ficou fora (partitura renderizada, notas caindo, vídeos);
- apontar para este plano.

Em `docs/TELAS.md`:
- atualizar a tabela de prioridade: catálogo, repertório, detalhe, levadas e
  prática de levada saem de “planejada” para “implementada”.

Em `docs/DIARIO.md`:
- registrar o que funcionou, o que travou e o que aprendeu com anexos,
  IndexedDB e direitos autorais.

Em `docs/PLANO-DESENVOLVIMENTO.md`:
- marcar a Fase 2 como concluída;
- atualizar a Fase 3 como próxima.

- [ ] **Step 4: Commit final**

```bash
git add docs/BACKLOG.md docs/TELAS.md docs/DIARIO.md docs/PLANO-DESENVOLVIMENTO.md docs/LICENCAS.md
git commit -m "docs: fecho da Fase 2 — repertório e levadas"
```

---

## Ordem de execução

```text
1 → 2 → 3 → 8 → 9 → 4 → 5 → 6 → 7 → 10 → 11
```

Dependências:
- Tarefa 2 depende da 1.
- Tarefa 3 depende da 1.
- Tarefa 8 é independente (catálogo de levadas) e vem antes da 6 e da 9.
- Tarefa 9 depende da 8.
- Tarefa 4 depende de 1 e 3.
- Tarefa 5 depende da 4.
- Tarefa 6 depende de 3, 4 e 8.
- Tarefa 7 depende de 6.
- Tarefa 10 depende de 3 e 8.
- Tarefa 11 depende de todas.

> **Ruling de pré-execução:** a Tarefa 6 consome `LEVADA_CATALOG` (Tarefa 8) e a
> Tarefa 9 depende da 8; por isso a ordem executa 8 → 9 antes de 4 → 5 → 6.
> A Tarefa 1 também ajusta as asserções de versão em `storage.test.js` para
> manter a suíte inteira verde antes da migração da Tarefa 2.

## Critérios de aceite da Fase 2

- [ ] Consigo adicionar “Ode à Alegria” e “Yesterday” ao meu repertório.
- [ ] Consigo anexar meu PDF de “Yesterday” e abrir dentro do app.
- [ ] Consigo vincular uma peça a um bloco de rotina.
- [ ] Ao concluir a sessão, o tempo por peça aparece no histórico.
- [ ] Consigo praticar as 3 levadas com o metrônomo no BPM sugerido.
- [ ] Dados antigos continuam abrindo sem erro.
- [ ] O backup avisa que arquivos não estão incluídos.
- [ ] Nenhuma rolagem horizontal em 390 px.
- [ ] Todos os alvos de toque têm pelo menos 44 px.
