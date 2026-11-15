import test from "node:test";
import assert from "node:assert/strict";

import {
  addToReview,
  applyQuizResult,
  buildDailyPlan,
  canUnlock,
  createQuizProgress,
  difficultyForStars,
  ensureDailyPlan,
  levelForXp,
  normalizeQuizProgress,
  quizStreak,
  resolveReview,
  starsForResults,
  starsForTopic,
  totalStars,
  unlockedAfterResults,
  xpIntoLevel,
} from "./quizProgress.js";

const results = (correct, total) =>
  Array.from({ length: total }, (_, index) => index < correct);

test("starsForResults usa as faixas do design", () => {
  assert.equal(starsForResults([]), 0);
  assert.equal(starsForResults(results(0, 4)), 0);
  assert.equal(starsForResults(results(5, 10)), 1);
  assert.equal(starsForResults(results(6, 10)), 2);
  assert.equal(starsForResults(results(7, 10)), 3);
  assert.equal(starsForResults(results(8, 10)), 4);
  assert.equal(starsForResults(results(9, 10)), 5);
  assert.equal(starsForResults(results(10, 10)), 5);
});

test("difficultyForStars e levelForXp seguem as tabelas", () => {
  assert.deepEqual(
    [0, 1, 2, 3, 4, 5].map(difficultyForStars),
    [1, 1, 2, 2, 3, 3],
  );
  assert.equal(levelForXp(0), 1);
  assert.equal(levelForXp(119), 1);
  assert.equal(levelForXp(120), 2);
  assert.equal(levelForXp(240), 3);
  assert.deepEqual(xpIntoLevel(150), {
    level: 2,
    into: 30,
    needed: 120,
    percent: 25,
  });
});

test("createQuizProgress cria os cinco assuntos e o desbloqueio inicial", () => {
  const starter = createQuizProgress();
  assert.equal(starter.xp, 0);
  assert.deepEqual(starter.unlocked, ["armaduras", "relativas", "quintas"]);
  assert.equal(Object.keys(starter.topics).length, 5);
  assert.equal(createQuizProgress({ level: "avancado" }).unlocked.length, 5);

  starter.topics.armaduras.results = results(8, 10);
  assert.equal(starsForTopic(starter, "armaduras"), 4);
  assert.equal(totalStars(starter), 4);
});

test("quizStreak conta dias consecutivos, aceita ontem e preserva o melhor", () => {
  assert.deepEqual(quizStreak([], "2026-11-09"), { current: 0, best: 0 });
  assert.deepEqual(
    quizStreak(["2026-11-09", "2026-11-08", "2026-11-07"], "2026-11-09"),
    { current: 3, best: 3 },
  );
  assert.deepEqual(
    quizStreak(["2026-11-09", "2026-11-08", "2026-11-07"], "2026-11-10"),
    { current: 3, best: 3 },
  );
  assert.deepEqual(
    quizStreak(["2026-11-09", "2026-11-08", "2026-11-07"], "2026-11-11"),
    { current: 0, best: 3 },
  );
  assert.deepEqual(
    quizStreak(
      ["2026-11-01", "2026-11-02", "2026-11-03", "2026-11-08"],
      "2026-11-09",
    ),
    { current: 1, best: 3 },
  );
  assert.deepEqual(
    quizStreak(["2026-11-09", "2026-11-09", "2026-11-08"], "2026-11-09"),
    { current: 2, best: 2 },
  );
});

