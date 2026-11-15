import test from "node:test";
import assert from "node:assert/strict";

import { formatKey, parsePortugueseKey } from "./keys.js";

test("parsePortugueseKey entende as grafias do catálogo", () => {
  assert.deepEqual(parsePortugueseKey("Dó maior"), { tonic: "C", mode: "major" });
  assert.deepEqual(parsePortugueseKey("Sol maior"), { tonic: "G", mode: "major" });
  assert.deepEqual(parsePortugueseKey("Fá sustenido menor"), { tonic: "F#", mode: "minor" });
  assert.deepEqual(parsePortugueseKey("Si bemol maior"), { tonic: "Bb", mode: "major" });
});

test("parsePortugueseKey devolve null para texto que não é tonalidade", () => {
  assert.equal(parsePortugueseKey(""), null);
  assert.equal(parsePortugueseKey("levada de bossa"), null);
  assert.equal(parsePortugueseKey("Ré sustenido"), null);
});

test("formatKey escreve em português", () => {
  assert.equal(formatKey({ tonic: "C", mode: "major" }), "Dó maior");
  assert.equal(formatKey({ tonic: "F#", mode: "minor" }), "Fá sustenido menor");
});
