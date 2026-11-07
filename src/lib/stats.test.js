import test from "node:test";
import assert from "node:assert/strict";

import { createPracticeSession } from "../domain.js";
import {
  calculateBestStreak,
  calculateStreak,
  formatMinutes,
  formatSeconds,
  getLastSession,
  getPieceSeconds,
  getSecondsByPiece,
  getWeekData,
  getWeekMinutes,
} from "./stats.js";

function sessionOn(date, minutes = 10) {
  return createPracticeSession({ date, minutes, routineTitle: "Teste" });
}

test("formatSeconds mostra segundos, minutos e ausência de dado", () => {
  assert.equal(formatSeconds(45), "45 s");
  assert.equal(formatSeconds(60), "1 min");
  assert.equal(formatSeconds(125), "2 min 5 s");
  assert.equal(formatSeconds(0), "0 s");
  assert.equal(formatSeconds(null), null);
  assert.equal(formatSeconds(undefined), null);
});

test("getWeekData monta a semana de segunda a domingo", () => {
  const today = new Date(2026, 10, 4, 9, 0); // quarta-feira, 4/11/2026
  const data = getWeekData(
    [sessionOn("2026-11-02", 20), sessionOn("2026-11-04", 30)],
    today,
  );

  assert.deepEqual(
    data.map((day) => day.key),
    [
      "2026-11-02",
      "2026-11-03",
      "2026-11-04",
      "2026-11-05",
      "2026-11-06",
      "2026-11-07",
      "2026-11-08",
    ],
  );
  assert.deepEqual(data.map((day) => day.label), ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"]);
  assert.deepEqual(data.map((day) => day.minutes), [20, 0, 30, 0, 0, 0, 0]);
  assert.equal(getWeekMinutes([sessionOn("2026-11-02", 20), sessionOn("2026-11-04", 30)], today), 50);
});

test("calculateStreak conta hoje e os dias anteriores", () => {
  const today = new Date(2026, 10, 4, 9, 0);
  const sessions = [
    sessionOn("2026-11-02"),
    sessionOn("2026-11-03"),
    sessionOn("2026-11-04"),
  ];

  assert.equal(calculateStreak(sessions, today), 3);
});

test("calculateStreak usa ontem quando hoje ainda não teve prática", () => {
  const today = new Date(2026, 10, 4, 9, 0);
  const sessions = [sessionOn("2026-11-03"), sessionOn("2026-11-02")];

  assert.equal(calculateStreak(sessions, today), 2);
});

test("calculateStreak zera quando o último treino foi antes de ontem", () => {
  const today = new Date(2026, 10, 4, 9, 0);
  const sessions = [sessionOn("2026-11-01"), sessionOn("2026-11-02")];

  assert.equal(calculateStreak(sessions, today), 0);
});

test("calculateBestStreak encontra a maior sequência", () => {
  const sessions = [
    sessionOn("2026-10-01"),
    sessionOn("2026-10-02"),
    sessionOn("2026-10-03"),
    sessionOn("2026-10-10"),
    sessionOn("2026-10-11"),
  ];

  assert.equal(calculateBestStreak(sessions), 3);
  assert.equal(calculateBestStreak([]), 0);
});

test("getLastSession escolhe a data mais recente", () => {
  const older = sessionOn("2026-11-02", 10);
  const newer = sessionOn("2026-11-04", 20);

  assert.equal(getLastSession([older, newer])?.id, newer.id);
  assert.equal(getLastSession([]), null);
});

test("formatMinutes troca para horas a partir de 60 minutos", () => {
  assert.equal(formatMinutes(0), "0 min");
  assert.equal(formatMinutes(59), "59 min");
  assert.equal(formatMinutes(60), "1,0 h");
  assert.equal(formatMinutes(90), "1,5 h");
});

test("getSecondsByPiece soma o tempo por peça e ignora sessões antigas", () => {
  const sessions = [
    {
      items: [
        { name: "Ode", seconds: 120, pieceIds: ["pec_1"] },
        { name: "Ode + Elise", seconds: 60, pieceIds: ["pec_1", "pec_2"] },
      ],
    },
    {
      items: [
        { name: "Elise", seconds: 90, pieceIds: ["pec_2"] },
        { name: "Escala", seconds: 300 },
      ],
    },
    { completedItems: ["Ode"] },
  ];

  const totals = getSecondsByPiece(sessions);

  assert.equal(totals.get("pec_1"), 180);
  assert.equal(totals.get("pec_2"), 150);
  assert.equal(getPieceSeconds(sessions, "pec_1"), 180);
  assert.equal(getPieceSeconds(sessions, "pec_x"), 0);
});
