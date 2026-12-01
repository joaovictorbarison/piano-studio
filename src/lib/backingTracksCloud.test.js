import test from "node:test";
import assert from "node:assert/strict";

import {
  BACKING_TRACKS_CACHE_KEY,
  cacheForStudent,
  clearBackingTracksCache,
  normalizeBackingTrackRow,
  readBackingTracksCache,
  writeBackingTracksCache,
} from "./backingTracksCloud.js";

function memoria() {
  const dados = new Map();
  return {
    getItem: (chave) => (dados.has(chave) ? dados.get(chave) : null),
    setItem: (chave, valor) => dados.set(chave, String(valor)),
    removeItem: (chave) => dados.delete(chave),
  };
}

test("normalizeBackingTrackRow rejeita sem id/professor/path", () => {
  assert.equal(normalizeBackingTrackRow(null), null);
  assert.equal(normalizeBackingTrackRow({ id: "x" }), null);
  assert.equal(
    normalizeBackingTrackRow({ id: "x", professor_id: "p", name: "F", original_bpm: 80, path: "p/x" }).id,
    "x",
  );
});

test("cache de faixas faz round-trip e ignora outro aluno", () => {
  const storage = memoria();
  const entry = { studentId: "a1", professorId: "p1", updatedAt: "2026-12-01T00:00:00Z", tracks: [] };
  assert.equal(writeBackingTracksCache(entry, storage), true);
  assert.deepEqual(readBackingTracksCache(storage), entry);
  assert.deepEqual(cacheForStudent(readBackingTracksCache(storage), "a1"), entry);
  assert.equal(cacheForStudent(readBackingTracksCache(storage), "a2"), null);
});

test("cache inválido é descartado", () => {
  const storage = memoria();
  storage.setItem(BACKING_TRACKS_CACHE_KEY, "{nao");
  assert.equal(readBackingTracksCache(storage), null);
  clearBackingTracksCache(storage);
  assert.equal(storage.getItem(BACKING_TRACKS_CACHE_KEY), null);
});