test("normalizeQuizProgress completa, limita e descarta lixo", () => {
  const partial = normalizeQuizProgress({
    xp: 150,
    days: ["2026-11-09", "2026-11-08", "2026-11-09"],
    topics: { armaduras: { results: results(7, 12) } },
    unlocked: ["armaduras", "campos", "inventado"],
    review: [{ id: "sem-opcoes" }],
    daily: {
      date: "2026-11-09",
      plan: [{ theme: "armaduras", level: 1, count: 4 }],
      score: 7,
      bonusGiven: true,
    },
  });

  assert.equal(partial.xp, 150);
  assert.deepEqual(partial.days, ["2026-11-08", "2026-11-09"]);
  assert.equal(partial.topics.armaduras.results.length, 10);
  assert.deepEqual(partial.unlocked, [
    "armaduras",
    "relativas",
    "quintas",
    "campos",
  ]);
  assert.deepEqual(partial.review, []);
  assert.equal(partial.daily.score, 7);
  assert.equal(partial.daily.bonusGiven, true);
  assert.equal(
    normalizeQuizProgress(null, { level: "avancado" }).unlocked.length,
    5,
  );
});

test("normalizeQuizProgress descarta plano diário absurdo", () => {
  const emptyDaily = { date: null, plan: [], score: null, bonusGiven: false };

  const hugeCount = normalizeQuizProgress({
    daily: {
      date: "2026-11-09",
      plan: [{ theme: "armaduras", level: 1, count: 999999 }],
    },
  });
  assert.deepEqual(hugeCount.daily, emptyDaily);

  const longPlan = normalizeQuizProgress({
    daily: {
      date: "2026-11-09",
      plan: [
        { theme: "armaduras", level: 1, count: 6 },
        { theme: "relativas", level: 2, count: 6 },
      ],
    },
  });
  assert.deepEqual(longPlan.daily, emptyDaily);
});

const ten = (correct) => results(correct, 10);

function withResults(entries) {
  const quiz = createQuizProgress();
  for (const [theme, values] of Object.entries(entries)) {
    quiz.topics[theme].results = values;
  }
  return quiz;
}

function questionsFor(theme, correctCount, count = 10) {
  return Array.from({ length: count }, (_, index) => ({
    id: `${theme}-${index}`,
    theme,
    level: 1,
    keyId: "C",
    prompt: `${theme} pergunta ${index}`,
    options: ["a", "b", "c", "d"],
    answerIndex: 0,
    explanation: `Explicação ${index}`,
  }));
}

const answersFor = (questions, correctCount) =>
  questions.map((question, index) =>
    index < correctCount ? question.answerIndex : (question.answerIndex + 1) % 4,
  );

test("Campos exige 10 respostas e 2 estrelas em cada básico", () => {
  const ok = withResults({
    armaduras: ten(8),
    relativas: ten(8),
    quintas: ten(8),
  });
  assert.equal(canUnlock("campos", ok), true);
  assert.equal(
    canUnlock(
      "campos",
      withResults({ armaduras: ten(8), relativas: ten(8), quintas: ten(5) }),
    ),
    false,
  );
  assert.equal(
    canUnlock("campos", withResults({ armaduras: ten(8), relativas: ten(8) })),
    false,
  );
});

test("Qualidades exige 10 respostas e 2 estrelas em Campos", () => {
  assert.equal(canUnlock("qualidades", withResults({ campos: ten(8) })), true);
  assert.equal(canUnlock("qualidades", withResults({ campos: ten(4) })), false);
});

test("unlockedAfterResults abre e nunca fecha assuntos", () => {
  const open = withResults({
    armaduras: ten(8),
    relativas: ten(8),
    quintas: ten(8),
  });
  assert.deepEqual(unlockedAfterResults(open), [
    "armaduras",
    "relativas",
    "quintas",
    "campos",
  ]);
  const all = createQuizProgress({ level: "avancado" });
  all.topics.campos.results = [];
  assert.deepEqual(unlockedAfterResults(all), all.unlocked);
});

test("buildDailyPlan distribui 10 perguntas no começo da trilha", () => {
  const three = createQuizProgress();
  assert.deepEqual(
    buildDailyPlan(three).map(({ theme, count }) => [theme, count]),
    [
      ["armaduras", 4],
      ["relativas", 3],
      ["quintas", 3],
    ],
  );
  const five = createQuizProgress({ level: "avancado" });
  assert.deepEqual(
    buildDailyPlan(five).map(({ count }) => count),
    [2, 2, 2, 2, 2],
  );
});

