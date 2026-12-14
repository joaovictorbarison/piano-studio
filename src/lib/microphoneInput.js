/**
 * Detecção de partitura via microfone (Web Audio API).
 *
 * Capta áudio do microfone do aparelho, detecta a frequência dominante e
 * converte para número MIDI, repassando para `transportRef.current?.pressMidi`
 * (mesmo caminho do teclado virtual e do teclado MIDI USB).
 *
 * Regras:
 * - Nunca lança: sem microfone, permissão negada ou falha de áudio =>
 *   silenciosamente nada acontece.
 * - Devido ao navegador, o áudio só começa após um gesto do usuário (clique).
 */

const NOTE_A4_FREQ = 440;
const NOTE_A4_MIDI = 69;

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

    // Autocorrelação simples para encontrar a frequência dominante.
    const sampleRate = ctx.sampleRate;
    let bestOffset = -1;
    let bestCorr = 0;

    // Procura offsets correspondentes a frequências entre ~50 Hz e ~2000 Hz.
    const minOffset = Math.floor(sampleRate / 2000);
    const maxOffset = Math.floor(sampleRate / 50);

    for (let offset = minOffset; offset <= maxOffset; offset += 1) {
      let corr = 0;
      for (let i = 0; i < analyser.fftSize - offset; i += 1) {
        corr += buffer[i] * buffer[i + offset];
      }
      if (corr > bestCorr) {
        bestCorr = corr;
        bestOffset = offset;
      }
    }

    if (bestOffset <= 0 || bestCorr <= 0) return null;
    return sampleRate / bestOffset;
  }

  function loop() {
    if (!running) return;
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
