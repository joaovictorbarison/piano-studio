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

// ---------------------------------------------------------------------------
// Sem estouro + roteamento pela saída do piano (pianoOutput)
// ---------------------------------------------------------------------------

import { scheduleSample } from "./pianoPlayer.js";

/** Contexto falso que registra os gains criados e o que se conecta. */
class TrackingContext {
  constructor() {
    this.currentTime = 0;
    this.destination = { kind: "destination" };
    this.gains = [];
    this.bufferSources = [];
    this.compressors = [];
  }
  createGain() {
    const node = {
      kind: "gain",
      gain: { value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {}, cancelScheduledValues() {} },
      connections: [],
      connect(target) { this.connections.push(target); },
      disconnect() { this.connections = []; },
    };
    this.gains.push(node);
    return node;
  }
  createOscillator() {
    return { type: "sine", frequency: { setValueAtTime() {} }, connect() {}, start() {}, stop() {}, disconnect() {} };
  }
  createBufferSource() {
    const fonte = { buffer: null, connections: [], connect(t) { this.connections.push(t); }, start() {}, stop() {}, disconnect() {} };
    this.bufferSources.push(fonte);
    return fonte;
  }
  createDynamicsCompressor() {
    const node = {
      kind: "compressor",
      threshold: { value: -24 }, knee: { value: 30 }, ratio: { value: 12 }, attack: { value: 0.003 }, release: { value: 0.25 },
      connections: [],
      connect(target) { this.connections.push(target); },
      disconnect() { this.connections = []; },
    };
    this.compressors.push(node);
    return node;
  }
}

async function comTracking(fn) {
  resetAudioContextForTests();
  const contextoOriginal = globalThis.AudioContext;
  const ctx = new TrackingContext();
  globalThis.AudioContext = class { constructor() { return ctx; } };
  try { return await fn(ctx); } finally {
    globalThis.AudioContext = contextoOriginal;
    resetAudioContextForTests();
    clearPianoCache();
  }
}

test("scheduleSample ganho = clamp(velocity*masterVolume, 0, 1)", async () => {
  await comTracking((ctx) => {
    scheduleSample({}, 0.5, 0, 1);
    scheduleSample({}, 0.5, 0, 0.5);
    scheduleSample({}, 2, 0, 1); // velocity absurda → clamp
    scheduleSample({}, 0.5, 0, 5); // masterVolume absurdo → master clampado a 1
    scheduleSample({}, -1, 0, 1); // negativo → 0
    scheduleSample({}, NaN, 0, 1); // inválido → não produz gain NaN

    const gainsDeNota = ctx.gains.filter((g) => ctx.bufferSources.some((s) => s.connections.includes(g)));
    const valores = gainsDeNota.map((g) => g.gain.value);

    assert.equal(valores[0], 0.5);
    assert.equal(valores[1], 0.25, "clamp(velocity*masterVolume,0,1)");
    assert.equal(valores[2], 1, "clamp ≤ 1");
    assert.equal(valores[3], 0.5, "masterVolume clampado a 1 (0.5×1), resultado clampado");
    assert.equal(valores[4], 0);
    assert.ok(valores.every((v) => Number.isFinite(v) && v >= 0 && v <= 1), `gains: ${valores}`);
  });
});

test("scheduleSample ganho ≤ 1 e conecta em input → compressor → master → destination, não em destination", async () => {
  await comTracking((ctx) => {
    scheduleSample({}, 0.9, 0, 1);

    const fonte = ctx.bufferSources[0];
    const ganhoNota = fonte.connections[0];

    assert.ok(ganhoNota.gain.value <= 1);
    // ganho da nota NÃO vai direto no destination
    assert.ok(!ganhoNota.connections.includes(ctx.destination));
    // há compressor + master no caminho
    assert.ok(ctx.compressors.length >= 1, "DynamicsCompressorNode");
    const master = ctx.compressors[0].connections[0];
    assert.deepEqual(master.connections, [ctx.destination]);
  });
});

test("scheduleSample normaliza velocity [0,1]", async () => {
  await comTracking((ctx) => {
    scheduleSample({}, 50, 0); // sem masterVolume → padrão
    const gainsDeNota = ctx.gains.filter((g) => ctx.bufferSources.some((s) => s.connections.includes(g)));
    assert.ok(gainsDeNota[0].gain.value <= 1, `gain=${gainsDeNota[0].gain.value}`);
  });
});

