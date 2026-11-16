# Trilha Brasil de Raiz — Plano de execução (Fases 0 e 1)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans
> na mesma sessão, ou superpowers:subagent-driven-development para executar
> tarefa a tarefa. Passos usam `- [ ]` para rastrear.

**Goal:** Entregar a trilha "Brasil de Raiz" navegável no Catálogo do
Repertório — as peças da trilha Brasil de Raiz como `Pattern`s
(na prática 3 embutidas na Fase 1; Lua Branca e Atraente reservadas à Fase 2)
tocáveis (partitura no app + notas caindo), mais as referências MPB
protegidas como links — começando pela verificação de licença (Fase 0).

**Architecture:** A trilha é conteúdo sobre a infraestrutura que já
existe no `main`: catálogo de peças estático (`PIECE_CATALOG`), modelo
`Pattern` (`src/lib/pattern.js`), quatro vistas (`patternViews.js`) e a
tela `partitura` (`ScoreView`/`FallingNotes`/`PatternGrid`). Nada de
motor novo; nada de estado novo. Peças da trilha são lead sheets
(melodia + cifra com `chords[]`). As âncoras a duas mãos (Brejeiro,
Odeon, Tico-Tico) e o pipeline MusicXML→`Pattern` ficam na Fase 2,
plano próprio.

**Tech Stack:** React 19 + Vite 8 + Tailwind v4 (existente) · VexFlow 5
(existente, via `ScoreView`) · `node --test` (padrão do projeto) · zero
dependência nova.

**Spec:** `docs/superpowers/specs/2026-11-15-trilha-brasil-de-raiz-design.md`
— leia antes de começar. Especialmente §§3 (Decisões 1–9), 4 (repertório),
5 (como entra no app), 7 (riscos) e 9 (chamadas).

## Global Constraints

- **Nenhuma obra entra sem PD confirmado** (ou CC BY-SA com atribuição
  explícita). Obra protegida entra **só** como metadados + link.
  Verificação obra a obra é gate da Fase 0 — conteúdo só entra depois.
- **Notação da trilha é `Pattern`, nunca `notation` em texto.**
- **`state.pieces` não muda de forma**: nenhum campo novo obrigatório,
  nenhuma migração, `APP_VERSION` intocado. Só pass-through opcional de
  `patternId` na criação da peça pessoal.
- **Zero dependência nova** no `package.json`.
- **`npm test`, `npm run lint`, `npm run build` passam** em toda tarefa
  que mexe em código.
- **`docs/LICENCAS.md` atualizado ANTES do commit** de qualquer conteúdo.
- **`PATTERN_TIME_SIGNATURES`**: só `2/4`, `3/4`, `4/4` — a fórmula de cada
  peça é verificada na Fase 0; peça fora disso é substituída (ver Fase 0).
- **Prazo/tamanho:** Fases 2 (Módulos B/C + pipeline) e 3 **não estão
  neste plano**; são aprovadas e planejadas depois.

## Review Focus

1. **Nota errada ou oitava errada no `Pattern` digitado à mão** (a falha
   mais provável: MIDI digitado errado é invisível aos olhos) → o teste
   de `brasilPatterns.test.js` confere MIDIs de abertura de cada peça; a
   conferência nota a nota contra a edição-fonte faz parte da tarefa 3.
2. **Peça derivada do Musica Brasilis CC BY-SA embutida sem atribuição**
   (quebraria a regra da casa e o crédito devido) → gate da Fase 0 +
   `license` preenchido por entrada + `docs/LICENCAS.md` por peça; teste
   em `pieceCatalog.test.js` exige `license` não vazio nas peças embutidas.
3. **`patternId` pendurado** (peça aponta para padrão inexistente → tela
   `partitura` não abre; o aluno fica sem reação nenhuma) → teste
   cross-catalog em `pieceCatalog.test.js` (toda peça da coleção com
   `patternId` resolve `getPattern(id)`).
