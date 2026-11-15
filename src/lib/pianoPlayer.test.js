import test from "node:test";
import assert from "node:assert/strict";

import { getAudioContext, resetAudioContextForTests } from "./audioContext.js";
import {
  clearPianoCache,
  getPianoSampleUrl,
  hasPianoSample,
  loadPianoNote,
  noteName,
  pickPianoLayer,
  playPianoNote,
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

/**
 * Contexto de áudio falso: o `node:test` roda no Node, onde não existe Web
 * Audio. Ele registra o que o player criou, para provar qual caminho foi
 * tomado — a amostra (um `AudioBufferSourceNode`) ou o sintetizador (um
 * oscilador por parcial).
 */
class FakeContext {
  constructor() {
    this.currentTime = 0;
    this.destination = {};
    this.oscillators = [];
    this.bufferSources = [];
  }

  createGain() {
    return {
      gain: {
        value: 0,
        setValueAtTime() {},
        linearRampToValueAtTime() {},
        exponentialRampToValueAtTime() {},
      },
      connect() {},
    };
  }

  createOscillator() {
    const oscilador = {
      type: "sine",
      frequency: { setValueAtTime() {} },
      connect() {},
      start() {},
      stop() {},
    };

    this.oscillators.push(oscilador);

    return oscilador;
  }

  createBufferSource() {
    const fonte = {
      buffer: null,
      connect() {},
      start(tempo) {
        this.inicio = tempo;
      },
      stop() {},
    };

    this.bufferSources.push(fonte);

    return fonte;
  }

  async decodeAudioData() {
    return { sampleRate: 44100, length: 1 };
  }
}

/**
 * Instala o Web Audio falso (e devolve o `fetch` ao normal no fim).
 *
 * @param {Function} fn O que rodar com o audio falso instalado.
 * @returns {Promise<*>}
 */
async function comAudioFalso(fn) {
  resetAudioContextForTests();

  const contextoOriginal = globalThis.AudioContext;
  const fetchOriginal = globalThis.fetch;

  globalThis.AudioContext = FakeContext;

  try {
    return await fn();
  } finally {
    globalThis.AudioContext = contextoOriginal;
    globalThis.fetch = fetchOriginal;
    resetAudioContextForTests();
    clearPianoCache();
  }
}

/** Deixa as promesas pendentes (busca e decodificação) resolverem. */
const esperar = () => new Promise((resolve) => setTimeout(resolve, 0));

test("nota com amostra agenda o AudioBufferSourceNode", async () => {
  await comAudioFalso(async () => {
    globalThis.fetch = () =>
      Promise.resolve({ ok: true, arrayBuffer: async () => new ArrayBuffer(8) });

    const buffer = await loadPianoNote(60, 2);

    assert.ok(buffer);

    const context = getAudioContext();

    playPianoNote(60, { velocity: 0.8 });

    assert.equal(context.bufferSources.length, 1);
    assert.equal(context.bufferSources[0].buffer, buffer);
    assert.equal(context.bufferSources[0].inicio, 0);
    assert.equal(context.oscillators.length, 0);
  });
});

test("nota sem amostra cai no sintetizador", async () => {
  await comAudioFalso(async () => {
    globalThis.fetch = () => Promise.reject(new Error("sem rede"));

    const context = getAudioContext();

    playPianoNote(60, { velocity: 0.8 });
    await esperar();

    // O sintetizador tem três parciais: uma por oscilador.
    assert.equal(context.oscillators.length, 3);
    assert.equal(context.bufferSources.length, 0);
  });
});

test("nota fora da faixa toca o sintetizador e não busca na rede", async () => {
  await comAudioFalso(async () => {
    let buscou = false;

    globalThis.fetch = () => {
      buscou = true;
      return Promise.reject(new Error("não deveria buscar"));
    };

    const context = getAudioContext();

    playPianoNote(109, { velocity: 0.8 });
    await esperar();

    assert.equal(context.oscillators.length, 3);
    assert.equal(context.bufferSources.length, 0);
    assert.equal(buscou, false);
  });
});

test("falha de rede não vira ausência: a nota tenta de novo", async () => {
  await comAudioFalso(async () => {
    let tentativas = 0;

    globalThis.fetch = () => {
      tentativas += 1;
      return Promise.reject(new Error("a rede caiu"));
    };

    playPianoNote(60, { velocity: 0.8 });
    await esperar();
    playPianoNote(60, { velocity: 0.8 });
    await esperar();

    assert.equal(tentativas, 2);
  });
});

test("amostra que não decodifica não vira ausência: a nota tenta de novo", async () => {
  await comAudioFalso(async () => {
    let tentativas = 0;

    globalThis.fetch = () => {
      tentativas += 1;
      return Promise.resolve({
        ok: true,
        arrayBuffer: async () => new ArrayBuffer(8),
      });
    };

    const context = getAudioContext();

    context.decodeAudioData = () => Promise.reject(new Error("wav corrompido"));

    playPianoNote(60, { velocity: 0.8 });
    await esperar();
    playPianoNote(60, { velocity: 0.8 });
    await esperar();

    assert.equal(tentativas, 2);
  });
});

test("arquivo ausente (404) é lembrado: a nota não busca de novo", async () => {
  await comAudioFalso(async () => {
    let tentativas = 0;

    globalThis.fetch = () => {
      tentativas += 1;
      return Promise.resolve({
        ok: false,
        status: 404,
        arrayBuffer: async () => new ArrayBuffer(8),
      });
    };

    playPianoNote(60, { velocity: 0.8 });
    await esperar();
    playPianoNote(60, { velocity: 0.8 });
    await esperar();

    assert.equal(tentativas, 1);
  });
});
