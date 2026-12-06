import test from "node:test";
import assert from "node:assert/strict";

import { isMidiInPianoRange, playSynthNote, synthVoice } from "./pianoSynth.js";

test("a faixa do piano é de A0 a C8", () => {
  assert.equal(isMidiInPianoRange(21), true);
  assert.equal(isMidiInPianoRange(108), true);
  assert.equal(isMidiInPianoRange(20), false);
  assert.equal(isMidiInPianoRange(109), false);
});

test("synthVoice tem três parciais e decaimento que cai com a altura", () => {
  const grave = synthVoice(21);
  const agudo = synthVoice(108);
  assert.equal(grave.partials.length, 3);
  assert.equal(grave.partials[0].ratio, 1);
  assert.ok(grave.decay > agudo.decay);
});

test("a frequência segue a afinação padrão", () => {
  const voz = synthVoice(69);
  assert.ok(Math.abs(voz.frequency - 440) < 0.001);
});

test("sem Web Audio, tocar uma nota não quebra", () => {
  assert.doesNotThrow(() => playSynthNote(60));
});

// ---------------------------------------------------------------------------
// Sem estouro (clipping): somatório de partials ≤1, gain clamp, roteamento
// ---------------------------------------------------------------------------

import { getAudioContext, resetAudioContextForTests } from "./audioContext.js";

function makeParam(value) {
  return {
    value,
    setValueAtTime() {},
    linearRampToValueAtTime() {},
    exponentialRampToValueAtTime() {},
    cancelScheduledValues() {},
  };
}

class FakeAudioContext {
  constructor() {
    this.currentTime = 0;
    this.destination = { kind: "destination", connections: [] };
    this.gains = [];
    this.oscillators = [];
    this.compressors = [];
  }
  createGain() {
    const node = {
      kind: "gain",
      gain: makeParam(1),
      connections: [],
      connect(target) { this.connections.push(target); },
      disconnect() { this.connections = []; },
    };
    this.gains.push(node);
    return node;
  }
  createOscillator() {
    const node = {
      kind: "osc",
      type: "sine",
      frequency: { setValueAtTime() {} },
      connections: [],
      connect(target) { this.connections.push(target); },
      disconnect() { this.connections = []; },
      start() {},
      stop() {},
    };
    this.oscillators.push(node);
    return node;
  }
  createDynamicsCompressor() {
    const node = {
      kind: "compressor",
      threshold: makeParam(-24),
      knee: makeParam(30),
      ratio: makeParam(12),
      attack: makeParam(0.003),
      release: makeParam(0.25),
      connections: [],
      connect(target) { this.connections.push(target); },
      disconnect() { this.connections = []; },
    };
    this.compressors.push(node);
    return node;
  }
}

function comAudioFalso(fn) {
  resetAudioContextForTests();
  const original = globalThis.AudioContext;
  globalThis.AudioContext = FakeAudioContext;
  try { return fn(); } finally {
    globalThis.AudioContext = original;
    resetAudioContextForTests();
  }
}

test("somatório dos gains das parciais ≤ 1 (sem estouro no pico)", () => {
  const voz = synthVoice(60);
  const soma = voz.partials.reduce((total, parcial) => total + parcial.gain, 0);
  assert.ok(soma <= 1 + 1e-9, `soma das parciais = ${soma}`);
  assert.ok(soma > 0, "nunca silencia total");
});

test("peak da voz sintetizada: envelope pico 1 × Σpartials ≤ 1, mesmo com velocity 1", () => {
  comAudioFalso(() => {
    const ctx = getAudioContext();
    playSynthNote(60, { velocity: 1 });

    // gains de parcial = conectam no envelope (não no destination/input)
    const envelope = ctx.gains[0];
    const parciais = ctx.gains.filter((g) => g !== envelope && g.connections.includes(envelope));
    const somaGanhos = parciais.reduce((total, ganho) => total + ganho.gain.value, 0);

    assert.ok(envelope, "envelope criado");
    assert.ok(somaGanhos <= 1 + 1e-9, `Σganho parciais = ${somaGanhos}`);
    for (const ganho of parciais) {
      assert.ok(ganho.gain.value <= 1, `ganho ${ganho.gain.value} ≤ 1`);
      assert.ok(ganho.gain.value >= 0);
    }
  });
});

