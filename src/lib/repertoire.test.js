import test from "node:test";
import assert from "node:assert/strict";

import { createPiece } from "../domain.js";
import {
  attachmentsByCatalogId,
  filterRepertoire,
  getPieceById,
  getPieceTitle,
  piecesWithAttachments,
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

test("filterRepertoire busca por compositor", () => {
  const pieces = [
    createPiece({ id: "pec_1", title: "Ode", composer: "Beethoven" }),
    createPiece({ id: "pec_2", title: "Imagine", composer: "John Lennon" }),
  ];

  assert.deepEqual(
    filterRepertoire(pieces, { query: "lennon" }).map((p) => p.id),
    ["pec_2"],
  );
});

test("filterRepertoire devolve tudo com filtros vazios", () => {
  const pieces = samplePieces();

  assert.equal(filterRepertoire(pieces, {}).length, 2);
  assert.equal(filterRepertoire(pieces, { query: "   " }).length, 2);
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

test("piecesWithAttachments devolve só peças com arquivo anexado", () => {
  const pieces = [
    createPiece({
      id: "pec_1",
      title: "Com PDF",
      attachment: { id: "att_1", name: "a.pdf", type: "application/pdf", size: 100 },
    }),
    createPiece({ id: "pec_2", title: "Sem anexo" }),
    createPiece({
      id: "pec_3",
      title: "Com imagem",
      attachment: { id: "att_2", name: "foto.jpg", type: "image/jpeg", size: 200 },
    }),
  ];

  assert.deepEqual(
    piecesWithAttachments(pieces).map((piece) => piece.id),
    ["pec_1", "pec_3"],
  );
  assert.deepEqual(piecesWithAttachments(null), []);
  assert.deepEqual(piecesWithAttachments(undefined), []);
});

test("attachmentsByCatalogId mapeia catalogId -> anexo", () => {
  const pieces = [
    createPiece({
      id: "pec_1",
      catalogId: "lua-branca",
      title: "Com anexo",
      attachment: { id: "att_1", name: "a.pdf", type: "application/pdf", size: 100 },
    }),
    createPiece({
      id: "pec_2",
      catalogId: "ciranda-cirandinha",
      title: "Sem anexo",
    }),
    createPiece({
      id: "pec_3",
      catalogId: null,
      title: "Peça própria",
      attachment: { id: "att_2", name: "b.pdf", type: "application/pdf", size: 200 },
    }),
  ];

  const map = attachmentsByCatalogId(pieces);

  assert.equal(map.size, 1);
  assert.equal(map.get("lua-branca").id, "att_1");
  assert.equal(map.has("ciranda-cirandinha"), false);
  assert.deepEqual([...attachmentsByCatalogId(null)], []);
});
