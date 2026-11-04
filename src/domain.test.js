import test from "node:test";
import assert from "node:assert/strict";

import {
  APP_VERSION,
  calculateRoutineMinutes,
  createEmptyState,
  createPracticeSession,
  createRoutine,
  createRoutineItem,
  duplicateRoutine,
  getLastSessionMetronome,
  getSessionItems,
  isValidState,
  toDateKey,
  updateRoutine,
  validateRoutineDraft,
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

test("createPracticeSession guarda o tempo por exercício", () => {
  const session = createPracticeSession({
    routineTitle: "Rotina detalhada",
    minutes: 12,
    items: [
      { name: "Escala", seconds: 240, completed: true },
      { name: "Arpejo", seconds: 180, completed: false },
      { name: "  ", seconds: 30 },
      { name: "Sem tempo" },
    ],
  });

  assert.equal(session.items.length, 3);
  assert.deepEqual(session.items[0], {
    name: "Escala",
    seconds: 240,
    completed: true,
  });
  assert.equal(session.items[1].completed, false);
  // Item sem nome é descartado; item sem tempo vira 0, nunca negativo.
  assert.equal(session.items[2].seconds, 0);
  // `completedItems` continua preenchido com os itens concluídos.
  assert.deepEqual(session.completedItems, ["Escala", "Sem tempo"]);
});

test("createPracticeSession guarda e normaliza os ajustes do metrônomo", () => {
  const session = createPracticeSession({
    minutes: 5,
    metronome: { bpm: 300, signature: "6/8", volume: 2 },
  });

  assert.deepEqual(session.metronome, {
    bpm: 220,
    signature: "4/4",
    volume: 1,
  });
});

test("createPracticeSession deixa o metrônomo nulo quando não foi usado", () => {
  const withoutField = createPracticeSession({ minutes: 5 });
  const emptyField = createPracticeSession({ minutes: 5, metronome: {} });

  assert.equal(withoutField.metronome, null);
  assert.equal(emptyField.metronome, null);
});

test("getLastSessionMetronome usa a sessão mais recente da rotina", () => {
  const sessions = [
    createPracticeSession({
      routineId: "rot_a",
      minutes: 5,
      createdAt: "2026-11-04T10:00:00.000Z",
      metronome: { bpm: 60, signature: "4/4", volume: 0.8 },
    }),
    createPracticeSession({
      routineId: "rot_a",
      minutes: 5,
      createdAt: "2026-11-03T10:00:00.000Z",
      metronome: { bpm: 50, signature: "3/4", volume: 0.5 },
    }),
    createPracticeSession({
      routineId: "rot_b",
      minutes: 5,
      createdAt: "2026-11-04T11:00:00.000Z",
      metronome: { bpm: 100, signature: "2/4", volume: 1 },
    }),
  ];

  assert.deepEqual(getLastSessionMetronome(sessions, "rot_a"), {
    bpm: 60,
    signature: "4/4",
    volume: 0.8,
  });
  assert.equal(getLastSessionMetronome(sessions, "rot_b").bpm, 100);
  assert.equal(getLastSessionMetronome(sessions, "rot_c"), null);
});

test("getLastSessionMetronome separa prática livre das rotinas", () => {
  const sessions = [
    createPracticeSession({
      routineId: null,
      minutes: 5,
      createdAt: "2026-11-04T10:00:00.000Z",
      metronome: { bpm: 72, signature: "3/4", volume: 0.6 },
    }),
    createPracticeSession({
      routineId: "rot_a",
      minutes: 5,
      createdAt: "2026-11-04T11:00:00.000Z",
      metronome: { bpm: 90, signature: "4/4", volume: 0.9 },
    }),
  ];

  assert.deepEqual(getLastSessionMetronome(sessions, null), {
    bpm: 72,
    signature: "3/4",
    volume: 0.6,
  });
  assert.equal(getLastSessionMetronome(sessions, "rot_a").bpm, 90);
});

test("getSessionItems lê o formato novo", () => {
  const session = createPracticeSession({
    minutes: 5,
    items: [{ name: "Escala", seconds: 120, completed: true }],
  });

  assert.deepEqual(getSessionItems(session), [
    { name: "Escala", seconds: 120, completed: true },
  ]);
});

test("getSessionItems usa completedItems quando a sessão é antiga", () => {
  // Sessão salva antes de o app registrar tempo por exercício.
  const session = {
    completedItems: ["Improviso", "Intervalos"],
    minutes: 20,
  };

  assert.deepEqual(getSessionItems(session), [
    { name: "Improviso", seconds: null, completed: true },
    { name: "Intervalos", seconds: null, completed: true },
  ]);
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

test("createRoutineItem mantém vínculo com o catálogo quando informado", () => {
  const linked = createRoutineItem({
    name: "Escala maior",
    minutes: 8,
    exerciseId: "tec-escala-maior",
    category: "tecnica",
  });

  assert.equal(linked.exerciseId, "tec-escala-maior");
  assert.equal(linked.category, "tecnica");
});

test("createRoutineItem aceita exercício digitado, sem vínculo", () => {
  const free = createRoutineItem({ name: "Escala de Mi menor", minutes: 6 });

  assert.equal(free.exerciseId, null);
  assert.equal(free.category, null);
});

test("createRoutine preserva exercícios antigos sem os campos novos", () => {
  const routine = createRoutine({
    title: "Rotina antiga",
    items: [{ name: "Exercício", minutes: 5 }],
  });

  assert.equal(routine.items[0].exerciseId, null);
  assert.equal(routine.items[0].category, null);
});

test("updateRoutine mantém id e data de criação", () => {
  const routine = createRoutine({
    title: "Original",
    createdAt: "2026-01-01T10:00:00.000Z",
    items: [{ name: "Escala", minutes: 5 }],
  });

  const updated = updateRoutine(routine, {
    title: "Editada",
    items: [{ name: "Escala", minutes: 10 }],
  });

  assert.equal(updated.id, routine.id);
  assert.equal(updated.createdAt, routine.createdAt);
  assert.equal(updated.title, "Editada");
  assert.equal(calculateRoutineMinutes(updated), 10);
  assert.ok(updated.updatedAt >= routine.updatedAt);
});

test("duplicateRoutine cria uma cópia independente", () => {
  const original = createRoutine({
    title: "Técnica",
    description: "Escalas e arpejos",
    archived: true,
    items: [
      { name: "Escala", minutes: 10, exerciseId: "tec-escala-maior", category: "tecnica" },
      { name: "Arpejo", minutes: 5 },
    ],
  });

  const copy = duplicateRoutine(original);

  assert.notEqual(copy.id, original.id);
  assert.equal(copy.title, "Técnica (cópia)");
  assert.equal(copy.description, original.description);
  assert.equal(copy.archived, false);
  assert.equal(copy.items.length, 2);
  assert.equal(calculateRoutineMinutes(copy), 15);

  // Os itens precisam de ids novos: compartilhar id confundiria edição e histórico.
  assert.notEqual(copy.items[0].id, original.items[0].id);
  assert.notEqual(copy.items[1].id, original.items[1].id);
  assert.equal(copy.items[0].exerciseId, "tec-escala-maior");
  assert.equal(copy.items[0].category, "tecnica");
});

test("validateRoutineDraft exige título e pelo menos um exercício", () => {
  const empty = validateRoutineDraft({ title: "  ", items: [] });

  assert.equal(empty.length, 2);
  assert.ok(empty.some((message) => message.includes("título")));
  assert.ok(empty.some((message) => message.includes("exercício")));
});

test("validateRoutineDraft aceita rotina completa", () => {
  const problems = validateRoutineDraft({
    title: "Técnica 30 min",
    items: [{ name: "Escala", minutes: 10 }],
  });

  assert.deepEqual(problems, []);
});

test("validateRoutineDraft recusa exercício sem nome e total zero", () => {
  const noName = validateRoutineDraft({
    title: "Rotina",
    items: [{ name: "   ", minutes: 5 }],
  });
  const zeroTotal = validateRoutineDraft({
    title: "Rotina",
    items: [{ name: "Escala", minutes: 0 }],
  });

  assert.ok(noName.some((message) => message.includes("nome")));
  assert.ok(zeroTotal.some((message) => message.includes("duração")));
});
