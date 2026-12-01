# Vídeos de referência no repertório — plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Toda peça do catálogo passa a ter vídeos de referência curados, e um teste impede que peças novas entrem sem vídeo.

**Architecture:** Dados em `VIDEO_REFERENCES_BY_PIECE` (`src/data/videoRefs.js`) alimentam o card já existente. Um teste de dados novo cobre a cobertura e a forma das entradas. `AGENTS.md` registra a regra de curadoria para sessões futuras.

**Tech Stack:** JavaScript, Node test runner, Vite/React.

**Spec:** `docs/superpowers/specs/2026-11-30-videos-referencia-repertorio.md`

## Global Constraints

- Não alterar `ReferenceVideos.jsx`, `YouTubePlayer.jsx`, telas nem player.
- Não buscar vídeos para peças próprias (`user-file`): só catálogo.
- Título e crédito exatamente como devolvidos pelo oEmbed oficial.
- URLs `https://www.youtube.com/watch?v=...` verificadas com HTTP 200.
- Sem commit, push ou PR sem consentimento explícito do João.
- Suíte atual: 507 testes passando; lint com warnings pré-existentes.

## Review Focus

- Peça nova no catálogo sem vídeo: o card some silenciosamente — o teste de cobertura deve falhar.
- Vídeo removido ou privado depois da curadoria: o teste não detecta disponibilidade; só o oEmbed no momento da curadoria.
- Obra homônima (ex.: “Song of the Lark” do Op.39 vs. do Op.37a): o teste não prova que o vídeo é da obra certa; a curadoria manual fica registrada no spec.
- `id` repetido dentro de uma lista: React usa `key={video.id}` e pode reutilizar item errado — o teste cobre unicidade por lista.
- URL de playlist/vídeo inválida: o player não embute — `srcDoEmbed` no teste cobre o formato.

---

### Task 1: Teste de guarda e as 7 peças sem vídeo

**Files:**
- Create: `src/data/videoRefs.test.js`
- Modify: `src/data/videoRefs.js` (fim de `VIDEO_REFERENCES_BY_PIECE`, antes do fechamento `};` da linha 438)

**Interfaces:**
- Consumes: `PIECE_CATALOG` de `./pieceCatalog.js`; `VIDEO_REFERENCES_BY_PIECE`, `VIDEO_REFERENCES_BY_PATTERN`, `VIDEO_REFERENCES_BY_LEVADA` de `./videoRefs.js`; `srcDoEmbed` de `../lib/videoLinks.js`.
- Produces: nenhuma API nova; só dados e teste.

- [x] **Step 1: Escrever o teste que falha**

Criar `src/data/videoRefs.test.js`:

```js
import test from "node:test";
import assert from "node:assert/strict";

import { PIECE_CATALOG } from "./pieceCatalog.js";
import {
  VIDEO_REFERENCES_BY_PIECE,
  VIDEO_REFERENCES_BY_PATTERN,
  VIDEO_REFERENCES_BY_LEVADA,
} from "./videoRefs.js";
import { srcDoEmbed } from "../lib/videoLinks.js";

const COLECOES = [
  ["peças", VIDEO_REFERENCES_BY_PIECE],
  ["padrões", VIDEO_REFERENCES_BY_PATTERN],
  ["levadas", VIDEO_REFERENCES_BY_LEVADA],
];

test("toda peça do catálogo tem ao menos um vídeo de referência", () => {
  const semVideo = PIECE_CATALOG.filter(
    (piece) => !(VIDEO_REFERENCES_BY_PIECE[piece.id]?.length),
  ).map((piece) => piece.id);

  assert.deepEqual(semVideo, []);
});

test("vídeos curados têm campos completos, URL do YouTube e ids únicos", () => {
  for (const [nome, colecao] of COLECOES) {
    for (const [chave, videos] of Object.entries(colecao)) {
      assert.ok(Array.isArray(videos) && videos.length > 0, `${nome}: ${chave}`);
      const ids = new Set();

      for (const video of videos) {
        for (const campo of ["id", "title", "url", "credit", "source"]) {
          assert.ok(video[campo]?.trim(), `${nome}/${chave}: ${campo}`);
        }
        assert.equal(video.source, "YouTube", `${nome}/${chave}: fonte`);
        assert.ok(srcDoEmbed(video.url), `${nome}/${chave}: URL ${video.url}`);
        assert.ok(!ids.has(video.id), `${nome}/${chave}: id repetido ${video.id}`);
        ids.add(video.id);
      }
    }
  }
});
```