test("buildDailyPlan usa a dificuldade das estrelas", () => {
  const quiz = withResults({
    armaduras: ten(8),
    relativas: ten(2),
    quintas: ten(9),
  });
  assert.deepEqual(
    buildDailyPlan(quiz).map(({ level }) => level),
    [3, 1, 3],
  );
});

test("ensureDailyPlan congela o plano no mesmo dia e recria no dia seguinte", () => {
  const first = ensureDailyPlan(createQuizProgress(), "2026-11-09");
  assert.equal(first.daily.date, "2026-11-09");
  assert.equal(first.daily.plan.length, 3);
  assert.equal(ensureDailyPlan(first, "2026-11-09"), first);

  first.topics.armaduras.results = ten(10);
  assert.deepEqual(ensureDailyPlan(first, "2026-11-09").daily.plan, first.daily.plan);

  const next = ensureDailyPlan(first, "2026-11-10");
  assert.notEqual(next, first);
  assert.equal(next.daily.date, "2026-11-10");
  assert.equal(next.daily.score, null);
  assert.equal(next.daily.bonusGiven, false);
});

test("addToReview deduplica por enunciado, limita a 30 e descarta a mais antiga", () => {
  const question = (prompt) => ({
    id: prompt,
    theme: "armaduras",
    level: 1,
    keyId: "C",
    prompt,
    options: ["a", "b", "c", "d"],
    answerIndex: 0,
    explanation: "x",
  });
  let review = addToReview([], question("A"), "2026-11-09");
  assert.equal(review.length, 1);
  assert.equal(addToReview(review, question("A"), "2026-11-09"), review);

  for (let index = 0; index < 35; index += 1) {
    review = addToReview(review, question(`P${index}`), "2026-11-09");
  }
  assert.equal(review.length, 30);
  assert.equal(review[0].prompt, "P5");
  assert.equal(review[29].addedAt, "2026-11-09");
});

test("resolveReview mantém as erradas e remove as certas", () => {
  const first = { ...questionsFor("armaduras", 1, 1)[0], id: "q0" };
  const second = { ...questionsFor("armaduras", 1, 1)[0], id: "q1" };
  const review = [first, second];
  const next = resolveReview(review, [first, second], [0, 1]);
  assert.deepEqual(
    next.map((item) => item.id),
    ["q1"],
  );
});

test("quiz livre soma XP, dias, tópicos e revisão", () => {
  const questions = questionsFor("armaduras", 8);
  const before = createQuizProgress();
  const { quiz, summary } = applyQuizResult(before, {
    mode: "free",
    questions,
    answers: answersFor(questions, 8),
    dateKey: "2026-11-09",
  });

  assert.equal(summary.score, 8);
  assert.equal(summary.baseXp, 80);
  assert.equal(summary.bonusXp, 0);
  assert.equal(summary.totalXp, 80);
  assert.deepEqual(quiz.days, ["2026-11-09"]);
  assert.equal(quiz.topics.armaduras.results.length, 10);
  assert.equal(quiz.review.length, 2);
  assert.equal(
    quiz.review.every((item) => item.addedAt === "2026-11-09"),
    true,
  );
});

