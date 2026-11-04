import test from "node:test";
import assert from "node:assert/strict";

import {
  APP_VERSION,
  calculateRoutineMinutes,
  createEmptyState,
  createPracticeSession,
  createRoutine,
  createRoutineItem,
  isValidState,
  toDateKey,
} from "./domain.js";

test("createEmptyState começa na versão 1 e sem dados", () => {
  const state = createEmptyState();

  assert.equal(state.version, APP_VERSION);
  assert.deepEqual(state.routines, []);
  assert.deepEqual(state.sessions, []);
  assert.equal(state.settings.theme, "dark");
});

test("createRoutineItem completa valores e garante duração mínima", () => {
  const item = createRoutineItem({ name: "  Escala  ", minutes: 0 });

  assert.equal(item.name, "Escala");
  assert.equal(item.minutes, 5);
  assert.ok(item.id.startsWith("item_"));
});

test("createRoutine preserva itens e calcula o total", () => {
  const routine = createRoutine({
    title: "Aquecimento",
    items: [
      { name: "Escala", minutes: 5 },
      { name: "Hanon", minutes: 10 },
    ],
  });

  assert.equal(routine.title, "Aquecimento");
  assert.equal(routine.items.length, 2);
  assert.equal(calculateRoutineMinutes(routine), 15);
});

test("createPracticeSession garante pelo menos 1 minuto", () => {
  const session = createPracticeSession({
    routineTitle: "Rotina teste",
    minutes: 0,
  });

  assert.equal(session.minutes, 1);
  assert.equal(session.routineTitle, "Rotina teste");
  assert.equal(session.routineId, null);
});

test("toDateKey usa o dia local, não o UTC", () => {
  const date = new Date(2026, 10, 3, 23, 30);

  assert.equal(toDateKey(date), "2026-11-03");
});

test("isValidState aceita estado criado pelo próprio app", () => {
  const state = createEmptyState();
  state.routines.push(
    createRoutine({
      title: "Rotina",
      items: [{ name: "Exercício", minutes: 5 }],
    }),
  );

  assert.equal(isValidState(state), true);
});

test("isValidState recusa objetos incompletos ou inválidos", () => {
  assert.equal(isValidState(null), false);
  assert.equal(isValidState({}), false);
  assert.equal(isValidState([]), false);
  assert.equal(
    isValidState({ version: 1, settings: {}, routines: [], sessions: [] }),
    true,
  );
  assert.equal(
    isValidState({
      version: 1,
      settings: {},
      routines: [{ id: "r1", title: "Sem itens" }],
      sessions: [],
    }),
    false,
  );
});
