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

// Só 3 das 5 peças do Módulo A entraram: Lua Branca e Atraente ficaram
// bloqueadas na captura (edição-fonte em imagem/pdf não legível nesta
// sessão e downloads falharam); ver a decisão registrada no plano
// (docs/superpowers/plans/2026-11-15-trilha-brasil-de-raiz-fase-0-1.md,
// seção Task 4). Quando entrarem, subir a asserção para >= 5.
test("a família brasil existe e tem ao menos 3 padrões", () => {
  const brasil = PATTERN_CATALOG.filter((p) => p.tags.includes("brasil"));
  assert.ok(brasil.length >= 3, `família brasil com só ${brasil.length} peças`);
});
