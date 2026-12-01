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
  ["ode-a-alegria", "C", "major", 100, { 1: "right", 2: "left" }],
  ["fur-elise", "A", "minor", 72, { 1: "right", 2: "left" }],
  ["greensleeves", "A", "minor", 90, { 1: "right" }],
  ["minueto-em-sol", "G", "major", 108, { 1: "right", 2: "left" }],
  ["clair-de-lune", "Db", "major", 66, { 1: "right", 2: "left" }],
  ["the-entertainer", "C", "major", 100, { 1: "right", 2: "left" }],
  ["brilha-brilha", "C", "major", 100, { 1: "right", 2: "left", 3: "ignore", 4: "ignore", 5: "ignore", 6: "ignore", 7: "ignore", 8: "ignore", 9: "ignore", 10: "ignore", 11: "ignore", 12: "ignore", 13: "ignore", 14: "ignore", 15: "ignore", 16: "ignore", 17: "ignore", 18: "ignore", 19: "ignore", 20: "ignore", 21: "ignore", 22: "ignore", 23: "ignore", 24: "ignore", 25: "ignore", 26: "ignore" }],
  ["rondo-alla-turca", "A", "minor", 120, { 1: "right", 2: "left" }],
];

const MUTOPIA_SOURCE_IDS = {
  "ode-a-alegria": 528,
  "fur-elise": 931,
  "greensleeves": 109,
  "minueto-em-sol": 75,
  "clair-de-lune": 1778,
  "the-entertainer": 263,
  "brilha-brilha": 2236,
  "rondo-alla-turca": 108,
};

test("quatorze partituras embutidas, com arquivo presente e metadados do catálogo", () => {
  assert.equal(ERUDITE_SCORES.length, 14);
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
  for (const [id, mutopiaId] of Object.entries(MUTOPIA_SOURCE_IDS)) {
    const score = getEruditeScore(id);
    assert.equal(score.credit, "Mutopia Project (domínio público)", id);
    assert.equal(score.license, "Domínio público", id);
    assert.equal(score.licenseUrl, "https://www.mutopiaproject.org/legal.html#publicdomain", id);
    assert.equal(score.sourceUrl, `https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=${mutopiaId}`, id);
  }
  assert.ok(getEruditeScore("minueto-em-sol"));
  assert.equal(getEruditeScore("yesterday"), null);
});
