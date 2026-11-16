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
    assert.ok(
      getPattern(levada.patternId),
      `levada ${levada.id} aponta para ${levada.patternId}`,
    );
  }
});

test("todas as 30 levadas têm partitura tocável", () => {
  for (const levada of LEVADA_CATALOG) {
    assert.ok(
      levada.patternId,
      `levada ${levada.id} está sem padrão próprio`,
    );
    assert.ok(
      getPattern(levada.patternId),
      `levada ${levada.id} aponta para padrão inexistente`,
    );
  }
});

test("as progressões executáveis existem e têm ao menos 6 padrões", () => {
  const progressoes = PATTERN_CATALOG.filter((p) =>
    p.tags.includes("progressoes"),
  );
  assert.ok(
    progressoes.length >= 6,
    `família progressoes com só ${progressoes.length} padrões`,
  );
  for (const pattern of progressoes) {
    assert.ok(getPattern(pattern.id));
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
// sessão e downloads falharam); ver a decisão registrada no
// docs/trilha-brasil-de-raiz-verificacao.md (Estado final da Fase 1).
// Quando entrarem, subir a asserção para >= 5.
test("a família brasil existe e tem ao menos 3 padrões", () => {
  const brasil = PATTERN_CATALOG.filter((p) => p.tags.includes("brasil"));
  assert.ok(brasil.length >= 3, `família brasil com só ${brasil.length} peças`);
});

test("o piloto de exercícios tem as seis partituras tocáveis", () => {
  const exercicios = [
    "tec-escala-maior",
    "tec-arpejo",
    "tec-dedilhado-triades",
    "tec-acordes-quebrados",
    "tec-baixo-alberti",
    "tec-arpejo-setima",
  ];

  for (const id of exercicios) {
    assert.ok(getPattern(id === "tec-escala-maior" ? "esc-c-maior" : id));
  }
});

test("os seis exercícios do piloto estão ligados a uma partitura", () => {
  const piloto = [
    "tec-escala-maior",
    "tec-arpejo",
    "tec-dedilhado-triades",
    "tec-acordes-quebrados",
    "tec-baixo-alberti",
    "tec-arpejo-setima",
  ];

  for (const id of piloto) {
    const exercicio = EXERCISE_CATALOG.find((entry) => entry.id === id);
    assert.ok(exercicio, `exercício ${id} sumiu do catálogo`);
    assert.ok(exercicio.patternId, `exercício ${id} está sem patternId`);
  }
});
