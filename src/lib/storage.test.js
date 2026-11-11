import test from "node:test";
import assert from "node:assert/strict";

import {
  APP_VERSION,
  createEmptyState,
  createPracticeSession,
  createRoutine,
  isValidState,
} from "../domain.js";
import {
  CORRUPT_STORAGE_KEY,
  STORAGE_KEY,
  clearState,
  loadState,
  migrateState,
  saveState,
} from "./storage.js";

/**
 * Cofre de mentira para os testes.
 *
 * Nos testes não usamos o localStorage de verdade: criamos um objeto com os
 * mesmos métodos (getItem, setItem, removeItem). Isso torna o teste rápido,
 * previsível e independente do navegador.
 */
function createMemoryStorage(initial = {}) {
  const data = new Map(Object.entries(initial));

  return {
    getItem(key) {
      return data.has(key) ? data.get(key) : null;
    },
    setItem(key, value) {
      data.set(key, String(value));
    },
    removeItem(key) {
      data.delete(key);
    },
    has(key) {
      return data.has(key);
    },
    raw(key) {
      return data.get(key);
    },
  };
}

test("loadState sem nada salvo devolve estado vazio", () => {
  const state = loadState(createMemoryStorage());

  assert.equal(state.version, APP_VERSION);
  assert.deepEqual(state.routines, []);
  assert.deepEqual(state.sessions, []);
});

test("saveState e loadState preservam os dados", () => {
  const storage = createMemoryStorage();
  const state = createEmptyState();

  state.settings.userName = "João";
  state.routines.push(
    createRoutine({
      title: "Aquecimento",
      items: [{ name: "Escala", minutes: 5 }],
    }),
  );
  state.sessions.push(
    createPracticeSession({
      routineTitle: "Aquecimento",
      minutes: 20,
      note: "Bom treino",
    }),
  );

  const result = saveState(state, storage);
  assert.equal(result.ok, true);

  const loaded = loadState(storage);
  assert.equal(loaded.settings.userName, "João");
  assert.equal(loaded.routines[0].title, "Aquecimento");
  assert.equal(loaded.routines[0].items[0].minutes, 5);
  assert.equal(loaded.sessions[0].minutes, 20);
  assert.equal(loaded.sessions[0].note, "Bom treino");
});

test("loadState migra dados da versão 1 para a versão atual", () => {
  const oldState = {
    version: 1,
    settings: { userName: "João", theme: "dark", onboardingDone: true },
    routines: [
      {
        id: "rot_1",
        title: "Rotina antiga",
        description: "",
        items: [
          {
            id: "item_1",
            name: "Escala",
            minutes: 5,
            notes: "",
            exerciseId: null,
            category: null,
          },
        ],
        archived: false,
        createdAt: "2026-01-01T00:00:00.000Z",
        updatedAt: "2026-01-01T00:00:00.000Z",
      },
    ],
    sessions: [],
    updatedAt: "2026-01-01T00:00:00.000Z",
  };
  const storage = createMemoryStorage({
    [STORAGE_KEY]: JSON.stringify(oldState),
  });

  const state = loadState(storage);

  assert.equal(state.version, APP_VERSION);
  assert.deepEqual(state.pieces, []);
  assert.equal(state.routines[0].title, "Rotina antiga");
  assert.deepEqual(state.routines[0].items[0].pieceIds, []);
  assert.equal(state.routines[0].items[0].levadaId, null);
  assert.equal(state.settings.level, null);
});

test("JSON corrompido não quebra o app e fica guardado como cópia", () => {
  const raw = "{isto não é json";
  const storage = createMemoryStorage({ [STORAGE_KEY]: raw });

  const state = loadState(storage);

  assert.deepEqual(state.routines, []);
  assert.equal(storage.has(STORAGE_KEY), false);
  assert.equal(storage.raw(CORRUPT_STORAGE_KEY), raw);
});

test("formato inválido também é tratado como dado corrompido", () => {
  const raw = JSON.stringify({ version: 1, routines: "não é lista" });
  const storage = createMemoryStorage({ [STORAGE_KEY]: raw });

  const state = loadState(storage);

  assert.deepEqual(state.sessions, []);
  assert.equal(storage.has(STORAGE_KEY), false);
  assert.equal(storage.raw(CORRUPT_STORAGE_KEY), raw);
});