4. **Ordem da trilha destruída ao filtrar/buscar** (a lista sai do
   `trailOrder` quando há busca) → teste de `filterPieces` com
   `collection: "brasil-de-raiz"` + `query` combinados, asserando ordem.
5. **Hino Nacional fora de `2/4|3/4|4/4`** (se for 6/8, o motor não o
   toca) → gate da Fase 0: confirmar fórmula na fonte; fora do conjunto,
   substituir pela reserva antes de escrever qualquer Pattern.

---

## Escopo e ordem

```
Task 1 (Fase 0) ─ bloqueia ─> Task 3 e Task 4 (conteúdo)
Task 2 (plumbing) ────────────> Task 4 (catálogo) ──> Task 5, 6 (UI) ──> Task 7 (fim)
```

Se a Fase 0 substituir peças, Tasks 3/4 usam a **lista final** aprovada
no relatório da Fase 0 — nunca a tabela preliminar do spec.

---

### Task 1: Fase 0 — Verificação de licença (sem código)

**Objetivo:** fixar a lista final do Módulo A (e confirmar o
resto do spec) com PD ou CC BY-SA registrados.

**Arquivos:**
- Criar: `docs/trilha-brasil-de-raiz-verificacao.md`
- Modificar: `docs/LICENCAS.md` (nova seção "Trilha Brasil de Raiz")

**Passos:**

- [ ] **Passo 1:** Para cada candidata (Ciranda Cirandinha, Atirei o pau no
      gato, Hino Nacional Brasileiro, Lua Branca, Atraente — e, se alguma
      cair, as reservas: Ó Abre Alas, Brejeiro, Nazareth confirmado),
      responder na planilha:
  1. Todos os autores † até 1956? (vida+70 no Brasil, 2026) — conferir na
     página do compositor no Musica Brasilis, no IMSLP ou no Wikidata.
  2. Fórmula de compasso ∈ {2/4, 3/4, 4/4}? (se o Hino Nacional for 6/8,
     decidir: substituir pela reserva — não adaptar a escondidas).
  3. Edição-fonte: edição original (IMSLP/Internet Archive) preferida;
     MB moderna → anotar `CC BY-SA 4.0 + atribuição` (o app regravará a
     partir da original, quando existir).
  4. URLs exatas das páginas (partitura + compositor) e data de acesso.
- [ ] **Passo 2:** Escrever `docs/trilha-brasil-de-raiz-verificacao.md`
      com a tabela final: peça, autores + datas, fonte (URL), licença
      final, fórmula de compasso, tonalidade, BPM sugerido, veredito
      (EMBUTIR / LINK / SUBSTÍUTA).
- [ ] **Passo 3:** Atualizar `docs/LICENCAS.md` com uma linha por peça
      embutida e uma linha por link MPB (ver Task 4 para a lista MPB),
      no padrão do documento-existente (tabela peça/fonte/licença/data).
- [ ] **Passo 4:** Commit:
      `git add docs/trilha-brasil-de-raiz-verificacao.md docs/LICENCAS.md`
      `git commit -m "docs: verificação de licença da trilha Brasil de Raiz"`

**Portão:** nenhuma Task 3/4 começa antes deste relatório existir e a
lista de peças estar travada.

---

### Task 2: Catálogo — campos da trilha, gênero "Brasil", `patternId` na peça pessoal

**Arquivos:**
- Modificar: `src/data/pieceCatalog.js`
- Modificar: `src/domain.js` (`createPiece`), `.test.js` irmão
- Modificar: `src/data/pieceCatalog.test.js`, `src/domain.test.js`

**Interfaces (consumidas por Task 4 e 5):**

```js
// PIECE_GENRES ganha, ao final: "Brasil"
export const PIECE_GENRES = [ ..., "Brasil" ];

// filterPieces ganha o parâmetro collection:
filterPieces({ query?, genre?, level?, key?, collection? })
// quando `collection` está presente, ordena por trailOrder asc
// (entradas sem trailOrder vão para o fim, ordem estável)
```