test("bônus do dia paga uma vez, só com 8+ acertos", () => {
  const daily = ensureDailyPlan(createQuizProgress(), "2026-11-09");
  const sevenQuestions = questionsFor("armaduras", 7);
  const seven = applyQuizResult(daily, {
    mode: "daily",
    questions: sevenQuestions,
    answers: answersFor(sevenQuestions, 7),
    dateKey: "2026-11-09",
  });
  assert.equal(seven.summary.bonusXp, 0);
  assert.equal(seven.quiz.daily.bonusGiven, false);

  const eightQuestions = questionsFor("armaduras", 8);
  const eight = applyQuizResult(seven.quiz, {
    mode: "daily",
    questions: eightQuestions,
    answers: answersFor(eightQuestions, 8),
    dateKey: "2026-11-09",
  });
  assert.equal(eight.summary.bonusXp, 50);
  assert.equal(eight.quiz.daily.score, 8);
  assert.equal(eight.quiz.daily.bonusGiven, true);

  const tenQuestions = questionsFor("armaduras", 10);
  const again = applyQuizResult(eight.quiz, {
    mode: "daily",
    questions: tenQuestions,
    answers: answersFor(tenQuestions, 10),
    dateKey: "2026-11-09",
  });
  assert.equal(again.summary.bonusXp, 0);
  assert.equal(again.quiz.daily.score, 10);
});

test("revisão remove acertos e não cria novas entradas", () => {
  const first = { ...questionsFor("armaduras", 1, 1)[0], id: "q0" };
  const second = {
    ...questionsFor("armaduras", 1, 1)[0],
    id: "q1",
    prompt: "armaduras outra pergunta",
  };
  const review = addToReview(
    addToReview([], first, "2026-11-09"),
    second,
    "2026-11-09",
  );
  const quiz = { ...createQuizProgress(), review };
  const result = applyQuizResult(quiz, {
    mode: "review",
    questions: review,
    answers: [review[0].answerIndex, (review[1].answerIndex + 1) % 4],
    dateKey: "2026-11-09",
  });
  assert.deepEqual(
    result.quiz.review.map((item) => item.id),
    ["q1"],
  );
  assert.equal(result.summary.baseXp, 10);
});

test("applyQuizResult mostra mudança de estrela e subida de nível", () => {
  const quiz = createQuizProgress();
  quiz.topics.armaduras.results = [
    true,
    true,
    true,
    true,
    true,
    true,
    false,
    false,
    false,
  ];
  quiz.xp = 110;
  const questions = questionsFor("armaduras", 1, 1);
  const result = applyQuizResult(quiz, {
    mode: "free",
    questions,
    answers: [0],
    dateKey: "2026-11-09",
  });
  assert.deepEqual(result.summary.starChanges, [
    { theme: "armaduras", before: 2, after: 3, changed: true },
  ]);
  assert.equal(result.summary.levelBefore, 1);
  assert.equal(result.summary.levelAfter, 2);
});

test("estrela que cai aparece no resultado e não fecha o assunto", () => {
  const quiz = createQuizProgress();
  quiz.unlocked = [
    "armaduras",
    "relativas",
    "quintas",
    "campos",
    "qualidades",
  ];
  quiz.topics.campos.results = [
    true,
    true,
    true,
    true,
    true,
    true,
    true,
    true,
    true,
    false,
  ];
  const questions = questionsFor("campos", 0, 1);
  const result = applyQuizResult(quiz, {
    mode: "free",
    questions,
    answers: [(questions[0].answerIndex + 1) % 4],
    dateKey: "2026-11-09",
  });
  assert.deepEqual(result.summary.starChanges, [
    { theme: "campos", before: 5, after: 4, changed: true },
  ]);
  assert.equal(result.quiz.unlocked.includes("campos"), true);
});

test("applyQuizResult é puro e não produz NaN com respostas nulas", () => {
  const quiz = createQuizProgress();
  const questions = questionsFor("armaduras", 0, 1);
  const first = applyQuizResult(quiz, {
    mode: "free",
    questions,
    answers: [null],
    dateKey: "2026-11-09",
  });
  const second = applyQuizResult(quiz, {
    mode: "free",
    questions,
    answers: [null],
    dateKey: "2026-11-09",
  });
  assert.deepEqual(first, second);
  assert.equal(first.summary.score, 0);
  assert.equal(first.summary.baseXp, 0);
  assert.equal(Number.isNaN(first.summary.totalXp), false);
  assert.equal(first.summary.wrong.length, 1);
  assert.equal(quiz.review.length, 0);
});
