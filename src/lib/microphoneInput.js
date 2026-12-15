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
 * - **Algoritmo YIN**: a detecção usa a diferença normalizada acumulada do
 *   YIN (o padrão para pitch monofônico), menos sujeita a erro de oitava do
 *   que a autocorrelação crua.
 * - **Evita eco/feedback**: enquanto o app está tocando uma nota, a detecção
 *   fica em pausa, evitando que o próprio som do alto-falante seja captado pelo
 *   microfone e interpretado como uma nova nota.
 * - **Limite de amplitude (RMS)**: sons muito fracos (ruído ambiente) são
 *   ignorados.
 * - **Votação entre quadros**: só dispara uma nota que aparece em vários
 *   quadros próximos, com nova repetição da mesma nota controlada por debounce.
 *
 * Diagnóstico: no console do navegador, rode `window.__MIC_DEBUG = true` e
 * veja as mensagens com o prefixo "[MICROPHONE]" (microfone escolhido, RMS,
 * confiança do YIN, frequência e MIDI).
 */

const NOTE_A4_FREQ = 440;
const NOTE_A4_MIDI = 69;

/** Frequência mínima considerada (aproximadamente A1 = 55 Hz). */
const FREQ_MIN = 55;
/** Frequência máxima considerada (aproximadamente C8 = 4186 Hz). */
const FREQ_MAX = 4200;

/** Limite de amplitude RMS: abaixo disso é considerado silêncio/ruído. */
const AMPLITUDE_THRESHOLD = 0.005;

/** Limiar do YIN: o primeiro vale abaixo dele é o período da nota. */
const YIN_THRESHOLD = 0.15;

/** Limiar de aceitação quando nenhum vale passa do limiar principal. */
const YIN_FALLBACK_THRESHOLD = 0.35;

/** Quantos quadros recentes entram na votação de estabilidade. */
const HISTORY_SIZE = 6;

/** Votos mínimos para disparar uma nota. */
const VOTOS_MINIMOS = 3;

/** Tempo mínimo (ms) para repetir a MESMA nota. */
const RETRIGGER_MS = 600;

/** Intervalo mínimo (ms) entre análises (poupa CPU em celular). */
const ANALYSIS_INTERVAL_MS = 40;

/** Tempo de bloqueio da detecção após o app tocar uma nota (ms). */
const MUTE_AFTER_PLAY_MS = 250;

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
 * Converte frequência (Hz) para número MIDI (A4 = 440 Hz = MIDI 69).
 *
 * @param {number} frequencia
 * @returns {number}
 */
export function frequenciaParaMidi(frequencia) {
  return Math.round(12 * Math.log2(frequencia / NOTE_A4_FREQ) + NOTE_A4_MIDI);
}

/**
 * Analisa um quadro de áudio pelo método YIN, devolvendo também diagnóstico.
 *
 * Passos: (1) portão de silêncio pelo RMS; (2) função de diferença;
 * (3) diferença média normalizada acumulada; (4) primeiro vale abaixo do
 * limiar; (5) interpolação parabólica do vale.
 *
 * `rms` é sempre medido (mesmo abaixo do portão) e `confianca` é
 * `1 - d'(tau)` no vale escolhido (0..1; maior = mais parecido com uma nota).
 *
 * @param {Float32Array|null} buffer Amostras no domínio do tempo (-1..1).
 * @param {number} sampleRate Taxa de amostragem (Hz).
 * @returns {{ rms: number, frequencia: number|null, confianca: number }}
 */
