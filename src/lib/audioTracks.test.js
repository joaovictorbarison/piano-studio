import test from "node:test";
import assert from "node:assert/strict";

import {
  AUDIO_MAX_BYTES,
  applyPlaybackPlan,
  clearAudioTracks,
  deleteAudioTrack,
  followRate,
  getPlaybackPlan,
  getRateWarning,
  loadAudioTrack,
  releaseAudioElement,
  saveAudioTrack,
  supportsPitchPreservation,
  validateAudioFile,
  validateAudioMetadata,
} from "./audioTracks.js";
import {
  AUDIO_STORE,
  ATTACHMENTS_STORE,
  MEDIA_DB_VERSION,
  openMediaDatabase,
} from "./mediaDb.js";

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

test("applyPlaybackPlan não contamina a detecção de tom sem suporte", () => {
  const audio = { playbackRate: 1 };

  const plan = getPlaybackPlan({
    mode: "follow",
    originalBpm: 100,
    targetBpm: 120,
    pitchSupported: supportsPitchPreservation(audio),
  });

  applyPlaybackPlan(audio, plan);

  // Sem suporte, a faixa toca no tempo original e a propriedade não é criada:
  // criá-la faria a próxima detecção pensar que o navegador a suporta.
  assert.equal(audio.playbackRate, 1);
  assert.equal("preservesPitch" in audio, false);
  assert.equal(supportsPitchPreservation(audio), false);
  assert.match(plan.warning, /não preserva o tom/);
});

test("applyPlaybackPlan aplica taxa e tom quando o navegador suporta", () => {
  const audio = { playbackRate: 1, preservesPitch: true };

  const plan = getPlaybackPlan({
    mode: "follow",
    originalBpm: 100,
    targetBpm: 120,
    pitchSupported: supportsPitchPreservation(audio),
  });

  applyPlaybackPlan(audio, plan);

  assert.equal(audio.playbackRate, 1.2);
  assert.equal(audio.preservesPitch, true);

  const legacy = { playbackRate: 1, webkitPreservesPitch: true };
  applyPlaybackPlan(
    legacy,
    getPlaybackPlan({
      mode: "follow",
      originalBpm: 100,
      targetBpm: 120,
      pitchSupported: true,
    }),
  );

  assert.equal(legacy.playbackRate, 1.2);
  assert.equal(legacy.webkitPreservesPitch, true);
});

test("releaseAudioElement pausa e solta a fonte de áudio", () => {
  const calls = [];
  const audio = {
    pause: () => calls.push("pause"),
    removeAttribute: (name) => calls.push(`remove:${name}`),
    load: () => calls.push("load"),
  };

  releaseAudioElement(audio);

  assert.deepEqual(calls, ["pause", "remove:src", "load"]);
  assert.doesNotThrow(() => releaseAudioElement(null));
});

/**
 * IndexedDB mínimo para testar abertura, upgrade e leitura sem navegador.
 *
 * Guarda os registros em memória e dispara os callbacks no microtask, como o
 * navegador faria. Serve para provar que o banco sobe na versão 2 com as duas
 * stores e que um registro ausente produz a mensagem certa.
 */
function createFakeIndexedDB(records = {}) {
  const stores = new Map();
  const openCalls = [];

  class FakeRequest {
    constructor(result) {
      this.result = result;
      this.error = null;
    }
  }

  const db = {
    objectStoreNames: { contains: (name) => stores.has(name) },
    createObjectStore: (name) => {
      stores.set(name, new Map());
    },
    transaction: (storeName) => {
      const data = stores.get(storeName) ?? new Map();
      const transaction = {
        error: null,
        oncomplete: null,
        onerror: null,
        onabort: null,
      };

      const request = (result) => {
        queueMicrotask(() => transaction.oncomplete?.());
        return new FakeRequest(result);
      };

      transaction.objectStore = () => ({
        get: (id) => request(data.get(id)),
        put: (value) => {
          data.set(value.id, value);
          return request(undefined);
        },
        delete: (id) => {
          data.delete(id);
          return request(undefined);
        },
        clear: () => {
          data.clear();
          return request(undefined);
        },
      });

      return transaction;
    },
    close: () => {},
  };

  if (Object.keys(records).length > 0) {
    stores.set(AUDIO_STORE, new Map(Object.entries(records)));
  }

  return {
    Request: FakeRequest,
    openCalls,
    open: (name, version) => {
      openCalls.push({ name, version });

      const request = {
        result: db,
        error: null,
        onupgradeneeded: null,
        onsuccess: null,
        onerror: null,
      };

      queueMicrotask(() => {
        request.onupgradeneeded?.();
        request.onsuccess?.();
      });

      return request;
    },
    stores,
  };
}

async function withFakeIndexedDB(records, run) {
  const originalIndexedDB = globalThis.indexedDB;
  const originalRequest = globalThis.IDBRequest;
  const fake = createFakeIndexedDB(records);

  globalThis.indexedDB = fake;
  globalThis.IDBRequest = fake.Request;

  try {
    return await run(fake);
  } finally {
    globalThis.indexedDB = originalIndexedDB;
    if (originalRequest === undefined) {
      delete globalThis.IDBRequest;
    } else {
      globalThis.IDBRequest = originalRequest;
    }
  }
}

test("o abridor de mídia cria as duas stores na versão 2", async () => {
  await withFakeIndexedDB({}, async (fake) => {
    const db = await openMediaDatabase();

    assert.deepEqual(fake.openCalls, [{ name: "12notas", version: 2 }]);
    assert.equal(MEDIA_DB_VERSION, 2);
    assert.equal(db.objectStoreNames.contains(ATTACHMENTS_STORE), true);
    assert.equal(db.objectStoreNames.contains(AUDIO_STORE), true);
  });
});

test("registro ausente no banco vira a mensagem de arquivo não encontrado", async () => {
  await withFakeIndexedDB({}, async () => {
    const missing = await loadAudioTrack("aud_inexistente");

    assert.equal(missing.ok, false);
    assert.equal(
      missing.error,
      "O arquivo de áudio não foi encontrado neste aparelho.",
    );
  });
});

test("loadAudioTrack devolve o Blob guardado no banco", async () => {
  const blob = { size: 10, type: "audio/mpeg" };

  await withFakeIndexedDB({ aud_1: { id: "aud_1", blob } }, async () => {
    const loaded = await loadAudioTrack("aud_1");

    assert.deepEqual(loaded, { ok: true, blob });
  });
});