- [ ] **Passo 1 (RED):** em `src/data/pieceCatalog.test.js`, testes:
  1. `filterPieces({ collection: "brasil-de-raiz" })` devolve só entradas
     com `collection: "brasil-de-raiz"`, em ordem crescente de `trailOrder`.
  2. Mesmo filtro com `query: "nazareth"` mantém a ordenação por `trailOrder`.
  3. Entradas sem `trailOrder` ficam depois das com `trailOrder`.
- [ ] **Passo 2:** rodar `node --test src/data/pieceCatalog.test.js` —
      falha (collection não existe).
- [ ] **Passo 3 (GREEN):** implementar em `pieceCatalog.js`: `PIECE_GENRES`
      += `"Brasil"`; JSDoc de peça com `collection?: string` e
      `trailOrder?: number`; `filterPieces` aceita `collection` e ordena
      como acima; `PIECE_CATALOG` (por enquanto sem entradas da trilha —
      entram na Task 4).
- [ ] **Passo 4:** em `src/domain.js`, `createPiece` copia
      `patternId: input.patternId ? String(input.patternId) : null`
      (campo opcional, como já faz com `notation`); teste em
      `domain.test.js`: `createPieceFromCatalog({..., patternId: "pat-x"})`
      produz peça pessoal com `patternId === "pat-x"`; peça sem
      `patternId` continua `null`.
- [ ] **Passo 5:** `node --test src/data/pieceCatalog.test.js src/domain.test.js`
      passam; commit:
      `git commit -m "feat: catálogo com coleção e ordem de trilha; patternId na peça pessoal"`

---

### Task 3: `src/data/patterns/brasil.js` — os lead sheets do Módulo A (3 na Fase 1)

**Arquivos:**
- Criar: `src/data/patterns/brasil.js`
- Criar: `src/data/brasilPatterns.test.js`
- Modificar: `src/data/patterns/index.js` (mesclar + família `brasil`)
- Modificar: `src/data/patterns/patterns.test.js` (sanidade da família)

**Interfaces:**
```js
export const BRASIL_PATTERNS = [ /* Pattern[] via normalizePattern */ ];
// PATTERN_CATALOG passa a incluir BRASIL_PATTERNS;
// PATTERN_FAMILIES ganha { id: "brasil", label: "Brasil de Raiz" }
```

**Como:** Patterns escritos à mão (melodias curtas). Modelo: `src/lib/pattern.js`
(`normalizePattern` valida; `stepsPerBeat` 4). Voz `right` = melodia;
`chords[]` = cifres com `symbol` por passo; `hand: "right"` apenas;
`level`, `tonic`, `mode`, `timeSignature`, `bpm`, `tags: ["brasil", ...]`.
Exemplo de referência (Ciranda Cirandinha, 2/4, D menor-anacruse adaptada):

```js
{
  id: "pat-brasil-ciranda",
  title: "Ciranda Cirandinha",
  level: "iniciante",
  tonic: "D", mode: "minor",
  timeSignature: "2/4", bpm: 96, stepsPerBeat: 4,
  bars: 8,
  voices: [
    { hand: "right", notes: [
      // Uma entrada por nota. Exemplo ilustrativo (confirmar na fonte):
      { step: 0, dur: 4, midi: 74 },  // D4
      { step: 4, dur: 4, midi: 74 },  // D4
      { step: 8, dur: 4, midi: 77 },  // F4
      { step: 12, dur: 4, midi: 81 }, // A4
      // ...continua até o fim da melodia
    ]},
  ],
  chords: [ { step: 0, dur: 32, symbol: "Dm" } ],
  tags: ["brasil", "folclore"],
  description: "...",
}
```

> O trecho acima ilustra **a forma**, não a digitação final — cada
> `PatternNote` é **uma nota** (`midi` escalar) ou um acorde (`midi[]`).
> A lista final de notas de cada peça sai **da edição-fonte** (Fase 0),
> conferida nota a nota, com `step` e `dur` coerentes com `stepsPerBar`.

