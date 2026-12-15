import test from "node:test";
import assert from "node:assert/strict";

import {
  analisarQuadro,
  connectMicrophone,
  detectarAcorde,
  detectarFrequencia,
  energiaDaNota,
  frequenciaParaMidi,
  listarMicrofones,
  restricoesDeMicrofone,
  supportsMicrophoneInput,
} from "./microphoneInput.js";

/**
 * Espectro sintético (dB) com as harmônicas das notas dadas.
 *
 * @param {number[]} midis
 * @param {{ bins?: number, sampleRate?: number, piso?: number, pico?: number }} [options]
 * @returns {Float32Array}
 */
function espectroComNotas(midis, { bins = 1024, sampleRate = 48000, piso = -100, pico = -20 } = {}) {
  const espectro = new Float32Array(bins).fill(piso);
  const binsPorHz = bins / (sampleRate / 2);
  for (const midi of midis) {
    const f = 440 * 2 ** ((midi - 69) / 12);
    for (let h = 1; h <= 6; h += 1) {
      const bin = Math.round(h * f * binsPorHz);
      if (bin >= 1 && bin < bins - 1) {
        espectro[bin] = Math.max(espectro[bin], pico - 10 * Math.log2(h));
      }
    }
  }
  return espectro;
}

/**
 * Senoide de teste, amostrada como o AnalyserNode entregaria.
 *
 * @param {number} frequencia Hz.
 * @param {{ sampleRate?: number, length?: number, amplitude?: number }} [options]
 * @returns {Float32Array}
 */
function senoide(frequencia, { sampleRate = 48000, length = 2048, amplitude = 0.5 } = {}) {
  const buffer = new Float32Array(length);
  for (let i = 0; i < length; i += 1) {
    buffer[i] = amplitude * Math.sin((2 * Math.PI * frequencia * i) / sampleRate);
  }
  return buffer;
}

/** Ruído determinístico (LCG) para o teste ser repetível. */
function ruido(length = 2048, amplitude = 0.5) {
  const buffer = new Float32Array(length);
  let seed = 12345;
  for (let i = 0; i < length; i += 1) {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    buffer[i] = ((seed / 2147483648) * 2 - 1) * amplitude;
  }
  return buffer;
}

test("supportsMicrophoneInput devolve boolean", () => {
  assert.equal(typeof supportsMicrophoneInput(), "boolean");
});

test("sem navegador com getUserMedia: connectMicrophone devolve null", async () => {
  const original = globalThis.navigator;
  Object.defineProperty(globalThis, "navigator", {
    value: {},
    writable: true,
  });
  try {
    assert.equal(await connectMicrophone({ onNote: () => {} }), null);
  } finally {
    Object.defineProperty(globalThis, "navigator", { value: original, writable: true });
  }
});

test("frequenciaParaMidi(440) === 69 (A4)", () => {
  assert.equal(frequenciaParaMidi(440), 69);
});

test("frequenciaParaMidi(261.63) === 60 (Dó médio C4)", () => {
  assert.equal(frequenciaParaMidi(261.63), 60);
});

test("frequenciaParaMidi(27.5) === 21 (A0, mínimo do piano)", () => {
  assert.equal(frequenciaParaMidi(27.5), 21);
});

test("frequenciaParaMidi(4186.01) === 108 (C8, máximo do piano)", () => {
  assert.equal(frequenciaParaMidi(4186.01), 108);
});

test("detectarFrequencia reconhece 440 Hz (A4) numa senoide", () => {
  const frequencia = detectarFrequencia(senoide(440), 48000);

  assert.ok(frequencia !== null);
  assert.ok(
    Math.abs(frequencia - 440) / 440 < 0.01,
    `esperava ~440 Hz, veio ${frequencia}`,
  );
});

test("detectarFrequencia reconhece 261.63 Hz e resolve MIDI 60 (C4)", () => {
  const frequencia = detectarFrequencia(senoide(261.63), 48000);

  assert.ok(frequencia !== null);
  assert.equal(frequenciaParaMidi(frequencia), 60);
});

test("detectarFrequencia não cai uma oitava abaixo em 880 Hz (A5)", () => {
  const frequencia = detectarFrequencia(senoide(880), 48000);

  assert.ok(frequencia !== null);
  assert.equal(frequenciaParaMidi(frequencia), 81);
});

test("detectarFrequencia não cai uma oitava abaixo com 2ª harmônica forte", () => {
  const { sampleRate, length } = { sampleRate: 48000, length: 2048 };
  const buffer = new Float32Array(length);
  for (let i = 0; i < length; i += 1) {
    const t = i / sampleRate;
    buffer[i] =
      0.4 * Math.sin(2 * Math.PI * 440 * t) +
      0.3 * Math.sin(2 * Math.PI * 880 * t);
  }

  const frequencia = detectarFrequencia(buffer, sampleRate);

  assert.ok(frequencia !== null);
  assert.equal(frequenciaParaMidi(frequencia), 69);
});

test("detectarFrequencia reconhece nota grave de 110 Hz (A2)", () => {
  const frequencia = detectarFrequencia(senoide(110, { length: 2048 }), 48000);

  assert.ok(frequencia !== null);
  assert.equal(frequenciaParaMidi(frequencia), 45);
});

test("detectarFrequencia devolve null para silêncio", () => {
  assert.equal(detectarFrequencia(new Float32Array(2048), 48000), null);
});

test("detectarFrequencia devolve null para ruído branco", () => {
  assert.equal(detectarFrequencia(ruido(), 48000), null);
});

