import test from "node:test";
import assert from "node:assert/strict";

import { PATTERN_CATALOG, getPattern } from "./index.js";
import { LEVADA_CATALOG } from "../levadaCatalog.js";
import { EXERCISE_CATALOG } from "../exerciseCatalog.js";

test("o catálogo de padrões tem ids únicos", () => {
  const ids = PATTERN_CATALOG.map((p) => p.id);
  assert.equal(new Set(ids).size, ids.length);
});

test("todo patternId do catálogo de levadas existe no catálogo de padrões", () => {
  for (const levada of LEVADA_CATALOG) {
    if (!levada.patternId) continue;
    assert.ok(getPattern(levada.patternId), `levada ${levada.id} aponta para ${levada.patternId}`);
  }
});

test("todo patternId do catálogo de exercícios existe no catálogo de padrões", () => {
  for (const exercicio of EXERCISE_CATALOG) {
    if (!exercicio.patternId) continue;
    assert.ok(getPattern(exercicio.patternId));
  }
});

test("o piloto tem uma levada e uma escala", () => {
  assert.ok(PATTERN_CATALOG.length >= 2);
  assert.ok(PATTERN_CATALOG.some((p) => p.id.startsWith("esc-")));
  assert.ok(PATTERN_CATALOG.some((p) => p.id.startsWith("lev-")));
});