test("dados de uma versão mais nova são recusados sem sobrescrever o original", () => {
  const newer = createEmptyState();
  newer.version = 99;
  const raw = JSON.stringify(newer);
  const storage = createMemoryStorage({ [STORAGE_KEY]: raw });

  const state = loadState(storage);

  assert.equal(state.version, APP_VERSION);
  assert.equal(storage.raw(CORRUPT_STORAGE_KEY), raw);
});

test("se o navegador bloquear a leitura, devolve estado vazio", () => {
  const storage = {
    getItem() {
      throw new Error("bloqueado");
    },
    setItem() {},
    removeItem() {},
  };

  const state = loadState(storage);

  assert.deepEqual(state.routines, []);
});

test("saveState avisa quando o espaço do navegador acabou", () => {
  const storage = createMemoryStorage();
  storage.setItem = () => {
    const error = new Error("cheio");
    error.name = "QuotaExceededError";
    throw error;
  };

  const result = saveState(createEmptyState(), storage);

  assert.equal(result.ok, false);
  assert.match(result.error, /cheio/i);
});

test("saveState avisa quando não existe armazenamento disponível", () => {
  const result = saveState(createEmptyState(), null);

  assert.equal(result.ok, false);
  assert.match(result.error, /navegador/i);
});

test("clearState apaga apenas o estado principal", () => {
  const storage = createMemoryStorage({
    [STORAGE_KEY]: "{}",
    [CORRUPT_STORAGE_KEY]: "cópia",
  });

  const cleared = clearState(storage);

  assert.equal(cleared, true);
  assert.equal(storage.has(STORAGE_KEY), false);
  assert.equal(storage.raw(CORRUPT_STORAGE_KEY), "cópia");
});

test("estado da versão 3 migra para a 5 com patternProgress vazio e jogo zerado", () => {
  const antigo = { ...createEmptyState(), version: 3 };
  delete antigo.patternProgress;
  const migrado = migrateState(antigo);
  assert.equal(migrado.version, APP_VERSION);
  assert.deepEqual(migrado.patternProgress, {});
  assert.equal(migrado.quiz.xp, 0);
});

test("estado sem patternProgress continua válido", () => {
  const estado = createEmptyState();
  delete estado.patternProgress;
  assert.equal(isValidState(estado), true);
});

test("loadState migra estado v3 sem quiz nem patternProgress", () => {
  const storage = createMemoryStorage({
    [STORAGE_KEY]: JSON.stringify({
      version: 3,
      settings: { level: "avancado" },
      routines: [],
      sessions: [],
    }),
  });
  const state = loadState(storage);
  assert.equal(state.version, APP_VERSION);
  assert.equal(state.quiz.unlocked.length, 5);
  assert.deepEqual(state.patternProgress, {});
});

test("loadState traz um estado v4 do jogo para a 5 e cria patternProgress vazio", () => {
  const estado = { ...createEmptyState(), version: 4 };
  delete estado.patternProgress;
  const storage = createMemoryStorage({ [STORAGE_KEY]: JSON.stringify(estado) });

  const state = loadState(storage);
  assert.equal(state.version, APP_VERSION);
  assert.deepEqual(state.patternProgress, {});
  assert.equal(state.quiz.xp, 0);
});

test("loadState traz um estado v4 de padrão para a 5 e cria o jogo vazio", () => {
  const estado = { ...createEmptyState(), version: 4 };
  delete estado.quiz;
  estado.patternProgress = {
    "esc-c-maior": { lastStep: 3, timesPlayed: 1, completedAt: null },
  };
  const storage = createMemoryStorage({ [STORAGE_KEY]: JSON.stringify(estado) });

  const state = loadState(storage);
  assert.equal(state.version, APP_VERSION);
  assert.deepEqual(state.patternProgress, {
    "esc-c-maior": { lastStep: 3, timesPlayed: 1, completedAt: null },
  });
  assert.equal(state.quiz.xp, 0);
});
