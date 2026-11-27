# Catálogo erudito — primeiro lote Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Acrescentar seis peças eruditas em domínio público ao catálogo do 12 Notas, com metadados e link para a partitura, sem notação embutida.

**Architecture:** Uma única tabela de dados muda: `PIECE_CATALOG` em `src/data/pieceCatalog.js` ganha seis objetos no formato já usado por `fur-elise` (`source: "public-domain"`, `notation: ""`, `externalUrl` para Mutopia/IMSLP). A tela do catálogo e `filterPieces` já consomem a lista, então não precisam de alteração. Os testes em `src/data/pieceCatalog.test.js` fixam a contagem e os campos das seis entradas.

**Tech Stack:** React 19, Vite, `node:test`.

**Spec:** `docs/superpowers/specs/2026-11-27-catalogo-erudito-basico-design.md`

## Global Constraints

- Sem `git commit`, `push` ou PR sem consentimento explícito do João.
- `npm test` passa; `npm run lint` com 0 erros; `npm run build` com ✓.
- App segue servindo em `http://localhost:5173/` e `http://192.168.15.18:5173/`.
- Exatamente seis entradas novas; nenhuma das 18 existentes é alterada.
- `genre: "Clássico"`, `source: "public-domain"`, `notation: ""` nas seis.
- `externalUrl` começa com `https://`; `externalLabel` e `license` não vazios.
- Compassos limitados a 2/4, 3/4 e 4/4 (regra do motor de notação).
- IDs ASCII em kebab-case; textos e descrições em português.

## Review Focus

- O aluno não pode encontrar um link morto ou uma edição protegida: cada uma das seis entradas tem `externalUrl` `https://` apontando para Mutopia (nº 5, 504, 37, 2080) ou IMSLP (As Estações, Op.68), com `license` que registra domínio público — teste de tabela no Task 1, Step 1.
- O aluno não pode confiar em tom/compasso errado ao praticar: os seis pares `key`/`timeSignature` da spec são asserções literais no teste de tabela — Task 1, Step 1.
- O filtro “Clássico / iniciante” não pode omitir as cinco básicas: o teste exige que seus ids apareçam em `filterPieces({ genre: "Clássico", level: "iniciante" })` — Task 1, Step 1.
- A contagem do catálogo não pode ficar desatualizada: `PIECE_CATALOG.length === 24` e 24 ids únicos — Task 1, Step 1.
- A entrada avançada não pode colar no lote: o teste de tabela exige `level: "intermediario"` para `preludio-em-do-bwv-846` e `level: "iniciante"` para as outras cinco — Task 1, Step 1.

---

### Task 1: Seis peças eruditas no catálogo

**Files:**
- Modify: `src/data/pieceCatalog.js:53-393` (inserir seis objetos antes do fechamento do array, mantendo as 18 entradas existentes e a ordem da trilha “Brasil de Raiz”)
- Modify: `src/data/pieceCatalog.test.js:65-68` (contagem) e acrescentar teste novo
- Test: `src/data/pieceCatalog.test.js`

**Interfaces:**
- Consumes: `getCatalogPiece(id)` e `filterPieces(filters)` de `src/data/pieceCatalog.js`; assinaturas inalteradas.
- Produces: seis novos objetos em `PIECE_CATALOG`, cada um com os campos documentados no JSDoc do arquivo (`id`, `title`, `composer`, `genre`, `level`, `key`, `bpm`, `timeSignature`, `source`, `externalUrl`, `externalLabel`, `license`, `notation`, `description`). Nenhuma função ou prop nova.

- [ ] **Step 1: Escrever os testes que falham**

Em `src/data/pieceCatalog.test.js`, troque o teste da linha 65 por:

```js
test("catálogo tem 24 peças com ids únicos", () => {
  assert.equal(PIECE_CATALOG.length, 24);
  assert.equal(new Set(PIECE_CATALOG.map((p) => p.id)).size, 24);
});
```

Acrescente logo depois deste teste:

