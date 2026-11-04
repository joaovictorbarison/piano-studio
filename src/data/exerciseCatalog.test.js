import test from "node:test";
import assert from "node:assert/strict";

import {
  EXERCISE_CATALOG,
  EXERCISE_CATEGORIES,
  getCatalogExercise,
  normalizeSearch,
  searchCatalog,
} from "./exerciseCatalog.js";

test("o catálogo tem ids únicos e campos obrigatórios", () => {
  const ids = new Set();
  const categoryIds = new Set(EXERCISE_CATEGORIES.map((entry) => entry.id));

  for (const exercise of EXERCISE_CATALOG) {
    assert.ok(exercise.id, "todo exercício precisa de id");
    assert.equal(ids.has(exercise.id), false, `id repetido: ${exercise.id}`);
    ids.add(exercise.id);

    assert.ok(exercise.name.trim().length > 0);
    assert.ok(categoryIds.has(exercise.category), `categoria inválida: ${exercise.category}`);
    assert.ok(Number.isFinite(exercise.minutes) && exercise.minutes > 0);
    assert.ok(exercise.guidance.trim().length > 0);
  }
});

test("getCatalogExercise encontra pelo id e devolve null quando não existe", () => {
  const found = getCatalogExercise("tec-escala-maior");

  assert.equal(found?.name, "Escala maior (2 oitavas)");
  assert.equal(getCatalogExercise("nao-existe"), null);
  assert.equal(getCatalogExercise(null), null);
});

test("normalizeSearch ignora acentos e maiúsculas", () => {
  assert.equal(normalizeSearch("Técnica"), "tecnica");
  assert.equal(normalizeSearch("  Mi MENOR "), "mi menor");
});

test("searchCatalog filtra por texto", () => {
  const results = searchCatalog({ query: "escala" });

  assert.ok(results.length >= 3);

  const term = "escala";
  assert.ok(
    results.every((exercise) =>
      `${exercise.name} ${exercise.guidance}`.toLowerCase().includes(term),
    ),
  );
  assert.ok(results.some((exercise) => exercise.name.toLowerCase().includes(term)));
});

test("searchCatalog ignora acento na busca", () => {
  const withAccent = searchCatalog({ query: "técnica" });
  const withoutAccent = searchCatalog({ query: "tecnica" });

  assert.equal(withAccent.length, withoutAccent.length);
});

test("searchCatalog filtra por categoria", () => {
  const results = searchCatalog({ category: "aquecimento" });

  assert.ok(results.length > 0);
  assert.ok(results.every((exercise) => exercise.category === "aquecimento"));
});

test("searchCatalog devolve lista vazia quando nada combina", () => {
  assert.deepEqual(searchCatalog({ query: "xilofone quântico" }), []);
});

test("todas as categorias têm pelo menos um exercício", () => {
  for (const category of EXERCISE_CATEGORIES) {
    assert.ok(
      EXERCISE_CATALOG.some((exercise) => exercise.category === category.id),
      `categoria vazia: ${category.id}`,
    );
  }
});