- [ ] **Passo 1 (RED):** `src/data/brasilPatterns.test.js`:
  1. `isValidPattern(p)` verdadeiro para cada padrão de `BRASIL_PATTERNS`.
  2. `patternToStaff(p)`, `patternToFalling(p, p.bpm)`,
     `patternToEvents(p, p.bpm)`, `patternToGrid(p)` não lançam para cada padrão.
  3. `p.voices.flatMap(v => v.notes).length > 0` para cada peça.
  4. MIDIs de abertura conferidos com a fonte (ex.: Ciranda começa em
     D4–74; Lua Branca em — anotar no teste o esperado de cada peça, do
     relatório da Fase 0).
- [ ] **Passo 2:** rodar `node --test src/data/brasilPatterns.test.js` —
      falha (módulo não existe).
- [ ] **Passo 3 (GREEN):** escrever `src/data/patterns/brasil.js` com as
      3 peças (decisão do dono: só estas entram na Fase 1 — Lua Branca e
      Atraente foram adiadas para a Fase 2): (Ciranda Cirandinha, Atirei o
      pau no gato, Hino Nacional, Lua Branca, Atraente — ou as
      substitutas aprovadas). Conferência nota a nota com a edição ao
      lado; registrar no relatório de verificação o resultado.
- [ ] **Passo 4:** mesclar em `src/data/patterns/index.js`;
      `patterns/patterns.test.js`: família `brasil` existe e tem ≥ 3
      padrões; ids únicos.
- [ ] **Passo 5:** `node --test` inteiro passa; commit:
      `git commit -m "feat: lead sheets do Módulo A da trilha Brasil de Raiz"`

---

### Task 4: Catálogo — peças da trilha + links MPB

**Arquivos:**
- Modificar: `src/data/pieceCatalog.js` (+`PIECE_CATALOG`, JSDoc)
- Modificar: `src/data/pieceCatalog.test.js`

**Conteúdo (Módulo A, lista final da Fase 0, ajustada na execução):**
3 entradas embutidas com `genre: "Brasil"`, `collection:
"brasil-de-raiz"`, `trailOrder: 1..3`, `source: "public-domain"`,
`license` (ex.: `"Domínio público — Brasil (vida+70); re-grafado por
nós"`), `externalUrl`/`externalLabel` apontando para a fonte,
`patternId` → `pat-brasil-...` da Task 3 (Ciranda 1, Atirei 2, Hino 3;
slots 4–5 reservados para Lua Branca e Atraente na Fase 2 — decisão do
dono, 15/11). Lua Branca/Atraente NÃO entram nesta task. Descrição: 1–2
frases de contexto histórico.

**Links MPB (metadados, nunca notação):** adicionar/ajustar 4 entradas
com `source: "link"`, `genre: "Brasil"`, `collection: "brasil-de-raiz"`,
`trailOrder: 91..94`, `description: "Para ouvir: ..."` na ordem:
`Garota de Ipanema` (já existe — só ganhar `collection`/`trailOrder: 91`),
`Carinhoso` (Pixinguinha/João de Barro — †1966, link IMSLP/MB),
`Chôros nº 1` (Villa-Lobos — PD no Brasil em 2030; link MB),
`Modinha para Gabriela` (Caymmi — link MB). Compositores† e URLs exatas
saem da Fase 0.

- [ ] **Passo 1 (RED):** testes em `pieceCatalog.test.js`:
  1. Toda peça com `collection === "brasil-de-raiz"` e `source === "public-domain"`
     tem `patternId` que resolve `getPattern()`, `license` não vazio e
     `externalUrl` não vazio.
  2. Ordem: `filterPieces({ collection: "brasil-de-raiz" })` devolve
     `[1..3, 91..94]` por `trailOrder`.
  3. Nenhum link (`source: "link"`) da coleção tem `patternId`.
