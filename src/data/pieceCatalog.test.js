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
