import test from "node:test";
import assert from "node:assert/strict";

import {
  APP_VERSION,
  createEmptyState,
  createPracticeSession,
  createRoutine,
} from "../domain.js";
import {
  BACKUP_APP,
  buildBackupFileName,
  createBackupPayload,
  parseBackupFile,
} from "./backup.js";

function sampleState() {
  const state = createEmptyState();

  state.settings.userName = "João";
  state.settings.onboardingDone = true;
  state.routines.push(
    createRoutine({
      title: "Rotina de teste",
      items: [{ name: "Escala", minutes: 10 }],
    }),
  );
  state.sessions.push(
    createPracticeSession({
      routineTitle: "Rotina de teste",
      minutes: 12,
      items: [{ name: "Escala", seconds: 600, completed: true }],
      note: "Bom treino.",
    }),
  );

  return state;
}

test("createBackupPayload inclui rotinas, sessões e configurações", () => {
  const state = sampleState();
  const payload = createBackupPayload(state, new Date(2026, 10, 4, 14, 30));

  assert.equal(payload.app, BACKUP_APP);
  assert.equal(payload.type, "backup");
  assert.equal(payload.appVersion, APP_VERSION);
  assert.equal(payload.exportedAt, new Date(2026, 10, 4, 14, 30).toISOString());
  assert.equal(payload.data.settings.userName, "João");
  assert.equal(payload.data.routines.length, 1);
  assert.equal(payload.data.sessions.length, 1);
  assert.deepEqual(payload.data.sessions[0].items, [
    { name: "Escala", seconds: 600, completed: true, pieceIds: [] },
  ]);
});

test("backup exportado pode ser lido de volta", () => {
  const state = sampleState();
  const payload = createBackupPayload(state);
  const result = parseBackupFile(JSON.stringify(payload));

  assert.equal(result.ok, true);
  assert.equal(result.routines, 1);
  assert.equal(result.sessions, 1);
  assert.equal(result.state.settings.userName, "João");
  assert.equal(result.state.routines[0].title, "Rotina de teste");
  assert.equal(result.state.sessions[0].items[0].seconds, 600);
});

test("parseBackupFile recusa texto vazio ou JSON inválido", () => {
  assert.equal(parseBackupFile("").ok, false);
  assert.equal(parseBackupFile("   ").ok, false);

  const invalid = parseBackupFile("isto não é json");
  assert.equal(invalid.ok, false);
  assert.match(invalid.error, /JSON válido/);
});

test("parseBackupFile recusa um JSON que não é do 12 Notas", () => {
  const result = parseBackupFile(JSON.stringify({ hello: "world" }));

  assert.equal(result.ok, false);
  assert.match(result.error, /dados válidos/);
});

test("parseBackupFile recusa backup de versão mais nova", () => {
  const state = sampleState();
  const payload = createBackupPayload(state);
  payload.data.version = APP_VERSION + 1;

  const result = parseBackupFile(JSON.stringify(payload));

  assert.equal(result.ok, false);
  assert.match(result.error, /versão mais nova/);
});

test("parseBackupFile aceita um estado cru (formato antigo)", () => {
  const state = sampleState();
  const result = parseBackupFile(JSON.stringify(state));

  assert.equal(result.ok, true);
  assert.equal(result.routines, 1);
  assert.equal(result.sessions, 1);
  assert.equal(result.exportedAt, null);
});

test("buildBackupFileName usa dia e hora locais", () => {
  const name = buildBackupFileName(new Date(2026, 10, 4, 9, 5));

  assert.equal(name, "12-notas-backup-2026-11-04-0905.json");
});