- [x] **Step 2: Rodar o teste para ver falhar**

Run: `node --test src/data/videoRefs.test.js`

Expected: FAIL no primeiro teste com a lista das 7 peças:
`preludio-em-do-bwv-846`, `traumerei`, `gymnopedie-no-1`, `cotovia-as-estacoes`, `cancao-francesa-antiga`, `marcha-dos-soldados-op68`, `rondo-alla-turca`. O segundo teste passa.

- [x] **Step 3: Adicionar as entradas no fim de `VIDEO_REFERENCES_BY_PIECE`**

Inserir antes do `};` que fecha o objeto (depois de `"o-abre-alas": ABREALAS_VIDEOS,`):

```js
  "preludio-em-do-bwv-846": [
    {
      id: "vprel1",
      title: "The Well-Tempered Clavier, BWV 846: Prelude in C Major",
      url: "https://www.youtube.com/watch?v=AbIq5S9NCL8",
      credit: "Glenn Gould - Topic",
      source: "YouTube",
    },
    {
      id: "vprel2",
      title:
        "J. S. Bach: Prelude C Major, WTC 1, BWV 846 | Slow Piano Tutorial | Late Beginner",
      url: "https://www.youtube.com/watch?v=4Xt3DSjdFxs",
      credit: "Classical Piano Made Playable",
      source: "YouTube",
    },
  ],
  "traumerei": [
    {
      id: "vtraum1",
      title:
        'Schumann - Träumerei, "Kinderszenen" No. 7, Scenes from Childhood | Vladimir Horowitz',
      url: "https://www.youtube.com/watch?v=6z82w0l6kwE",
      credit: "Adagietto",
      source: "YouTube",
    },
    {
      id: "vtraum2",
      title: "Schumann - Träumerei, Op. 15, No. 7 - Piano Tutorial with Sheet Music",
      url: "https://www.youtube.com/watch?v=TRZ3pC_2Wx0",
      credit: "TutorialsByHugo",
      source: "YouTube",
    },
  ],
  "gymnopedie-no-1": [
    {
      id: "vgym1",
      title: "Satie - Gymnopédie No. 1 (Marnie Laird, Piano)",
      url: "https://www.youtube.com/watch?v=_8GWv6mx1XM",
      credit: "Brooklyn Duo",
      source: "YouTube",
    },
    {
      id: "vgym2",
      title:
        "How to Play Gymnopédie No. 1 by Erik Satie | Piano Tutorial + Sheet Music",
      url: "https://www.youtube.com/watch?v=tKAio0_-vzg",
      credit: "Hoffman Academy",
      source: "YouTube",
    },
  ],
  "cotovia-as-estacoes": [
    {
      id: "vcot1",
      title:
        '"March - Song of the Lark" from Tchaikovsky\'s "The Seasons" (Olga Scheps live)',
      url: "https://www.youtube.com/watch?v=-IR9RobQqRU",
      credit: "Olga Scheps",
      source: "YouTube",
    },
    {
      id: "vcot2",
      title: "Quiet Hope - Tchaikovsky March Song of the Lark(with Sheet Music)",
      url: "https://www.youtube.com/watch?v=hMXpoJmnmws",
      credit: "Sonoro Piano",
      source: "YouTube",
    },
  ],
  "cancao-francesa-antiga": [
    {
      id: "vcfran1",
      title: "Old French Song by Tchaikovsky, Op. 39 No. 16",
      url: "https://www.youtube.com/watch?v=-E0vWaQ_ayc",
      credit: "Beth Tomlin Piano",
      source: "YouTube",
    },
    {
      id: "vcfran2",
      title:
        "P. I. Tchaikovsky: „Old French Song“, Op. 39 No. 16 | Slow Piano Tutorial | Late Beginner",
      url: "https://www.youtube.com/watch?v=xNC9Twzplis",
      credit: "Classical Piano Made Playable",
      source: "YouTube",
    },
  ],
  "marcha-dos-soldados-op68": [
    {
      id: "vmarcha1",
      title:
        "Soldier's March, Op. 68, No. 2 (Album for the Young) by Schumann with Tutorial",
      url: "https://www.youtube.com/watch?v=FGkVdQvugwY",
      credit: "Tracy Xian",
      source: "YouTube",
    },
    {
      id: "vmarcha2",
      title:
        "Schumann “Soldier’s March” from Album für die Jugend, Op.68, No.2 Tutorial",
      url: "https://www.youtube.com/watch?v=U4PC2Li1QRc",
      credit: "Josh Wright",
      source: "YouTube",
    },
  ],
  "rondo-alla-turca": [
    {
      id: "vrondo1",
      title:
        'Lang Lang performs "Rondo alla turca" from Mozart\'s Piano Sonata No 11',
      url: "https://www.youtube.com/watch?v=0HhBr0t4VJ0",
      credit: "medici.tv",
      source: "YouTube",
    },
    {
      id: "vrondo2",
      title:
        'Mozart - Rondo Alla Turca "Turkish March" (Sonata No.11, 3) [Piano Tutorial]',
      url: "https://www.youtube.com/watch?v=K8dSKNB8vSo",
      credit: "Piano Music Bros.",
      source: "YouTube",
    },
  ],
```

