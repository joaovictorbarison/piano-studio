import test from "node:test";
import assert from "node:assert/strict";

import {
  MAX_BPM_MEMORY_ENTRIES,
  exerciseBpmKey,
  normalizeBpmMemory,
  normalizeExerciseName,
} from "./exerciseBpm.js";

test("normalizeExerciseName colapsa espaços e remove acentos", () => {
  assert.equal(normalizeExerciseName("  Escala Cromática "), "escala cromatica");
  assert.equal(normalizeExerciseName("TRÍO  de   Cordas"), "trio de cordas");
  assert.equal(normalizeExerciseName("!!!"), "!!!");
});

test("exerciseBpmKey usa exerciseId quando presente", () => {
  assert.equal(
    exerciseBpmKey({ exerciseId: "hanon-1", name: "qualquer coisa" }),
    "exercise:hanon-1",
  );
  assert.equal(
    exerciseBpmKey({ exerciseId: "  hanon-2  ", name: "" }),
    "exercise:hanon-2",
  );
});

test("exerciseBpmKey normaliza nome digitado", () => {
  assert.equal(exerciseBpmKey({ name: "  Escala Cromática " }), "name:escala cromatica");
  assert.equal(exerciseBpmKey({ name: "" }), null);
  assert.equal(exerciseBpmKey({ name: "!!!", exerciseId: "" }), null);
  assert.equal(exerciseBpmKey(null), null);
});

test("MAX_BPM_MEMORY_ENTRIES é 200", () => {
  assert.equal(MAX_BPM_MEMORY_ENTRIES, 200);
});

test("normalizeBpmMemory aceita números e strings numéricas, descarta o resto", () => {
  assert.deepEqual(
    normalizeBpmMemory({ a: 90, b: "150", c: "abc", d: Number.POSITIVE_INFINITY, e: 999 }),
    { a: 90, b: 150, e: 220 }, // clamp 220; "abc" e Infinity descartados
  );
  assert.deepEqual(normalizeBpmMemory("não é objeto"), {});
  assert.deepEqual(normalizeBpmMemory(null), {});
});

test("normalizeBpmMemory descarta chaves vazias ou longas demais", () => {
  const out = normalizeBpmMemory({ "": 60, ["x".repeat(65)]: 100, ok: 90 });
  assert.deepEqual(out, { ok: 90 });
});

test("normalizeBpmMemory limita a 200 entradas guardando as últimas", () => {
  const input = {};
  for (let i = 0; i < 205; i += 1) input[`k${i}`] = 60 + (i % 100);
  assert.equal(Object.keys(normalizeBpmMemory(input)).length, 200);
  assert.equal(normalizeBpmMemory(input).k204, 60 + (204 % 100));
  assert.equal(normalizeBpmMemory(input).k0, undefined);
});