test("detectarFrequencia tolera buffer curto ou inválido sem lançar", () => {
  assert.equal(detectarFrequencia(new Float32Array(8), 48000), null);
  assert.equal(detectarFrequencia(null, 48000), null);
  assert.equal(detectarFrequencia(senoide(440), 0), null);
});

test("analisarQuadro expõe RMS e confiança para diagnóstico", () => {
  const nota = analisarQuadro(senoide(440, { amplitude: 0.5 }), 48000);

  assert.ok(nota.rms > 0);
  assert.ok(nota.frequencia !== null);
  assert.ok(nota.confianca > 0.7, `confiança baixa: ${nota.confianca}`);

  const silencio = analisarQuadro(new Float32Array(2048), 48000);
  assert.equal(silencio.rms, 0);
  assert.equal(silencio.frequencia, null);

  const barulho = analisarQuadro(ruido(), 48000);
  assert.equal(barulho.frequencia, null);
  assert.ok(barulho.confianca < 0.7, `ruído não devia ter confiança: ${barulho.confianca}`);
});

test("analisarQuadro mede RMS de sinal fraco (diagnóstico não esconde nível baixo)", () => {
  const fraco = analisarQuadro(senoide(440, { amplitude: 0.002 }), 48000);

  assert.ok(Math.abs(fraco.rms - 0.002 / Math.SQRT2) < 1e-4, `rms=${fraco.rms}`);
});

test("restricoesDeMicrofone pede o dispositivo exato quando informado", () => {
  const comDispositivo = restricoesDeMicrofone("mic-123");

  assert.deepEqual(comDispositivo.audio.deviceId, { exact: "mic-123" });
  assert.equal(comDispositivo.audio.echoCancellation, false);
  assert.equal(comDispositivo.audio.noiseSuppression, false);
  assert.equal(comDispositivo.audio.autoGainControl, false);

  const padrao = restricoesDeMicrofone();
  assert.equal(padrao.audio.deviceId, undefined);
  assert.equal(padrao.audio.echoCancellation, false);
});

test("listarMicrofones devolve só entradas de áudio, com id e rótulo", async () => {
  const original = globalThis.navigator;
  Object.defineProperty(globalThis, "navigator", {
    value: {
      mediaDevices: {
        enumerateDevices: async () => [
          { kind: "audioinput", deviceId: "mic-1", label: "Microfone real" },
          { kind: "videoinput", deviceId: "cam-1", label: "Câmera" },
          { kind: "audioinput", deviceId: "mic-2", label: "" },
          { kind: "audioinput", deviceId: "", label: "Sem id" },
          { kind: "audiooutput", deviceId: "spk-1", label: "Alto-falante" },
        ],
      },
    },
    writable: true,
  });
  try {
    assert.deepEqual(await listarMicrofones(), [
      { id: "mic-1", label: "Microfone real" },
      { id: "mic-2", label: "Microfone 2" },
    ]);
  } finally {
    Object.defineProperty(globalThis, "navigator", { value: original, writable: true });
  }
});

test("detectarAcorde reconhece as três notas de um acorde pedido", () => {
  const espectro = espectroComNotas([60, 64, 67]);

  assert.deepEqual(detectarAcorde(espectro, 48000, [60, 64, 67]), [60, 64, 67]);
});

test("detectarAcorde não acende nota esperada que não foi tocada", () => {
  const espectro = espectroComNotas([60]);

  assert.deepEqual(detectarAcorde(espectro, 48000, [60, 64]), [60]);
});

test("detectarAcorde ignora espectro sem notas (piso)", () => {
  const espectro = new Float32Array(1024).fill(-100);

  assert.deepEqual(detectarAcorde(espectro, 48000, [60, 64, 67]), []);
});

test("energiaDaNota mede harmônicas presentes e distingue nota ausente", () => {
  const espectro = espectroComNotas([60]);

  const comNota = energiaDaNota(espectro, 48000, 60);
  const semNota = energiaDaNota(espectro, 48000, 64);

  assert.ok(Number.isFinite(comNota));
  assert.ok(comNota > semNota, `esperava ${comNota} > ${semNota}`);
});

test("energiaDaNota devolve null para entrada inválida ou nota fora da faixa", () => {
  assert.equal(energiaDaNota(null, 48000, 60), null);
  assert.equal(energiaDaNota(new Float32Array(8), 48000, 60), null);
  assert.equal(energiaDaNota(espectroComNotas([60]), 48000, Number.NaN), null);
  // Harmônicas todas acima de Nyquist (nota absurdamente aguda).
  assert.equal(energiaDaNota(espectroComNotas([60]), 8000, 120), null);
});

test("detectarAcorde tolera entrada inválida sem lançar", () => {
  assert.deepEqual(detectarAcorde(null, 48000, [60]), []);
  assert.deepEqual(detectarAcorde(new Float32Array(1024), 48000, []), []);
  assert.deepEqual(detectarAcorde(new Float32Array(8), 48000, [60]), []);
});

test("listarMicrofones devolve lista vazia sem API ou com erro", async () => {
  const original = globalThis.navigator;
  Object.defineProperty(globalThis, "navigator", { value: {}, writable: true });
  try {
    assert.deepEqual(await listarMicrofones(), []);
    Object.defineProperty(globalThis, "navigator", {
      value: { mediaDevices: { enumerateDevices: async () => { throw new Error("negado"); } } },
      writable: true,
    });
    assert.deepEqual(await listarMicrofones(), []);
  } finally {
    Object.defineProperty(globalThis, "navigator", { value: original, writable: true });
  }
});
