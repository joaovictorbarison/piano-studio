import test from "node:test";
import assert from "node:assert/strict";

import {
  QUIZ_THEMES,
  createQuiz,
  createSeededRandom,
  getAvailableThemes,
  levelFromSettings,
} from "./quiz.js";

test("createSeededRandom é determinístico e fica entre 0 e 1", () => {
  const a = createSeededRandom("2026-11-08");
  const b = createSeededRandom("2026-11-08");
  const first = [a(), a(), a()];
  const second = [b(), b(), b()];
  assert.deepEqual(first, second);
  for (const value of first) assert.ok(value >= 0 && value < 1);

  const other = createSeededRandom("outro");
  assert.notDeepEqual([other(), other(), other()], first);
});

test("levelFromSettings traduz o nível do aluno", () => {
  assert.equal(levelFromSettings("iniciante"), 1);
  assert.equal(levelFromSettings("basico"), 2);
  assert.equal(levelFromSettings("intermediario"), 2);
  assert.equal(levelFromSettings("avancado"), 3);
  assert.equal(levelFromSettings(null), 1);
});

test("a mesma semente devolve exatamente as mesmas perguntas", () => {
  const options = { level: 2, theme: "mixed", count: 10, seed: "2026-11-08" };
  assert.deepEqual(createQuiz(options), createQuiz(options));
  assert.notDeepEqual(
    createQuiz(options),
    createQuiz({ ...options, seed: "2026-11-09" }),
  );
});

test("cada pergunta tem 4 opções únicas, resposta válida e explicação", () => {
  for (const theme of QUIZ_THEMES.map((entry) => entry.id)) {
    const quiz = createQuiz({ level: 3, theme, count: 10, seed: theme });
    assert.equal(quiz.length, 10);
    for (const question of quiz) {
      assert.equal(question.theme, theme);
      assert.equal(question.options.length, 4);
      assert.equal(new Set(question.options).size, 4);
      assert.ok(question.answerIndex >= 0 && question.answerIndex < 4);
      assert.ok(question.explanation.length > 20);
      assert.equal(question.prompt.includes("undefined"), false);
      assert.equal(question.options[question.answerIndex].includes("undefined"), false);
    }
  }
});

test("nível 1 fica nas tonalidades com até 2 acidentes", () => {
  const allowed = new Set(["C", "G", "F", "D", "Bb"]);
  const quiz = createQuiz({ level: 1, theme: "mixed", count: 30, seed: "facil" });
  for (const question of quiz) {
    assert.ok(allowed.has(question.keyId), question.keyId);
    assert.ok(["armaduras", "relativas", "quintas"].includes(question.theme));
  }
});

test("getAvailableThemes limita o nível 1 aos temas fáceis", () => {
  assert.deepEqual(getAvailableThemes(1), ["armaduras", "relativas", "quintas"]);
  assert.deepEqual(
    getAvailableThemes(2),
    QUIZ_THEMES.map((theme) => theme.id),
  );
  assert.deepEqual(
    getAvailableThemes(3),
    QUIZ_THEMES.map((theme) => theme.id),
  );
});

test("explicações de armação não dizem 'tem sem acidentes'", () => {
  for (let index = 0; index < 5; index += 1) {
    const quiz = createQuiz({
      level: 1,
      theme: "armaduras",
      count: 25,
      seed: `armadura-${index}`,
    });

    for (const question of quiz) {
      assert.equal(question.explanation.includes("tem sem acidentes"), false);
    }
  }
});
