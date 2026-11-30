import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { ERUDITE_SCORES, getEruditeScore } from "./eruditeScores.js";
import { PIECE_CATALOG } from "./pieceCatalog.js";

const ROOT = fileURLToPath(new URL("../..", import.meta.url));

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
