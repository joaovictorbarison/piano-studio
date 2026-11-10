import test from "node:test";
import assert from "node:assert/strict";

import {
  buildDailyPlan,
  canUnlock,
  createQuizProgress,
  difficultyForStars,
  ensureDailyPlan,
  levelForXp,
  normalizeQuizProgress,
  quizStreak,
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

const ten = (correct) => results(correct, 10);

function withResults(entries) {
  const quiz = createQuizProgress();
  for (const [theme, values] of Object.entries(entries)) {
    quiz.topics[theme].results = values;
  }
  return quiz;
}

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