export function analisarQuadro(buffer, sampleRate) {
  const semNota = (rms = 0, confianca = 0) => ({ rms, frequencia: null, confianca });

  const taxa = Number(sampleRate);
  if (!buffer || typeof buffer.length !== "number") return semNota();
  if (!Number.isFinite(taxa) || taxa <= 0) return semNota();

  const n = buffer.length;
  if (n < 64) return semNota();

  // (1) Portão de silêncio: quadro vazio ou quase mudo não é nota.
  let somaQuadrados = 0;
  for (let i = 0; i < n; i += 1) {
    const amostra = Number(buffer[i]);
    if (!Number.isFinite(amostra)) return semNota();
    somaQuadrados += amostra * amostra;
  }
  const rms = Math.sqrt(somaQuadrados / n);
  if (rms < AMPLITUDE_THRESHOLD) return semNota(rms);

  const minTau = Math.max(2, Math.floor(taxa / FREQ_MAX));
  const maxTau = Math.min(Math.floor(taxa / FREQ_MIN), Math.floor(n / 2));
  if (maxTau <= minTau) return semNota(rms);

  // (2) Função de diferença: d(tau) = soma (x[j] - x[j+tau])^2.
  const diferenca = new Float64Array(maxTau + 1);
  for (let tau = 1; tau <= maxTau; tau += 1) {
    let soma = 0;
    for (let j = 0; j < n - tau; j += 1) {
      const delta = buffer[j] - buffer[j + tau];
      soma += delta * delta;
    }
    diferenca[tau] = soma;
  }

  // (3) Diferença média normalizada acumulada: d'(tau).
  const normalizada = new Float64Array(maxTau + 1);
  normalizada[0] = 1;
  let acumulado = 0;
  for (let tau = 1; tau <= maxTau; tau += 1) {
    acumulado += diferenca[tau];
    normalizada[tau] = acumulado === 0 ? 1 : (diferenca[tau] * tau) / acumulado;
  }

  // (4) Primeiro vale abaixo do limiar.
  let tauEstimado = -1;
  for (let tau = minTau; tau <= maxTau; tau += 1) {
    if (normalizada[tau] < YIN_THRESHOLD) {
      while (tau + 1 <= maxTau && normalizada[tau + 1] < normalizada[tau]) tau += 1;
      tauEstimado = tau;
      break;
    }
  }

  if (tauEstimado === -1) {
    // Nenhum vale claro: aceita o mínimo global só se ele for bom o bastante;
    // senão, é ruído.
    let melhor = Infinity;
    for (let tau = minTau; tau <= maxTau; tau += 1) {
      if (normalizada[tau] < melhor) {
        melhor = normalizada[tau];
        tauEstimado = tau;
      }
    }
    if (tauEstimado === -1 || melhor > YIN_FALLBACK_THRESHOLD) {
      return semNota(rms, Math.max(0, 1 - melhor));
    }
  }

  const confianca = Math.min(1, Math.max(0, 1 - normalizada[tauEstimado]));

  // (5) Interpolação parabólica em torno do vale.
  const x0 = tauEstimado > 1 ? normalizada[tauEstimado - 1] : normalizada[tauEstimado];
  const x1 = normalizada[tauEstimado];
  const x2 =
    tauEstimado + 1 <= maxTau ? normalizada[tauEstimado + 1] : normalizada[tauEstimado];
  let tauFinal = tauEstimado;
  const denominador = 2 * x1 - x0 - x2;
  if (denominador !== 0) {
    tauFinal = tauEstimado + (x2 - x0) / (2 * denominador);
  }

  if (!(tauFinal > 0)) return semNota(rms, confianca);

  const frequencia = taxa / tauFinal;

  if (frequencia < FREQ_MIN / 2 || frequencia > FREQ_MAX * 2) {
    return semNota(rms, confianca);
  }

  return { rms, frequencia, confianca };
}

/**
 * Detecta a frequência fundamental de um quadro de áudio pelo método YIN.
 *
 * @param {Float32Array|null} buffer Amostras no domínio do tempo (-1..1).
 * @param {number} sampleRate Taxa de amostragem (Hz).
 * @returns {number|null} Frequência em Hz, ou `null` se não há nota clara.
 */
export function detectarFrequencia(buffer, sampleRate) {
  return analisarQuadro(buffer, sampleRate).frequencia;
}

/**
 * Restrições de áudio para o `getUserMedia`.
 *
 * Desliga o processamento do navegador (ele distorce a altura e o timbre do
 * piano: a supressão de ruído corta harmônicos, o AGC muda a dinâmica). Com
 * `deviceId`, pede exatamente aquele microfone; sem ele, o padrão do sistema.
 *
 * @param {string|null|undefined} [deviceId]
 * @returns {{ audio: MediaTrackConstraints }}
 */
export function restricoesDeMicrofone(deviceId) {
  const id = typeof deviceId === "string" ? deviceId.trim() : "";

  return {
    audio: {
      echoCancellation: false,
      noiseSuppression: false,
      autoGainControl: false,
      ...(id ? { deviceId: { exact: id } } : {}),
    },
  };
}

/**
 * Lista os microfones de entrada disponíveis.
 *
 * Rótulos só vêm preenchidos depois de o usuário autorizar o microfone;
 * antes disso, o item aparece como "Microfone N".
 *
 * @returns {Promise<Array<{ id: string, label: string }>>}
 */
export async function listarMicrofones() {
  if (
    typeof navigator !== "object" ||
    typeof navigator.mediaDevices?.enumerateDevices !== "function"
  ) {
    return [];
  }

  try {
    const dispositivos = await navigator.mediaDevices.enumerateDevices();

    return (Array.isArray(dispositivos) ? dispositivos : [])
      .filter((d) => d?.kind === "audioinput" && d.deviceId)
      .map((d, indice) => ({
        id: d.deviceId,
        label: d.label || `Microfone ${indice + 1}`,
      }));
  } catch {
    return [];
  }
}

