/**
 * Detecção de partitura via microfone (Web Audio API).
 *
 * Capta áudio do microfone do aparelho, detecta a frequência dominante e
 * converte para número MIDI, repassando para `transportRef.current?.pressMidi`
 * (mesmo caminho do teclado virtual e do teclado MIDI USB).
 *
 * Regras de segurança:
 * - Nunca lança: sem microfone, permissão negada ou falha de áudio =>
 *   silenciosamente nada acontece.
 * - Devido ao navegador, o áudio só começa após um gesto do usuário (clique).
 * - **Evita eco/feedback**: enquanto o app está tocando uma nota, a detecção
 *   fica em pausa, evitando que o próprio som do alto-falante seja captado pelo
 *   microfone e interpretado como uma nova nota.
 * - **Limite de amplitude (RMS)**: sons muito fracos (ruído ambiente) são
 *   ignorados; só notas com volume suficiente disparam detecção.
 * - **Limite de correlação**: apenas notas com boa correlação de autocorrelação
 *   são aceitas; ruído aleatório não dispara notas falsas.
 * - **Debounce entre notas**: após detectar uma nota, ignora novas detecções
 *   por um curto período, evitando múltiplos disparos de uma mesma nota.
 *
 * Diagnóstico: abra o console do navegador (F12) e veja mensagens
 * com o prefixo "[MICROPHONE]" para debugar problemas de detecção.
 */

const NOTE_A4_FREQ = 440;
const NOTE_A4_MIDI = 69;

/** Frequência mínima considerada (aproximadamente A0 = 27.5 Hz). */
const FREQ_MIN = 50;
/** Frequência máxima considerada (aproximadamente C8 = 4186 Hz). */
const FREQ_MAX = 5000;

/** Limite de amplitude RMS: abaixo disso é considerado silêncio/ruído. */
const AMPLITUDE_THRESHOLD = 0.015;

/** Limite de correlação: abaixo disso o sinal não é considerado uma nota. */
const CORRELATION_THRESHOLD = 0.25;

/** Tempo mínimo entre detecções consecutivas (ms), para evitar disparos duplos. */
const MIN_NOTE_INTERVAL_MS = 200;

/** Tempo de bloqueio da detecção após o app tocar uma nota (ms), para evitar
 * eco do próprio alto-falante ser capturado pelo microfone. */
const MUTE_AFTER_PLAY_MS = 250;

const noteTimes = new Map();
let mutedUntil = 0;

/**
 * Desativa a detecção por um tempo (ms), evitando que o áudio do próprio
 * app seja captado pelo microfone e interpretado como uma nova nota.
 *
 * @param {number} ms Milissegundos para manter a detecção desativada.
 */
export function muteMicrophoneDetection(ms = MUTE_AFTER_PLAY_MS) {
  mutedUntil = performance.now() + ms;
}

/**
 * Retorna verdadeiro se a detecção está atualmente muda por causa de
 * reprodução própria do app.
 *
 * @returns {boolean}
 */
export function isMicrophoneMuted() {
  return performance.now() < mutedUntil;
}

/**
 * Confirma se o navegador tem API de captura de áudio.
 *
 * @returns {boolean}
 */
export function supportsMicrophoneInput() {
  return (
    typeof navigator === "object" &&
    typeof navigator.mediaDevices?.getUserMedia === "function"
  );
}

/**
 * Conecta ao microfone e inicia a detecção de pitch.
 *
 * @param {{ onNote?: (payload: { midi: number, velocity: number }) => void }}
 *   [options]
 * @returns {Promise<(() => void) | null>} Função de desligamento, ou `null` se
 *   não foi possível iniciar.
 */
export async function connectMicrophone({ onNote = null } = {}) {
  if (!supportsMicrophoneInput()) return null;

  let stream;
  let ctx;

  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  } catch {
    return null;
  }

  try {
    const AudioContextClass =
      window.AudioContext || window.webkitAudioContext;
    ctx = new AudioContextClass();

    // Resumir o contexto de áudio (necessário após interação do usuário)
    if (ctx.state === 'suspended') {
      await ctx.resume();
    }
  } catch {
    stream.getTracks().forEach((t) => t.stop());
    return null;
  }

  const analyser = ctx.createAnalyser();
  analyser.fftSize = 2048;

  const source = ctx.createMediaStreamSource(stream);
  source.connect(analyser);

  let running = true;

  function detectPitch() {
    const buffer = new Float32Array(analyser.fftSize);
    analyser.getFloatTimeDomainData(buffer);

    // --- 1. Verificar amplitude (RMS) ---
    let sumSquares = 0;
    let maxAbs = 0;
    for (let i = 0; i < buffer.length; i += 1) {
      sumSquares += buffer[i] * buffer[i];
      if (Math.abs(buffer[i]) > maxAbs) maxAbs = Math.abs(buffer[i]);
    }
    const rms = Math.sqrt(sumSquares / buffer.length);
    if (rms < AMPLITUDE_THRESHOLD) return null; // muito fraco: silêncio ou ruído

    // --- 2. Autocorrelação para encontrar a frequência dominante ---
    const sampleRate = ctx.sampleRate;
    let bestOffset = -1;
    let bestCorr = 0;

    const minOffset = Math.floor(sampleRate / FREQ_MAX);
    const maxOffset = Math.floor(sampleRate / FREQ_MIN);

    // Normalizar o buffer para evitar overflow na autocorrelação
    const bufferNorm = new Float32Array(buffer.length);
    for (let i = 0; i < buffer.length; i += 1) {
      bufferNorm[i] = buffer[i] / maxAbs;
    }

    for (let offset = minOffset; offset <= maxOffset; offset += 1) {
      let corr = 0;
      for (let i = 0; i < buffer.length - offset; i += 1) {
        corr += bufferNorm[i] * bufferNorm[i + offset];
      }
      corr /= buffer.length - offset; // normalizar pelo comprimento
      if (corr > bestCorr) {
        bestCorr = corr;
        bestOffset = offset;
      }
    }

    // Se a correlação máxima é muito baixa, o sinal não é uma nota clara.
    if (bestOffset <= 0 || bestCorr < CORRELATION_THRESHOLD) return null;

    const freq = sampleRate / bestOffset;

    // --- 3. Debounce entre notas ---
    const now = performance.now();
    const lastTime = noteTimes.get(freq) || 0;
    if (now - lastTime < MIN_NOTE_INTERVAL_MS) return null;
    noteTimes.set(freq, now);

    return freq;
  }

  function loop() {
    if (!running) return;
    // Se o app está tocando (p.ex. nota do teclado virtual), pausa a detecção
    // para evitar eco do próprio alto-falante.
    if (isMicrophoneMuted()) {
      requestAnimationFrame(loop);
      return;
    }
    const freq = detectPitch();
    if (freq) {
      const midi = frequenciaParaMidi(freq);
      onNote?.({ midi, velocity: 0.7 });
    }
    requestAnimationFrame(loop);
  }

  loop();

  return () => {
    running = false;
    source.disconnect();
    stream.getTracks().forEach((t) => t.stop());
    ctx.close();
  };
}

/**
 * Converte frequência (Hz) para número MIDI (A4 = 440 Hz = MIDI 69).
 *
 * @param {number} frequencia
 * @returns {number}
 */
export function frequenciaParaMidi(frequencia) {
  return Math.round(12 * Math.log2(frequencia / NOTE_A4_FREQ) + NOTE_A4_MIDI);
}