- [ ] **Passo 2:** rodar — falha.
- [ ] **Passo 3 (GREEN):** escrever as entradas; `notation: ""` (a trilha
      não usa texto); fixar `bpm`, `key`, `timeSignature`, `level` do
      relatório da Fase 0; ajustar o cabeçalho do arquivo (a regra de
      direitos do arquivo continua valendo — não afrouxar nada).
- [ ] **Passo 4:** `node --test src/data/pieceCatalog.test.js` passa;
      commit: `git commit -m "feat: trilha Brasil de Raiz no catálogo (Módulo A + links)"`

---

### Task 5: Catálogo navegável — gênero Brasil ordenado + "Ver partitura"

**Arquivos:**
- Modificar: `src/screens/PieceCatalogScreen.jsx`
- Modificar: `src/App.jsx` (prop `onOpenPattern`)

**Interfaces:** `PieceCatalogScreen({ pieces, onAddPiece, onBack, onOpenPattern })`
(novo prop opcional). Quando `piece.patternId` existir, o card mostra
botão **"Ver partitura"** que chama `onOpenPattern(piece.patternId)`.

- [ ] **Passo 1:** ordenar `visiblePieces` por `trailOrder` quando
      `genre === "Brasil"` (padrão: `filterPieces({collection:...})`).
- [ ] **Passo 2:** botão "Ver partitura" no card (ícone `Music`-ish do
      lucide já usado; sem tela nova, sem dependência nova).
- [ ] **Passo 3:** `App.jsx` passa `onOpenPattern={openPattern}` no
      `case "catalogo":`.
- [ ] **Passo 4:** ordem na tela conferida à mão: filtro "Brasil" →
      1..5 depois 91..94; "Ver partitura" abre a `PartituraScreen` no
      padrão certo; botão ausente nas entradas de link.
- [ ] **Passo 5:** commit:
      `git commit -m "feat: trilha navegável no catálogo, com partitura tocável"`

---

### Task 6: Peça pessoal abre a partitura

**Arquivos:**
- Modificar: `src/screens/PieceDetailScreen.jsx` (botão, prop opcional)
- Modificar: `src/App.jsx` (prop `onOpenPattern` em `case "peca":`)

- [ ] **Passo 1:** `PieceDetailScreen` ganha prop opcional `onOpenPattern`;
      quando `piece.patternId`, exibe botão **"Ver partitura tocável"**
      que chama `onOpenPattern(piece.patternId)` (reaprova o padrão de
      botão das outras telas; não cria tela nova).
- [ ] **Passo 2:** `App.jsx`: em `case "peca"`, `onOpenPattern={openPattern}`.
- [ ] **Passo 3:** conferência à mão: adicionar Ciranda ao repertório →
      abrir a peça → "Ver partitura tocável" → tela de partitura abre;
      peças sem `patternId` não mostram o botão.
- [ ] **Passo 4:** commit:
      `git commit -m "feat: partitura tocável a partir da peça do repertório"`

---

### Task 7: Fecho — testes, lint, build e roteiro

- [ ] **Passo 1:** `npm test` — todos passam (inclusive os novos).
- [ ] **Passo 2:** `npm run lint` e `npm run build` passam.
- [ ] **Passo 3:** Roteiro manual (checklist no commit): abrir catálogo →
      filtro Brasil → ordem correta → abrir partitura de Ciranda → tocar
      no modo espera → notas caindo visíveis → adicionar → peça pessoal
      → partitura abre → backup JSON exportado continua válido
      (`backup.js` testa `pieces`; `patternId` flui no snapshot).
- [ ] **Passo 4:** `docs/LICENCAS.md` conferido — nenhuma entrada falta;
      `docs/trilha-brasil-de-raiz-verificacao.md` atualizado com o que
      de fato foi embutido (Módulo A final).
- [ ] **Passo 5:** commit final da fase:
      `git commit -m "chore: fecho da Fase 1 da trilha Brasil de Raiz"`
