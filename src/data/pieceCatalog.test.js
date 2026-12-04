import test from "node:test";
import assert from "node:assert/strict";

import {
  PIECE_CATALOG,
  PIECE_GENRES,
  createPieceFromCatalog,
  filterPieces,
  getCatalogPiece,
} from "./pieceCatalog.js";
import { getPattern } from "./patterns/index.js";

/**
 * Entradas de trilha só para teste: mantidas em separado porque o
 * catálogo real cresceu na Fase 1. Empurra as fixtures no catálogo
 * durante o teste e remove no final, mesmo se o teste falhar.
 */
function trailFixture(overrides) {
  return {
    id: "trilha-fixture",
    title: "Peça da trilha",
    composer: "Ernesto Nazareth",
    genre: "Brasil",
    level: "iniciante",
    key: "Dó maior",
    bpm: 80,
    timeSignature: "2/4",
    source: "public-domain",
    externalUrl: "",
    externalLabel: "",
    license: "Domínio público",
    notation: "",
    description: "Fixture de teste da trilha.",
    collection: "brasil-de-raiz",
    ...overrides,
  };
}

// A ordem de push é proposital: fora de ordem e com a entrada sem
// trailOrder no meio, para provar que o filtro ordena de verdade.
const TRILHA_FIXTURES = [
  trailFixture({ id: "trilha-fixture-02", title: "Segunda da trilha", trailOrder: 2 }),
  trailFixture({ id: "trilha-fixture-sem-ordem", title: "Sem ordem na trilha" }),
  trailFixture({ id: "trilha-fixture-01", title: "Primeira da trilha", trailOrder: 1 }),
  trailFixture({
    id: "trilha-fixture-03",
    title: "Terceira da trilha",
    composer: "Chiquinha Gonzaga",
    trailOrder: 3,
  }),
];

function withTrailFixtures(run) {
  PIECE_CATALOG.push(...TRILHA_FIXTURES);
  try {
    run();
  } finally {
    for (const fixture of TRILHA_FIXTURES) {
      const index = PIECE_CATALOG.indexOf(fixture);
      if (index !== -1) PIECE_CATALOG.splice(index, 1);
    }
  }
}

test("catálogo tem 44 peças com ids únicos", () => {
  assert.equal(PIECE_CATALOG.length, 44);
  assert.equal(new Set(PIECE_CATALOG.map((p) => p.id)).size, 44);
});

const ERUDITAS_ESPERADAS = [
  {
    id: "preludio-em-do-bwv-846",
    title: "Prelúdio em Dó maior, BWV 846",
    composer: "Johann Sebastian Bach",
    level: "intermediario",
    key: "Dó maior",
    bpm: 80,
    timeSignature: "4/4",
    externalUrl: "https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=5",
    externalLabel: "Mutopia Project — Prelúdio I do Cravo Bem Temperado, BWV 846 (PDF e MIDI)",
    license: "Domínio público — Bach (†1750); diagramação Mutopia em domínio público",
  },
  {
    id: "traumerei",
    title: "Träumerei (Cenas Infantis, Op.15 nº7)",
    composer: "Robert Schumann",
    level: "iniciante",
    key: "Fá maior",
    bpm: 66,
    timeSignature: "4/4",
    externalUrl: "https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=504",
    externalLabel: "Mutopia Project — Träumerei, Op.15 nº7 (PDF e MIDI)",
    license: "Domínio público — Schumann (†1856); diagramação Mutopia em domínio público",
  },
  {
    id: "gymnopedie-no-1",
    title: "Gymnopédie nº 1",
    composer: "Erik Satie",
    level: "iniciante",
    key: "Ré maior",
    bpm: 60,
    timeSignature: "3/4",
    externalUrl: "https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=37",
    externalLabel: "Mutopia Project — Gymnopédie nº 1 (PDF e MIDI)",
    license: "Domínio público — Satie (†1925); diagramação Mutopia em domínio público",
  },
  {
    id: "cotovia-as-estacoes",
    title: "Canção da Cotovia (As Estações, Op.37a nº3)",
    composer: "Pyotr Ilyich Tchaikovsky",
    level: "iniciante",
    key: "Sol menor",
    bpm: 108,
    timeSignature: "2/4",
    externalUrl: "https://imslp.org/wiki/The_Seasons,_Op.37a_(Tchaikovsky,_Pyotr)",
    externalLabel: "IMSLP — As Estações, Op.37a (partituras em domínio público)",
    license: "Domínio público — Tchaikovsky (†1893); edições antigas em domínio público na IMSLP",
  },
  {
    id: "cancao-francesa-antiga",
    title: "Canção Francesa Antiga, Op.39 nº16",
    composer: "Pyotr Ilyich Tchaikovsky",
    level: "iniciante",
    key: "Sol menor",
    bpm: 100,
    timeSignature: "2/4",
    externalUrl: "https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=2080",
    externalLabel: "Mutopia Project — Old French Song, Op.39 nº16 (PDF e MIDI)",
    license: "Domínio público — Tchaikovsky (†1893); diagramação Mutopia em domínio público",
  },
  {
    id: "marcha-dos-soldados-op68",
    title: "Marcha dos Soldados, Op.68 nº2",
    composer: "Robert Schumann",
    level: "iniciante",
    key: "Sol maior",
    bpm: 112,
    timeSignature: "2/4",
    externalUrl: "https://imslp.org/wiki/Album_f%C3%BCr_die_Jugend,_Op.68_(Schumann,_Robert)",
    externalLabel: "IMSLP — Álbum para a Juventude, Op.68 (partituras em domínio público)",
    license: "Domínio público — Schumann (†1856); edições antigas em domínio público na IMSLP",
  },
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
];

