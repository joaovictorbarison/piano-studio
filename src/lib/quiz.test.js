import test from "node:test";
import assert from "node:assert/strict";

import { CIRCLE_OF_FIFTHS, getPositionNames } from "../data/theory.js";
import {
  QUIZ_THEMES,
  createAdaptiveQuiz,
  createQuiz,
  createSeededRandom,
  getAvailableThemes,
  levelFromSettings,
} from "./quiz.js";

/**
 * Índice da tonalidade no ciclo a partir do nome mostrado na opção.
 *
 * As opções podem vir na grafia de sustenidos ou de bemóis; as duas são
 * procuradas.
 */
function circleIndexFor(label) {
  return CIRCLE_OF_FIFTHS.findIndex((entry) =>
    ["sharp", "flat"].some(
      (spelling) => getPositionNames(entry, spelling).major === label,
    ),
  );
}

function circleDistance(first, second) {
  const size = CIRCLE_OF_FIFTHS.length;
  const difference = Math.abs(first - second) % size;
  return Math.min(difference, size - difference);
}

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

test("o quiz não repete o mesmo enunciado", () => {
  for (const level of [1, 2, 3]) {
    for (const theme of ["mixed", ...getAvailableThemes(level)]) {
      const quiz = createQuiz({
        level,
        theme,
        count: 10,
        seed: `sem-repeticao-${level}-${theme}`,
      });

      assert.equal(quiz.length, 10, `nível ${level}, tema ${theme}`);
      assert.equal(
        new Set(quiz.map((question) => question.prompt)).size,
        10,
        `nível ${level}, tema ${theme}`,
      );
    }
  }
});

test("temas com poucas tonalidades ganham variantes de pergunta", () => {
  const relativas = createQuiz({
    level: 1,
    theme: "relativas",
    count: 10,
    seed: "variantes",
  });
  assert.ok(relativas.some((question) => question.prompt.includes("relativa menor de")));
  assert.ok(relativas.some((question) => question.prompt.includes("relativa maior de")));

  const quintas = createQuiz({
    level: 1,
    theme: "quintas",
    count: 10,
    seed: "variantes",
  });
  assert.ok(quintas.some((question) => question.prompt.includes("vem depois")));
  assert.ok(quintas.some((question) => question.prompt.includes("vem antes")));

  const armaduras = createQuiz({
    level: 1,
    theme: "armaduras",
    count: 10,
    seed: "variantes",
  });
  assert.ok(armaduras.some((question) => question.prompt.startsWith("Quantos acidentes")));
  assert.ok(armaduras.some((question) => question.prompt.startsWith("Qual tonalidade maior")));
});

test("nível 3 acrescenta notas do acorde, vii° e enarmonia", () => {
  const campos = createQuiz({
    level: 3,
    theme: "campos",
    count: 60,
    seed: "notas-do-acorde",
  });
  assert.ok(
    campos.some((question) =>
      question.prompt.startsWith("Quais notas formam o acorde"),
    ),
  );

  const qualidades = createQuiz({
    level: 3,
    theme: "qualidades",
    count: 30,
    seed: "setimo-grau",
  });
  assert.ok(
    qualidades.some(
      (question) =>
        question.prompt.includes("vii°") &&
        question.prompt.includes("Quais notas"),
    ),
  );

  for (const theme of ["armaduras", "relativas"]) {
    const quiz = createQuiz({
      level: 3,
      theme,
      count: 30,
      seed: `enarmonia-${theme}`,
    });
    assert.ok(
      quiz.some((question) => question.prompt.includes("F# e Gb")),
      `enarmonia ausente em ${theme}`,
    );
  }
});

test("níveis 2 e 3 não entregam o mesmo quiz", () => {
  for (const seed of ["a", "b", "c"]) {
    const level2 = createQuiz({ level: 2, theme: "mixed", count: 10, seed });
    const level3 = createQuiz({ level: 3, theme: "mixed", count: 10, seed });

    assert.notDeepEqual(
      level2.map((question) => question.prompt),
      level3.map((question) => question.prompt),
      `semente ${seed}`,
    );
  }
});

test("distratores de quintas ficam longe no nível 1 e vizinhos no nível 3", () => {
  const easy = createQuiz({
    level: 1,
    theme: "quintas",
    count: 20,
    seed: "distratores-faceis",
  });
  for (const question of easy) {
    const answer = circleIndexFor(question.options[question.answerIndex]);
    assert.notEqual(answer, -1, question.prompt);

    for (const option of question.options) {
      if (option === question.options[question.answerIndex]) continue;
      const index = circleIndexFor(option);
      assert.notEqual(index, -1, option);
      assert.ok(
        circleDistance(answer, index) >= 3,
        `${question.prompt} ofereceu ${option} como distrator próximo`,
      );
    }
  }

  const hard = createQuiz({
    level: 3,
    theme: "quintas",
    count: 20,
    seed: "distratores-dificeis",
  });
  for (const question of hard) {
    const answer = circleIndexFor(question.options[question.answerIndex]);
    const current = question.prompt.includes("vem depois")
      ? (answer - 1 + CIRCLE_OF_FIFTHS.length) % CIRCLE_OF_FIFTHS.length
      : (answer + 1) % CIRCLE_OF_FIFTHS.length;

    for (const option of question.options) {
      if (option === question.options[question.answerIndex]) continue;
      const index = circleIndexFor(option);
      assert.notEqual(index, current, `${question.prompt} ofereceu a atual`);
      assert.ok(
        circleDistance(answer, index) <= 2,
        `${question.prompt} ofereceu ${option} como distrator distante`,
      );
    }
  }
});

test("quiz misto cobre todos os temas do nível", () => {
  for (const level of [1, 2, 3]) {
    const available = getAvailableThemes(level);

    for (const seed of ["a", "b", "c", "d", "e"]) {
      const quiz = createQuiz({ level, theme: "mixed", count: 10, seed });
      const themes = [...new Set(quiz.map((question) => question.theme))].sort();

      assert.deepEqual(themes, [...available].sort(), `nível ${level}, semente ${seed}`);
    }
  }
});

test("tema explícito é respeitado em qualquer nível", () => {
  for (const theme of ["campos", "qualidades"]) {
    const quiz = createQuiz({ level: 1, theme, count: 5, seed: "explicito" });
    assert.equal(quiz.length, 5);
    assert.equal(quiz.every((question) => question.theme === theme), true);
  }
});

test("createAdaptiveQuiz respeita plano, níveis e semente", () => {
  const plan = [
    { theme: "campos", level: 1, count: 4 },
    { theme: "quintas", level: 3, count: 6 },
  ];
  const first = createAdaptiveQuiz({ plan, seed: "2026-11-09" });
  const second = createAdaptiveQuiz({ plan, seed: "2026-11-09" });

  assert.equal(first.length, 10);
  assert.deepEqual(first, second);
  assert.equal(
    first.slice(0, 4).every((q) => q.theme === "campos" && q.level === 1),
    true,
  );
  assert.equal(
    first.slice(4).every((q) => q.theme === "quintas" && q.level === 3),
    true,
  );
  assert.equal(new Set(first.map((q) => q.id)).size, 10);
  assert.deepEqual(createAdaptiveQuiz({ plan: [], seed: "x" }), []);
});
