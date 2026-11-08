import test from "node:test";
import assert from "node:assert/strict";

import {
  AUDIO_MAX_BYTES,
  clearAudioTracks,
  deleteAudioTrack,
  followRate,
  getPlaybackPlan,
  getRateWarning,
  loadAudioTrack,
  saveAudioTrack,
  supportsPitchPreservation,
  validateAudioFile,
  validateAudioMetadata,
} from "./audioTracks.js";
import { MEDIA_DB_VERSION } from "./mediaDb.js";

test("validateAudioFile aceita áudio comum até 25 MB", () => {
  assert.deepEqual(
    validateAudioFile({ name: "base.mp3", type: "audio/mpeg", size: 1024 }),
    { ok: true },
  );
  assert.deepEqual(
    validateAudioFile({ name: "base.flac", type: "", size: 1024 }),
    { ok: true },
  );
});

test("validateAudioFile recusa tipo, vazio e grande demais", () => {
  assert.equal(
    validateAudioFile({ name: "a.txt", type: "text/plain", size: 10 }).ok,
    false,
  );
  assert.equal(
    validateAudioFile({ name: "a.mp3", type: "audio/mpeg", size: 0 }).ok,
    false,
  );
  assert.equal(
    validateAudioFile({
      name: "a.mp3",
      type: "audio/mpeg",
      size: AUDIO_MAX_BYTES + 1,
    }).ok,
    false,
  );
});

test("validateAudioMetadata exige nome e BPM entre 40 e 220", () => {
  assert.deepEqual(validateAudioMetadata({ name: "Base", originalBpm: 96 }), {
    ok: true,
  });
  assert.equal(validateAudioMetadata({ name: "  ", originalBpm: 96 }).ok, false);
  assert.equal(validateAudioMetadata({ name: "Base", originalBpm: 39 }).ok, false);
  assert.equal(validateAudioMetadata({ name: "Base", originalBpm: 221 }).ok, false);
});

test("followRate limita a taxa entre 0,5 e 2 e avisa fora da faixa segura", () => {
  assert.equal(followRate(96, 120), 1.25);
  assert.equal(followRate(100, 250), 2);
  assert.equal(followRate(100, 20), 0.5);
  assert.equal(getRateWarning(1.25), null);
  assert.match(getRateWarning(0.6), /fora da faixa/);
});

test("getPlaybackPlan cai para o tempo original sem preservação de tom", () => {
  const plan = getPlaybackPlan({
    mode: "follow",
    originalBpm: 96,
    targetBpm: 120,
    pitchSupported: false,
  });

  assert.deepEqual(plan, {
    rate: 1,
    preservesPitch: false,
    warning:
      "Este navegador não preserva o tom; a faixa vai tocar no tempo original.",
  });
});

test("getPlaybackPlan segue o metrônomo com tom preservado", () => {
  const plan = getPlaybackPlan({
    mode: "follow",
    originalBpm: 96,
    targetBpm: 120,
    pitchSupported: true,
  });

  assert.equal(plan.rate, 1.25);
  assert.equal(plan.preservesPitch, true);
  assert.equal(plan.warning, null);

  assert.deepEqual(
    getPlaybackPlan({
      mode: "original",
      originalBpm: 96,
      targetBpm: 120,
      pitchSupported: true,
    }),
    { rate: 1, preservesPitch: false, warning: null },
  );
});

test("supportsPitchPreservation detecta as duas propriedades", () => {
  assert.equal(supportsPitchPreservation({ preservesPitch: true }), true);
  assert.equal(supportsPitchPreservation({ webkitPreservesPitch: true }), true);
  assert.equal(supportsPitchPreservation({}), false);
  assert.equal(supportsPitchPreservation(null), false);
});

test("o abridor de mídia usa a versão 2", () => {
  assert.equal(MEDIA_DB_VERSION, 2);
});

test("sem IndexedDB, guardar e ler faixa devolvem erro claro", async () => {
  const saved = await saveAudioTrack(
    { name: "base.mp3", type: "audio/mpeg", size: 10 },
    { id: "aud_1" },
  );
  assert.equal(saved.ok, false);
  assert.match(saved.error, /navegador/);

  const loaded = await loadAudioTrack("aud_1");
  assert.equal(loaded.ok, false);
  assert.match(loaded.error, /encontrado|navegador/);

  assert.deepEqual(await deleteAudioTrack("aud_1"), { ok: false });
  assert.deepEqual(await clearAudioTracks(), { ok: false });
});
