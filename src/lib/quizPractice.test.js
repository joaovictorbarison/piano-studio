import test from "node:test";
import assert from "node:assert/strict";

import { practiceSuggestionsForWrongQuestions } from "./quizPractice.js";

test("cada tema mapeado produz uma sugestão", () => {
  const out = practiceSuggestionsForWrongQuestions([
    { theme: "armaduras" },
    { theme: "relativas" },
    { theme: "quintas" },
    { theme: "campos" },
    { theme: "qualidades" },
  ]);

  assert.equal(out.length, 5);
  assert.deepEqual(
    out.map((s) => s.theme),
    ["armaduras", "relativas", "quintas", "campos", "qualidades"],
  );
  for (const suggestion of out) {
    assert.ok(suggestion.exerciseId, "exercício");
    assert.ok(suggestion.name, "nome");
    assert.ok(suggestion.minutes > 0, "minutos");
    assert.ok(suggestion.reason.length > 10, "razão explicada");
    assert.ok(suggestion.themeLabel, "rótulo do tema");
  }
});

test("temas repetidos só produzem uma sugestão", () => {
  const out = practiceSuggestionsForWrongQuestions([
    { theme: "armaduras" },
    { theme: "armaduras" },
    { theme: "armaduras" },
  ]);

  assert.equal(out.length, 1);
  assert.equal(out[0].theme, "armaduras");
});

test("temas desconhecidos são ignorados sem quebrar", () => {
  const out = practiceSuggestionsForWrongQuestions([
    { theme: "inventado" },
    { theme: "campos" },
    null,
    undefined,
    {},
  ]);

  assert.equal(out.length, 1);
  assert.equal(out[0].theme, "campos");
});

test("sem erros, nenhuma sugestão", () => {
  assert.deepEqual(practiceSuggestionsForWrongQuestions([]), []);
  assert.deepEqual(practiceSuggestionsForWrongQuestions(null), []);
  assert.deepEqual(practiceSuggestionsForWrongQuestions(undefined), []);
});

test("aceita o formato de applyQuizResult ({ question, chosen })", () => {
  const out = practiceSuggestionsForWrongQuestions([
    { question: { theme: "campos" }, chosen: 0 },
    { question: { theme: "armaduras" }, chosen: 2 },
  ]);

  assert.deepEqual(out.map((s) => s.theme), ["campos", "armaduras"]);
});
