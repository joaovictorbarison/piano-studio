import test from "node:test";
import assert from "node:assert/strict";

import {
  APP_VERSION,
  createEmptyState,
  createPiece,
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
    { name: "Escala", seconds: 600, completed: true, pieceIds: [], patternId: null },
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

test("createBackupPayload inclui peças e não inclui blobs", () => {
  const state = sampleState();
  state.pieces.push(
    createPiece({
      title: "Ode à Alegria",
      source: "public-domain",
      attachment: {
        id: "att_1",
        name: "ode.pdf",
        type: "application/pdf",
        size: 1000,
      },
    }),
  );

  const payload = createBackupPayload(state);

  assert.equal(payload.data.pieces.length, 1);
  assert.equal(payload.data.pieces[0].title, "Ode à Alegria");
  assert.equal(payload.data.pieces[0].attachment.id, "att_1");
  assert.equal("blob" in payload.data.pieces[0].attachment, false);
});

test("parseBackupFile conta peças e aceita backup antigo sem pieces", () => {
  const state = sampleState();
  const current = parseBackupFile(JSON.stringify(createBackupPayload(state)));
  assert.equal(current.pieces, 0);

  state.pieces.push(createPiece({ title: "Peça" }));
  const withPiece = parseBackupFile(JSON.stringify(createBackupPayload(state)));
  assert.equal(withPiece.pieces, 1);
  assert.equal(withPiece.state.pieces[0].title, "Peça");

  const old = {
    version: 1,
    settings: state.settings,
    routines: state.routines,
    sessions: state.sessions,
    updatedAt: state.updatedAt,
  };
  const legacy = parseBackupFile(JSON.stringify(old));
  assert.equal(legacy.ok, true);
  assert.equal(legacy.pieces, 0);
});

test("backup inclui metadados de áudio e informa a contagem", () => {
  const payload = createBackupPayload({
    ...createEmptyState(),
    audioTracks: [
      {
        id: "aud_1",
        name: "Base",
        originalBpm: 100,
        timeSignature: "4/4",
        mode: "follow",
        durationSec: 120,
        size: 2048,
        type: "audio/mpeg",
        createdAt: new Date().toISOString(),
      },
    ],
  });

  assert.equal(payload.data.audioTracks.length, 1);
  assert.equal("blob" in payload.data.audioTracks[0], false);

  const parsed = parseBackupFile(JSON.stringify(payload));
  assert.equal(parsed.audioTracks, 1);
});

test("o backup carrega o patternProgress", () => {
  const estado = createEmptyState();
  estado.patternProgress = { "esc-c-maior": { lastStep: 12, timesPlayed: 3, completedAt: null } };
  const payload = createBackupPayload(estado);
  assert.equal(payload.data.patternProgress["esc-c-maior"].timesPlayed, 3);
});

test("backup leva e traz o progresso do jogo", () => {
  const state = sampleState();
  state.quiz.xp = 240;
  state.quiz.unlocked = [
    "armaduras",
    "relativas",
    "quintas",
    "campos",
    "qualidades",
  ];
  state.quiz.topics.campos.results = [true, true, false];

  const payload = createBackupPayload(state);
  assert.equal(payload.data.quiz.xp, 240);

  const result = parseBackupFile(JSON.stringify(payload));
  assert.equal(result.ok, true);
  assert.equal(result.state.quiz.xp, 240);
  assert.deepEqual(result.state.quiz.unlocked, state.quiz.unlocked);
  assert.deepEqual(result.state.quiz.topics.campos.results, [true, true, false]);
});

test("o backup exporta o patternProgress e o quiz juntos", () => {
  const estado = sampleState();
  estado.patternProgress = {
    "esc-c-maior": { lastStep: 5, timesPlayed: 2, completedAt: null },
  };
  estado.quiz.xp = 60;

  const payload = createBackupPayload(estado);
  assert.equal(payload.data.patternProgress["esc-c-maior"].timesPlayed, 2);
  assert.equal(payload.data.quiz.xp, 60);

  const result = parseBackupFile(JSON.stringify(payload));
  assert.equal(result.ok, true);
  assert.deepEqual(result.state.patternProgress, {
    "esc-c-maior": { lastStep: 5, timesPlayed: 2, completedAt: null },
  });
  assert.equal(result.state.quiz.xp, 60);
});

test("createBackupPayload preserva a lista de anexos (metadados apenas)", () => {
  const state = sampleState();
  state.pieces.push(
    createPiece({
      title: "Multi",
      attachments: [
        { id: "att_1", name: "a.pdf", type: "application/pdf", size: 100 },
        { id: "att_2", name: "b.jpg", type: "image/jpeg", size: 200 },
      ],
    }),
  );

  const payload = createBackupPayload(state);

  assert.deepEqual(
    payload.data.pieces[0].attachments.map((a) => a.id),
    ["att_1", "att_2"],
  );
  assert.equal("blob" in payload.data.pieces[0].attachments[0], false);
  assert.equal("blob" in payload.data.pieces[0].attachments[1], false);
});
