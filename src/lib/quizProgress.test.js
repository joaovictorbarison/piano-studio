import test from "node:test";
import assert from "node:assert/strict";

import {
  createQuizProgress,
  difficultyForStars,
  levelForXp,
  normalizeQuizProgress,
  quizStreak,
  starsForResults,
  starsForTopic,
  totalStars,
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