test("nunca silencia total: amostra faltando → sintetizador; sem Web Audio não quebra", async () => {
  // sem Web Audio
  resetAudioContextForTests();
  const original = globalThis.AudioContext;
  delete globalThis.AudioContext;
  try {
    assert.doesNotThrow(() => playPianoNote(60, { velocity: 0.8 }));
  } finally {
    globalThis.AudioContext = original;
    resetAudioContextForTests();
  }

  // amostra faltando → synth (já coberto acima); garantimos aqui que o
  // volume do piano nunca força total silêncio no caminho de agendamento.
  await comTracking((ctx) => {
    scheduleSample({}, 0.8, 0, 1);
    const fonte = ctx.bufferSources[0];
    assert.ok(fonte.connections.length >= 1, "fonte conectada ao grafo de saída");
  });
});

// ---------------------------------------------------------------------------
// Fix-loop: scheduleSample parsing estrito + clamp final único + master clampado
// ---------------------------------------------------------------------------

test("scheduleSample: velocity/masterVolume inválidos (null/''/' '/false/[]/{}/NaN/Infinity/lixo) → default seguro, não 0 acidental", async () => {
  await comTracking((ctx) => {
    const gainsDeNota = () => ctx.gains.filter((g) => ctx.bufferSources.some((s) => s.connections.includes(g)));

    // velocity inválida → DEFAULT (não silêncio total); master=1
    for (const bad of [null, "", " ", false, true, [], {}, NaN, Infinity, -Infinity, "não"]) {
      const before = gainsDeNota().length;
      scheduleSample({}, bad, 0, 1);
      const g = gainsDeNota()[before];
      assert.ok(Number.isFinite(g.gain.value) && g.gain.value > 0 && g.gain.value <= 1, `velocity=${JSON.stringify(bad)} gain=${g.gain.value}`);
    }

    // masterVolume inválido → 1 (sem efeito); resultado finito [0,1]
    const base = gainsDeNota().length;
    scheduleSample({}, 0.5, 0, null);
    scheduleSample({}, 0.5, 0, "");
    scheduleSample({}, 0.5, 0, " ");
    scheduleSample({}, 0.5, 0, false);
    scheduleSample({}, 0.5, 0, NaN);
    scheduleSample({}, 0.5, 0, Infinity);
    scheduleSample({}, 0.5, 0, "não");
    scheduleSample({}, 0.5, 0, {});
    scheduleSample({}, 0.5, 0, []);
    const valores = gainsDeNota().slice(base).map((g) => g.gain.value);
    assert.ok(valores.every((v) => v === 0.5), `master inválido→1: ${valores}`);
  });
});

test("scheduleSample clampa velocity E master e clampa o resultado UMA vez", async () => {
  await comTracking((ctx) => {
    const gainsDeNota = () => ctx.gains.filter((g) => ctx.bufferSources.some((s) => s.connections.includes(g)));

    scheduleSample({}, 0.5, 0, 5); // master clampado a 1 → 0.5*1=0.5
    scheduleSample({}, 0.5, 0, Infinity); // master inválido → 1 → 0.5
    scheduleSample({}, 2, 0, 1); // velocity clampada a 1 → 1
    scheduleSample({}, 0.5, 0, -1); // master clampado a 0 → 0
    scheduleSample({}, 0.5, 0, 0.5); // 0.25

    const v = gainsDeNota().map((g) => g.gain.value);
    assert.equal(v[0], 0.5, `master 5 clampado→1: ${v}`);
    assert.equal(v[1], 0.5);
    assert.equal(v[2], 1, `velocity clampada→1: ${v}`);
    assert.equal(v[3], 0, `master -1→0: ${v}`);
    assert.equal(v[4], 0.25);
    assert.ok(v.every((x) => Number.isFinite(x) && x >= 0 && x <= 1));
  });
});

test("scheduleSample aceita velocity como string numérica não-vazia; 0 explícito→nota silenciosa por escolha", async () => {
  await comTracking((ctx) => {
    const gainsDeNota = () => ctx.gains.filter((g) => ctx.bufferSources.some((s) => s.connections.includes(g)));

    scheduleSample({}, "0.5", 0, 1);
    scheduleSample({}, "1", 0, "1");
    scheduleSample({}, 0, 0, 1); // 0 explícito
    scheduleSample({}, "0", 0, 1); // "0" numérico explícito

    const v = gainsDeNota().map((g) => g.gain.value);
    assert.equal(v[0], 0.5);
    assert.equal(v[1], 1);
    assert.equal(v[2], 0);
    assert.equal(v[3], 0);
  });
});