```js
const ERUDITAS_ESPERADAS = [
  { id: "preludio-em-do-bwv-846", title: "Prelúdio em Dó maior, BWV 846", composer: "Johann Sebastian Bach", level: "intermediario", key: "Dó maior", bpm: 80, timeSignature: "4/4" },
  { id: "traumerei", title: "Träumerei (Cenas Infantis, Op.15 nº7)", composer: "Robert Schumann", level: "iniciante", key: "Fá maior", bpm: 66, timeSignature: "4/4" },
  { id: "gymnopedie-no-1", title: "Gymnopédie nº 1", composer: "Erik Satie", level: "iniciante", key: "Ré maior", bpm: 60, timeSignature: "3/4" },
  { id: "cotovia-as-estacoes", title: "Canção da Cotovia (As Estações, Op.37a nº3)", composer: "Pyotr Ilyich Tchaikovsky", level: "iniciante", key: "Sol menor", bpm: 108, timeSignature: "2/4" },
  { id: "cancao-francesa-antiga", title: "Canção Francesa Antiga, Op.39 nº16", composer: "Pyotr Ilyich Tchaikovsky", level: "iniciante", key: "Sol menor", bpm: 100, timeSignature: "2/4" },
  { id: "marcha-dos-soldados-op68", title: "Marcha dos Soldados, Op.68 nº2", composer: "Robert Schumann", level: "iniciante", key: "Sol maior", bpm: 112, timeSignature: "2/4" },
];

test("seis peças eruditas em domínio público têm fonte, tom e compasso conferidos", () => {
  for (const esperada of ERUDITAS_ESPERADAS) {
    const piece = getCatalogPiece(esperada.id);
    assert.ok(piece, `peça ausente: ${esperada.id}`);
    for (const campo of ["title", "composer", "level", "key", "bpm", "timeSignature"]) {
      assert.equal(piece[campo], esperada[campo], `${esperada.id}.${campo}`);
    }
    assert.equal(piece.genre, "Clássico", `${esperada.id}.genre`);
    assert.equal(piece.source, "public-domain", `${esperada.id}.source`);
    assert.equal(piece.notation, "", `${esperada.id}.notation`);
    assert.ok(piece.externalUrl.startsWith("https://"), `${esperada.id}.externalUrl`);
    assert.ok(piece.externalLabel.length > 0, `${esperada.id}.externalLabel`);
    assert.match(piece.license, /Domínio público/, `${esperada.id}.license`);
    assert.ok(piece.description.length > 0, `${esperada.id}.description`);
  }

  const iniciantes = filterPieces({ genre: "Clássico", level: "iniciante" })
    .map((piece) => piece.id);
  for (const esperada of ERUDITAS_ESPERADAS.filter((p) => p.level === "iniciante")) {
    assert.ok(iniciantes.includes(esperada.id), `${esperada.id} deveria estar no filtro de iniciantes`);
  }
});
```

> **Correção da revisão final:** a tabela acima foi reforçada para fixar
> literalmente também `externalUrl`, `externalLabel` e `license` (como a spec
> exige), e os URLs da Mutopia passaram a usar `www.mutopiaproject.org` — o
> domínio sem `www` não resolve DNS. A versão executada está em
> `src/data/pieceCatalog.test.js`; use-a como fonte de verdade.

- [ ] **Step 2: Rodar os testes e confirmar que falham**

Run: `node --test src/data/pieceCatalog.test.js`
Expected: FAIL no teste de contagem (18 ≠ 24) e no teste novo (`peça ausente: preludio-em-do-bwv-846`).

- [ ] **Step 3: Inserir as seis entradas em `PIECE_CATALOG`**

Em `src/data/pieceCatalog.js`, acrescente os seis objetos abaixo antes do `];` final do array (depois de `marina`), sem tocar nos objetos existentes:

