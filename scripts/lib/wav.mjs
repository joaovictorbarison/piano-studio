/**
 * Leitura, escrita e processamento de WAV (ferramenta de preparação).
 *
 * Este arquivo roda **fora do app**, no script `prepare-drum-samples.mjs`.
 * Ele existe para transformar as amostras originais (WAV ou FLAC convertido)
 * em arquivos pequenos, mono e 44,1 kHz, prontos para carregar no navegador.
 */

const RIFF_HEADER_SIZE = 44;

function readAscii(view, offset, length) {
  let text = "";
  for (let index = 0; index < length; index += 1) {
    text += String.fromCharCode(view.getUint8(offset + index));
  }
  return text;
}

/**
 * Decodifica um WAV PCM 16 bits para amostras mono em [-1, 1].
 *
 * @param {ArrayBuffer|Uint8Array} input
 * @returns {{ sampleRate: number, samples: Float32Array }}
 */
export function decodeWav(input) {
  const bytes = input instanceof Uint8Array ? input : new Uint8Array(input);
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

  if (readAscii(view, 0, 4) !== "RIFF" || readAscii(view, 8, 4) !== "WAVE") {
    throw new Error("O arquivo não é um WAV válido.");
  }

  let offset = 12;
  let sampleRate = 44100;
  let channels = 1;
  let bitsPerSample = 16;
  let dataOffset = -1;
  let dataLength = 0;

  while (offset + 8 <= bytes.byteLength) {
    const chunkId = readAscii(view, offset, 4);
    const chunkSize = view.getUint32(offset + 4, true);
    const body = offset + 8;

    if (chunkId === "fmt ") {
      channels = view.getUint16(body + 2, true);
      sampleRate = view.getUint32(body + 4, true);
      bitsPerSample = view.getUint16(body + 14, true);
    } else if (chunkId === "data") {
      dataOffset = body;
      dataLength = Math.min(chunkSize, bytes.byteLength - body);
    }

    offset = body + chunkSize + (chunkSize % 2);
  }

  if (dataOffset < 0) {
    throw new Error("O WAV não tem bloco de dados.");
  }

  if (bitsPerSample !== 16) {
    throw new Error("Só WAV PCM de 16 bits é aceito.");
  }

  const frameSize = channels * 2;
  const frames = Math.floor(dataLength / frameSize);
  const samples = new Float32Array(frames);

  for (let frame = 0; frame < frames; frame += 1) {
    let sum = 0;

    for (let channel = 0; channel < channels; channel += 1) {
      sum += view.getInt16(dataOffset + frame * frameSize + channel * 2, true);
    }

    samples[frame] = sum / channels / 32768;
  }

  return { sampleRate, samples };
}

/**
 * Codifica amostras mono em um WAV PCM 16 bits.
 *
 * @param {Float32Array} samples
 * @param {number} sampleRate
 * @returns {Uint8Array}
 */
export function encodeWav(samples, sampleRate) {
  const dataLength = samples.length * 2;
  const buffer = new ArrayBuffer(RIFF_HEADER_SIZE + dataLength);
  const view = new DataView(buffer);

  const writeAscii = (offset, text) => {
    for (let index = 0; index < text.length; index += 1) {
      view.setUint8(offset + index, text.charCodeAt(index));
    }
  };

  writeAscii(0, "RIFF");
  view.setUint32(4, 36 + dataLength, true);
  writeAscii(8, "WAVE");
  writeAscii(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeAscii(36, "data");
  view.setUint32(40, dataLength, true);

  for (let index = 0; index < samples.length; index += 1) {
    const clamped = Math.max(-1, Math.min(1, samples[index]));
    view.setInt16(RIFF_HEADER_SIZE + index * 2, Math.round(clamped * 32767), true);
  }

  return new Uint8Array(buffer);
}

/**
 * Remove o silêncio do começo da amostra.
 *
 * @param {Float32Array} samples
 * @param {number} [threshold]
 * @returns {Float32Array}
 */
export function trimLeadingSilence(samples, threshold = 0.002) {
  let start = 0;

  while (start < samples.length && Math.abs(samples[start]) <= threshold) {
    start += 1;
  }

  return samples.slice(start);
}

/**
 * Corta a amostra depois do tempo máximo.
 *
 * @param {Float32Array} samples
 * @param {number} sampleRate
 * @param {number} maxSeconds
 * @returns {Float32Array}
 */
export function limitDuration(samples, sampleRate, maxSeconds) {
  const maxFrames = Math.round(sampleRate * maxSeconds);
  return samples.length > maxFrames ? samples.slice(0, maxFrames) : samples;
}

/**
 * Aplica uma rampa linear de saída para evitar estalo no fim.
 *
 * @param {Float32Array} samples
 * @param {number} sampleRate
 * @param {number} [fadeSeconds]
 * @returns {Float32Array}
 */
export function applyFadeOut(samples, sampleRate, fadeSeconds = 0.01) {
  const output = samples.slice();
  const fadeFrames = Math.min(
    output.length,
    Math.max(1, Math.round(sampleRate * fadeSeconds)),
  );
  const start = output.length - fadeFrames;

  for (let index = start; index < output.length; index += 1) {
    const factor = (output.length - 1 - index) / fadeFrames;
    output[index] *= factor;
  }

  return output;
}

/**
 * Aplica ganho e mantém as amostras dentro de [-1, 1].
 *
 * @param {Float32Array} samples
 * @param {number} gain
 * @returns {Float32Array}
 */
export function applyGain(samples, gain) {
  const output = new Float32Array(samples.length);

  for (let index = 0; index < samples.length; index += 1) {
    output[index] = Math.max(-1, Math.min(1, samples[index] * gain));
  }

  return output;
}
