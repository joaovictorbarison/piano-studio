import test from "node:test";
import assert from "node:assert/strict";

import {
  clearPianoCache,
  getPianoSampleUrl,
  hasPianoSample,
  loadPianoNote,
  noteName,
  pickPianoLayer,
} from "./pianoPlayer.js";

test("getPianoSampleUrl monta o caminho do sample", () => {
  assert.equal(getPianoSampleUrl(60, 2), "/audio/piano/C4_v2.wav");
  assert.equal(getPianoSampleUrl(21, 1), "/audio/piano/A0_v1.wav");
});

test("pickPianoLayer escolhe a camada pela velocidade", () => {
  assert.equal(pickPianoLayer(0.2), 1);
  assert.equal(pickPianoLayer(0.54), 1);
  assert.equal(pickPianoLayer(0.55), 2);
  assert.equal(pickPianoLayer(1), 2);
});

test("noteName escreve a nota e a oitava", () => {
  assert.equal(noteName(60), "C4");
  assert.equal(noteName(61), "C#4");
  assert.equal(noteName(70), "A#4");
  assert.equal(noteName(21), "A0");
  assert.equal(noteName(108), "C8");
});

test("nota fora da faixa do piano não tem sample e não busca na rede", async () => {
  const originalFetch = globalThis.fetch;
  let buscou = false;
  globalThis.fetch = () => {
    buscou = true;
    return Promise.reject(new Error("não deveria buscar"));
  };
  try {
    assert.equal(hasPianoSample(20), false);
    assert.equal(hasPianoSample(109), false);
    assert.equal(await loadPianoNote(109), null);
    assert.equal(buscou, false);
  } finally {
    globalThis.fetch = originalFetch;
    clearPianoCache();
  }
});

test("clearPianoCache não lança", () => {
  clearPianoCache();
});