/**
 * Conecta ao microfone e inicia a detecção de pitch.
 *
 * @param {{
 *   onNote?: (payload: { midi: number, velocity: number }) => void,
 *   deviceId?: string,
 * }} [options] `deviceId` escolhe o microfone de entrada.
 * @returns {Promise<(() => void) | null>} Função de desligamento, ou `null` se
 *   não foi possível iniciar.
 */
export async function connectMicrophone({ onNote = null, deviceId = "" } = {}) {
  if (!supportsMicrophoneInput()) return null;

  let stream;
  let ctx;

  try {
    stream = await navigator.mediaDevices.getUserMedia(
      restricoesDeMicrofone(deviceId),
    );
  } catch {
    // Dispositivo escolhido indisponível: tenta o microfone padrão.
    try {
      stream = await navigator.mediaDevices.getUserMedia(
        restricoesDeMicrofone(),
      );
    } catch {
      return null;
    }
  }

  try {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    ctx = new AudioContextClass();

    // O contexto nasce suspenso em muitos navegadores; retomá-lo é preciso.
    if (ctx.state === "suspended") {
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

  // Alguns navegadores só processam nós ligados ao destino. Um ganho mudo
  // mantém o grafo "puxado" sem devolver o microfone para o alto-falante.
  const mudo = ctx.createGain();
  mudo.gain.value = 0;
  analyser.connect(mudo);
  mudo.connect(ctx.destination);

  let running = true;
  let ultimaAnalise = 0;
  /** Últimos MIDI detectados (null = quadro sem nota), para votação. */
  const historico = [];
  let ultimaNotaDisparada = null;
  let ultimaDisparadaEm = 0;

  const debug = (...args) => {
    if (globalThis.__MIC_DEBUG) console.debug("[MICROPHONE]", ...args);
  };

  const trilha = stream.getAudioTracks?.()[0] ?? null;
  debug(
    "microfone:",
    trilha?.label || "(sem nome)",
    "| sampleRate:",
    ctx.sampleRate,
    "| state:",
    ctx.state,
  );

  const amostras = new Float32Array(analyser.fftSize);

  function analisar(agora) {
    analyser.getFloatTimeDomainData(amostras);

    const diagnostico = analisarQuadro(amostras, ctx.sampleRate);
    const midi =
      diagnostico.frequencia === null
        ? null
        : frequenciaParaMidi(diagnostico.frequencia);

    debug(
      `rms=${diagnostico.rms.toFixed(4)}`,
      `conf=${diagnostico.confianca.toFixed(2)}`,
      `freq=${diagnostico.frequencia === null ? "-" : diagnostico.frequencia.toFixed(1)}`,
      `midi=${midi ?? "-"}`,
    );

    // Votação entre quadros: uma nota intermitente ainda dispara se aparecer
    // o suficiente vezes na janela recente.
    historico.push(midi);
    if (historico.length > HISTORY_SIZE) historico.shift();

    if (midi === null) return;

    const votos = historico.filter((m) => m === midi).length;
    if (votos < VOTOS_MINIMOS) return;

    const repetindoMesma =
      midi === ultimaNotaDisparada && agora - ultimaDisparadaEm < RETRIGGER_MS;
    if (repetindoMesma) return;

    ultimaNotaDisparada = midi;
    ultimaDisparadaEm = agora;
    onNote?.({ midi, velocity: 0.7 });
  }

  function loop(timestamp) {
    if (!running) return;

    const agora = Number.isFinite(timestamp) ? timestamp : performance.now();

    // Pausa a detecção enquanto o próprio app está tocando (anti-eco).
    if (isMicrophoneMuted()) {
      requestAnimationFrame(loop);
      return;
    }

    // Analisa no máximo a cada ANALYSIS_INTERVAL_MS (poupa CPU).
    if (agora - ultimaAnalise >= ANALYSIS_INTERVAL_MS) {
      ultimaAnalise = agora;
      try {
        analisar(agora);
      } catch (erro) {
        debug("erro na análise:", erro instanceof Error ? erro.message : String(erro));
      }
    }

    requestAnimationFrame(loop);
  }

  requestAnimationFrame(loop);

  return () => {
    running = false;
    try {
      source.disconnect();
      analyser.disconnect();
      mudo.disconnect();
    } catch {
      // Nós já desconectados: nada a fazer.
    }
    stream.getTracks().forEach((t) => t.stop());
    ctx.close().catch(() => {});
  };
}