- [x] **Step 4: Rodar o teste para ver passar**

Run: `node --test src/data/videoRefs.test.js`

Expected: PASS, 2 testes.

- [x] **Step 5: Rodar a suíte completa**

Run: `npm test`

Expected: 509 testes passando (507 + 2), 0 falhas.

---

### Task 2: Regra permanente em `AGENTS.md`

**Files:**
- Create: `AGENTS.md`

**Interfaces:**
- Consumes: nada.
- Produces: instrução lida por sessões futuras do agente neste repositório.

- [x] **Step 1: Criar `AGENTS.md` na raiz**

```markdown
# Instruções para agentes

## Vídeos de referência do repertório

Toda peça adicionada a `PIECE_CATALOG` precisa de vídeos de referência no
YouTube, mostrados no detalhe da peça.

Ao adicionar uma peça:

1. Curar 2 vídeos: uma performance (primeira, vira o player embutido) e um
   tutorial de estudo, quando existirem.
2. Verificar cada URL pelo oEmbed oficial do YouTube
   (`https://www.youtube.com/oembed?url=<url>&format=json`) e copiar título e
   canal exatamente como devolvidos.
3. Adicionar as entradas em `VIDEO_REFERENCES_BY_PIECE`
   (`src/data/videoRefs.js`), keyed pelo `id` da peça.
4. Rodar `npm test`. `src/data/videoRefs.test.js` impede que uma peça entre no
   catálogo sem ao menos um vídeo.

Exceção: peças próprias do aluno (`source: "user-file"`, sem `catalogId`) não
recebem curadoria.
```

- [x] **Step 2: Confirmar o teste de guarda e os portões**

Run: `npm test && npm run lint && npm run build`

Expected: testes PASS, lint exit 0 (só warnings pré-existentes), build ✓.

- [x] **Step 3: Conferir a working tree**

Run: `git status --short`

Expected: `AGENTS.md`, `src/data/videoRefs.js`, `src/data/videoRefs.test.js`, o spec e este plano prontos para o commit autorizado pelo João. Nenhum push.