test("ganho por parcial = clamp(parcial.gain * velocity, 0, 1)", () => {
  comAudioFalso(() => {
    const ctx = getAudioContext();
    const voz = synthVoice(60);

    playSynthNote(60, { velocity: 1 });

    const parciais = ctx.gains.filter((g) => g.connections.includes(ctx.gains[0]));
    parciais.forEach((ganho, i) => {
      const esperado = Math.min(1, Math.max(0, voz.partials[i].gain * 1));
      assert.ok(Math.abs(ganho.gain.value - esperado) < 1e-9, `parcial ${i}: ${ganho.gain.value} vs ${esperado}`);
    });
  });
});

test("velocity normalizado [0,1]: valores fora da faixa não estouram; NaN volta ao padrão", () => {
  comAudioFalso(() => {
    const ctx = getAudioContext();

    const somaParciais = () => {
      const env = ctx.gains[0];
      return ctx.gains.filter((g) => g !== env && g.connections.includes(env)).reduce((t, g) => t + g.gain.value, 0);
    };

    playSynthNote(60, { velocity: 50 }); // absurdo → clamp
    let soma = somaParciais();
    assert.ok(soma <= 1 + 1e-9, `velocity=50 Σ=${soma}`);

    ctx.gains.length = 0;
    playSynthNote(60, { velocity: -3 }); // negativo → 0
    soma = somaParciais();
    assert.equal(soma, 0);

    ctx.gains.length = 0;
    playSynthNote(60, { velocity: NaN }); // inválido → padrão, não silencia total
    soma = somaParciais();
    assert.ok(soma > 0, `velocity=NaN Σ=${soma}`);
    assert.ok(soma <= 1 + 1e-9);
  });
});

test("acorde + notas sobrepostas: nenhum gain individual passa de 1; master + compressor protegem o pico", () => {
  comAudioFalso(() => {
    const ctx = getAudioContext();

    // acorde + overlap: várias notas na mesma hora
    for (const midi of [60, 64, 67, 72]) {
      playSynthNote(midi, { velocity: 1, when: 0 });
      playSynthNote(midi, { velocity: 1, when: 0 }); // sobreposta
    }

    for (const ganho of ctx.gains) {
      assert.ok(ganho.gain.value <= 1, `gain ${ganho.gain.value} ≤ 1`);
    }
    // há compressor (limiter) antes do destination
    assert.ok(ctx.compressors.length >= 1, "DynamicsCompressorNode presente");
    // vozes não conectam direto no destination; só o master do pianoOutput conecta
    const ligadosNoDestination = ctx.gains.filter((g) => g.connections.includes(ctx.destination));
    assert.equal(ligadosNoDestination.length, 1, "só o masterGain conecta em destination");
    assert.ok(ligadosNoDestination[0].gain.value <= 1, "masterGain ≤ 1");
  });
});

test("playSynthNote não conecta o envelope direto no destination", () => {
  comAudioFalso(() => {
    const ctx = getAudioContext();
    playSynthNote(60, { velocity: 0.8 });

    const [envelope] = ctx.gains;
    assert.ok(!envelope.connections.includes(ctx.destination), "envelope não vai direto em destination");
    assert.equal(envelope.connections.length, 1, "envelope conecta no input da saída do piano");
  });
});

// ---------------------------------------------------------------------------
// Fix-loop: velocity strict-parse (não `Number()` cru): invalid→default, 0→0
// ---------------------------------------------------------------------------

test("playSynthNote velocity: null/''/' '/false/[]/{}/NaN/±Infinity/lixo → padrão, nunca 0 acidental", () => {
  comAudioFalso(() => {
    const ctx = getAudioContext();
    const somaParciais = () => {
      const env = ctx.gains[0];
      return ctx.gains.filter((g) => g !== env && g.connections.includes(env)).reduce((t, g) => t + g.gain.value, 0);
    };

    for (const bad of [null, "", " ", "\t", false, true, [], {}, NaN, Infinity, -Infinity, "não"]) {
      ctx.gains.length = 0;
      playSynthNote(60, { velocity: bad });
      const soma = somaParciais();
      assert.ok(soma > 0 && soma <= 1 + 1e-9, `velocity=${JSON.stringify(bad)} Σ=${soma}`);
    }

    // 0 explícito → nota silenciosa por escolha; string numérica não-vazia aceita
    ctx.gains.length = 0; playSynthNote(60, { velocity: 0 });
    assert.equal(somaParciais(), 0);
    ctx.gains.length = 0; playSynthNote(60, { velocity: "0" });
    assert.equal(somaParciais(), 0);
    ctx.gains.length = 0; playSynthNote(60, { velocity: "0.5" });
    assert.ok(somaParciais() > 0);
  });
});