test("sete peças eruditas em domínio público têm fonte, tom e compasso conferidos", () => {
  for (const esperada of ERUDITAS_ESPERADAS) {
    const piece = getCatalogPiece(esperada.id);
    assert.ok(piece, `peça ausente: ${esperada.id}`);
    for (const campo of [
      "title",
      "composer",
      "level",
      "key",
      "bpm",
      "timeSignature",
      "externalUrl",
      "externalLabel",
      "license",
    ]) {
      assert.equal(piece[campo], esperada[campo], `${esperada.id}.${campo}`);
    }
    assert.equal(piece.genre, "Clássico", `${esperada.id}.genre`);
    assert.equal(piece.source, "public-domain", `${esperada.id}.source`);
    assert.equal(piece.notation, "", `${esperada.id}.notation`);
    assert.ok(piece.description.length > 0, `${esperada.id}.description`);
  }

  const iniciantes = filterPieces({ genre: "Clássico", level: "iniciante" })
    .map((piece) => piece.id);
  for (const esperada of ERUDITAS_ESPERADAS.filter((p) => p.level === "iniciante")) {
    assert.ok(iniciantes.includes(esperada.id), `${esperada.id} deveria estar no filtro de iniciantes`);
  }
});

test("todos os gêneros do catálogo estão na lista de filtros", () => {
  for (const piece of PIECE_CATALOG) {
    assert.ok(
      PIECE_GENRES.includes(piece.genre),
      `gênero desconhecido: ${piece.genre}`,
    );
  }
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

test("filterPieces com collection devolve só a trilha em ordem crescente de trailOrder", () => {
  withTrailFixtures(() => {
    const result = filterPieces({ collection: "brasil-de-raiz" });

    assert.deepEqual(
      result.map((piece) => piece.id),
      [
        "ciranda-cirandinha",
        "trilha-fixture-01",
        "atirei-o-pau-no-gato",
        "trilha-fixture-02",
        "hino-nacional",
        "trilha-fixture-03",
        "lua-branca",
        "o-abre-alas",
        "brejeiro",
        "tico-tico-no-fuba",
        "jura",
        "com-que-roupa",
        "peixe-vivo",
        "o-cravo-e-a-rosa",
        "se-esta-rua-fosse-minha",
        "terezinha-de-jesus",
        "a-canoa-virou",
        "fui-no-tororo",
        "sapo-cururu",
        "cai-cai-balao",
        "marcha-soldado",
        "a-barata-diz-que-tem",
        "odeon",
        "corta-jaca",
        "fita-amarela",
        "palpite-infeliz",
        "ultimo-desejo",
        "garota-de-ipanema",
        "carinhoso",
        "choros-no-1",
        "marina",
        "trilha-fixture-sem-ordem",
      ],
    );
    assert.ok(result.every((piece) => piece.collection === "brasil-de-raiz"));
  });
});

test("filterPieces com collection e busca mantém a ordem por trailOrder", () => {
  withTrailFixtures(() => {
    const result = filterPieces({ collection: "brasil-de-raiz", query: "nazareth" });

    assert.deepEqual(
      result.map((piece) => piece.id),
      [
        "trilha-fixture-01",
        "trilha-fixture-02",
        "brejeiro",
        "odeon",
        "trilha-fixture-sem-ordem",
      ],
    );
  });
});

test("filterPieces com collection deixa entradas sem trailOrder por último, com ordem estável", () => {
  withTrailFixtures(() => {
    const result = filterPieces({ collection: "brasil-de-raiz" });
    const ids = result.map((piece) => piece.id);

    assert.equal(ids[ids.length - 1], "trilha-fixture-sem-ordem");
    for (const orderedId of [
      "trilha-fixture-01",
      "trilha-fixture-02",
      "trilha-fixture-03",
    ]) {
      assert.ok(
        ids.indexOf(orderedId) < ids.indexOf("trilha-fixture-sem-ordem"),
        `${orderedId} deveria vir antes de trilha-fixture-sem-ordem`,
      );
    }
  });
});

test("peças public-domain da coleção brasil-de-raiz resolvem patternId, exceto as fichas de escuta", () => {
  const rows = PIECE_CATALOG.filter(
    (p) => p.collection === "brasil-de-raiz" && p.source === "public-domain",
  );

  const embedded = rows.filter((p) => p.patternId);
  assert.equal(embedded.length, 5, "só o Módulo A tem partitura tocável");
  for (const piece of embedded) {
    assert.ok(
      getPattern(piece.patternId),
      `${piece.id} aponta para patternId inexistente: ${piece.patternId}`,
    );
  }

  const listen = rows.filter((p) => !p.patternId);
  assert.deepEqual(
    listen.map((p) => p.id).sort(),
    [
      "a-barata-diz-que-tem",
      "a-canoa-virou",
      "brejeiro",
      "cai-cai-balao",
      "com-que-roupa",
      "corta-jaca",
      "fita-amarela",
      "fui-no-tororo",
      "jura",
      "marcha-soldado",
      "odeon",
      "o-cravo-e-a-rosa",
      "palpite-infeliz",
      "peixe-vivo",
      "sapo-cururu",
      "se-esta-rua-fosse-minha",
      "terezinha-de-jesus",
      "tico-tico-no-fuba",
      "ultimo-desejo",
    ].sort(),
  );
  for (const piece of listen) {
    assert.ok(
      piece.externalUrl.length > 0,
      `${piece.id} ficha sem externalUrl`,
    );
    assert.ok(piece.license.length > 0, `${piece.id} ficha sem license`);
  }

  assert.equal(rows.length, 24, "5 embutidas (Módulo A) + 19 fichas de escuta");
});

test("filterPieces com collection brasil-de-raiz devolve a trilha em [1..5, 6..19, 81..85, 91..94]", () => {
  const result = filterPieces({ collection: "brasil-de-raiz" });

  assert.deepEqual(
    result.map((piece) => piece.trailOrder),
    [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 81, 82, 83, 84, 85, 91, 92, 93, 94],
  );
  assert.deepEqual(
    result.map((piece) => piece.id),
    [
      "ciranda-cirandinha",
      "atirei-o-pau-no-gato",
      "hino-nacional",
      "lua-branca",
      "o-abre-alas",
      "brejeiro",
      "tico-tico-no-fuba",
      "jura",
      "com-que-roupa",
      "peixe-vivo",
      "o-cravo-e-a-rosa",
      "se-esta-rua-fosse-minha",
      "terezinha-de-jesus",
      "a-canoa-virou",
      "fui-no-tororo",
      "sapo-cururu",
      "cai-cai-balao",
      "marcha-soldado",
      "a-barata-diz-que-tem",
      "odeon",
      "corta-jaca",
      "fita-amarela",
      "palpite-infeliz",
      "ultimo-desejo",
      "garota-de-ipanema",
      "carinhoso",
      "choros-no-1",
      "marina",
    ],
  );
});

test("nenhum link da coleção brasil-de-raiz tem patternId", () => {
  const links = PIECE_CATALOG.filter(
    (p) => p.collection === "brasil-de-raiz" && p.source === "link",
  );

  assert.equal(links.length, 4);
  for (const piece of links) {
    assert.equal(
      piece.patternId,
      undefined,
      `${piece.id} é link e não deveria ter patternId`,
    );
  }
});

test("filterPieces combina gênero, nível e tom", () => {
  const classicos = filterPieces({ genre: "Clássico" });
  assert.ok(classicos.every((p) => p.genre === "Clássico"));

  const iniciantes = filterPieces({ level: "iniciante" });
  assert.ok(iniciantes.every((p) => p.level === "iniciante"));

  const emDo = filterPieces({ key: "Dó maior" });
  assert.ok(emDo.every((p) => p.key === "Dó maior"));
});

test("peças com link não embutem notação e têm fonte legal", () => {
  const protegidas = PIECE_CATALOG.filter((p) => p.source === "link");

  assert.ok(protegidas.length >= 3);
  for (const piece of protegidas) {
    assert.equal(piece.notation, "");
    assert.ok(piece.externalUrl.startsWith("https://"));
    assert.ok(piece.externalLabel.length > 0);
  }
});

test("createPieceFromCatalog vira uma peça pessoal com snapshot", () => {
  const piece = createPieceFromCatalog(getCatalogPiece("ode-a-alegria"));

  assert.equal(piece.catalogId, "ode-a-alegria");
  assert.equal(piece.title, "Ode à Alegria");
  assert.equal(piece.source, "public-domain");
  assert.equal(piece.stage, "aprendendo");
  assert.ok(piece.id.startsWith("pec_"));
});