```js
  {
    id: "preludio-em-do-bwv-846",
    title: "Prelúdio em Dó maior, BWV 846",
    composer: "Johann Sebastian Bach",
    genre: "Clássico",
    level: "intermediario",
    key: "Dó maior",
    bpm: 80,
    timeSignature: "4/4",
    source: "public-domain",
    externalUrl: "https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=5",
    externalLabel: "Mutopia Project — Prelúdio I do Cravo Bem Temperado, BWV 846 (PDF e MIDI)",
    license: "Domínio público — Bach (†1750); diagramação Mutopia em domínio público",
    notation: "",
    description:
      "Prelúdio do primeiro livro do Cravo Bem Temperado: arpejos contínuos em Dó maior. Estude em trechos curtos antes de juntar as mãos.",
  },
  {
    id: "traumerei",
    title: "Träumerei (Cenas Infantis, Op.15 nº7)",
    composer: "Robert Schumann",
    genre: "Clássico",
    level: "iniciante",
    key: "Fá maior",
    bpm: 66,
    timeSignature: "4/4",
    source: "public-domain",
    externalUrl: "https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=504",
    externalLabel: "Mutopia Project — Träumerei, Op.15 nº7 (PDF e MIDI)",
    license: "Domínio público — Schumann (†1856); diagramação Mutopia em domínio público",
    notation: "",
    description:
      "Miniatura lírica em Fá maior: uma melodia que volta de forma diferente a cada frase. Trabalhe o canto da mão direita.",
  },
  {
    id: "gymnopedie-no-1",
    title: "Gymnopédie nº 1",
    composer: "Erik Satie",
    genre: "Clássico",
    level: "iniciante",
    key: "Ré maior",
    bpm: 60,
    timeSignature: "3/4",
    source: "public-domain",
    externalUrl: "https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=37",
    externalLabel: "Mutopia Project — Gymnopédie nº 1 (PDF e MIDI)",
    license: "Domínio público — Satie (†1925); diagramação Mutopia em domínio público",
    notation: "",
    description:
      "Dança lenta em Ré maior, com acordes espaçados e pedal. Ótima para praticar dinâmica e escuta.",
  },
  {
    id: "cotovia-as-estacoes",
    title: "Canção da Cotovia (As Estações, Op.37a nº3)",
    composer: "Pyotr Ilyich Tchaikovsky",
    genre: "Clássico",
    level: "iniciante",
    key: "Sol menor",
    bpm: 108,
    timeSignature: "2/4",
    source: "public-domain",
    externalUrl: "https://imslp.org/wiki/The_Seasons,_Op.37a_(Tchaikovsky,_Pyotr)",
    externalLabel: "IMSLP — As Estações, Op.37a (partituras em domínio público)",
    license: "Domínio público — Tchaikovsky (†1893); edições antigas em domínio público na IMSLP",
    notation: "",
    description:
      "Peça de março do ciclo As Estações, em Sol menor e 2/4. Curta e com melodia bem cantável.",
  },
  {
    id: "cancao-francesa-antiga",
    title: "Canção Francesa Antiga, Op.39 nº16",
    composer: "Pyotr Ilyich Tchaikovsky",
    genre: "Clássico",
    level: "iniciante",
    key: "Sol menor",
    bpm: 100,
    timeSignature: "2/4",
    source: "public-domain",
    externalUrl: "https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=2080",
    externalLabel: "Mutopia Project — Old French Song, Op.39 nº16 (PDF e MIDI)",
    license: "Domínio público — Tchaikovsky (†1893); diagramação Mutopia em domínio público",
    notation: "",
    description:
      "Do Álbum para Crianças, Op.39: melodia simples em Sol menor com ritmos pontuados.",
  },
  {
    id: "marcha-dos-soldados-op68",
    title: "Marcha dos Soldados, Op.68 nº2",
    composer: "Robert Schumann",
    genre: "Clássico",
    level: "iniciante",
    key: "Sol maior",
    bpm: 112,
    timeSignature: "2/4",
    source: "public-domain",
    externalUrl: "https://imslp.org/wiki/Album_f%C3%BCr_die_Jugend,_Op.68_(Schumann,_Robert)",
    externalLabel: "IMSLP — Álbum para a Juventude, Op.68 (partituras em domínio público)",
    license: "Domínio público — Schumann (†1856); edições antigas em domínio público na IMSLP",
    notation: "",
    description:
      "Peça curta do Álbum para a Juventude: pulso de marcha em Sol maior, ideal para firmar o compasso em 2/4.",
  },
```

- [ ] **Step 4: Rodar os testes e confirmar que passam**

Run: `node --test src/data/pieceCatalog.test.js`
Expected: PASS (todos os testes do arquivo, sem falhas).

- [ ] **Step 5: Verificar a suíte, os portões e a tela**

Run (em sequência): `npm test`, `npm run lint`, `npm run build`
Expected: testes passando sem falhas; lint com 0 erros; build com ✓. Conferir também que `PieceCatalogScreen` segue renderizando sem erro (o filtro de tons passa a incluir Fá maior, Ré maior, Sol menor e Sol maior, derivado do próprio catálogo).

- [ ] **Step 6: Conferir as duas URLs**

Run: `curl -s -o /dev/null -w "%{http_code} %{url_effective}\n" http://localhost:5173/ http://192.168.15.18:5173/`
Expected: `200` para as duas.

- [ ] **Step 7: Não commitar**

Sem commit: o João autorizou commits anteriores, mas não esta fatia. Deixe spec, plano e alterações no working tree e relate o resultado.
