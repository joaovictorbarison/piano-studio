/**
 * Player de piano: carrega e toca as amostras reais de piano (motor de
 * partitura — Lote 1).
 *
 * Por que um player **e** um sintetizador?
 * Porque a amostra real é o melhor som, mas ela não pode ser a única fonte:
 * um arquivo que falta, uma rede que falha, uma nota fora da faixa
 * amostrada deixariam o aluno **sem som nenhum**. A regra deste módulo é
 * simples: *o aluno sempre ouve alguma coisa*.
 *
 * - Nota dentro de A0–C8 (21–108) **e** amostra em cache → toca a amostra.
 * - Nota dentro da faixa, mas **sem** amostra (arquivo ausente, rede ou
 *   decodificação falhou) → toca o sintetizador.
 * - Nota **fora** da faixa → toca o sintetizador, **sem** tocar a rede.
 *
 * Uma falha passageira (a rede caiu, o áudio veio corrompido) não fica
 * guardada: da próxima vez que a nota toca, a amostra é buscada de novo. Só
 * a ausência confirmada (o servidor respondeu que o arquivo não existe) é
 * lembrada, para não repetir a mesma busca a cada repetição da nota.
 *
 * Nenhum desses caminhos lança: um player que derruba o app é pior do que
 * um player sem som.
 *
 * As amostras ficam em `public/audio/piano/<nota>_v<camada>.wav` e são
 * preparadas pelo `scripts/prepare-piano-samples.mjs` (o banco CC0 de piano
 * chega no Lote 2). Até lá, este módulo funciona só com o sintetizador.
 */

import { getAudioContext } from "./audioContext.js";
import { clampGain, getPianoOutput, parseFiniteNumber } from "./pianoOutput.js";
import { isMidiInPianoRange, playSynthNote } from "./pianoSynth.js";

/** Pasta (dentro de `public/`) onde ficam as amostras de piano. */
export const PIANO_SAMPLE_BASE = "/audio/piano";

/** Nomes das notas, em ordem de semitons a partir do Dó. */
const NOTE_NAMES = [
  "C",
  "C#",
  "D",
  "D#",
  "E",
  "F",
  "F#",
  "G",
  "G#",
  "A",
  "A#",
  "B",
];

/** Velocidade que separa a camada suave da camada forte. */
const LAYER_THRESHOLD = 0.55;

/**
 * Velocidade usada quando o chamador não informa nenhuma (ou informa um
 * valor inválido). Conservadora, para não estourar.
 */
const DEFAULT_VELOCITY = 0.75;

/**
 * Cache em memória: altura → camada → amostra.
 *
 * A entrada de uma camada vale:
 * - `AudioBuffer`: a amostra está pronta;
 * - `null`: o servidor respondeu e o arquivo **não existe** (404). A ausência
 *   é confirmada e **não vale tentar de novo** nesta sessão;
 * - a camada ausente do mapa: nunca tentamos — ou a última tentativa falhou
 *   de um jeito transitório (rede caiu, áudio corrompido) e a próxima
 *   tentativa é feita de novo.
 */
const sampleCache = new Map();

/**
 * Escreve o nome da nota e a oitava.
 *
 * @param {number} midi Altura MIDI.
 * @returns {string} Por exemplo: `"C4"`, `"F#3"`, `"A#4"`.
 */
export function noteName(midi) {
  const indice = ((midi % 12) + 12) % 12;
  const oitava = Math.floor(midi / 12) - 1;

  return `${NOTE_NAMES[indice]}${oitava}`;
}

/**
 * Escolhe a camada da amostra pela velocidade do toque.
 *
 * A camada 1 é a gravação suave, a camada 2 é a forte.
 *
 * @param {number} velocity Velocidade do toque (0 a 1).
 * @returns {number} 1 (suave) ou 2 (forte).
 */
export function pickPianoLayer(velocity) {
  return velocity < LAYER_THRESHOLD ? 1 : 2;
}

/**
 * Monta o endereço de uma amostra.
 *
 * @param {number} midi Altura MIDI.
 * @param {number} layer Camada (1 = suave, 2 = forte).
 * @returns {string} Por exemplo: `"/audio/piano/C4_v2.wav"`.
 */
export function getPianoSampleUrl(midi, layer) {
  return `${PIANO_SAMPLE_BASE}/${noteName(midi)}_v${layer}.wav`;
}

/**
 * `true` quando a altura está na faixa amostrada do piano (A0 a C8).
 *
 * É só uma faixa: a função **não** consulta a rede e **não** garante que o
 * arquivo existe. Ela serve para decidir se vale a pena buscar a amostra
 * ou se o sintetizador tem de assumir.
 *
 * @param {number} midi Altura MIDI.
 * @returns {boolean}
 */
export function hasPianoSample(midi) {
  return isMidiInPianoRange(midi);
}

/**
 * Esquece as amostras carregadas (útil em testes e ao trocar de contexto).
 *
 * @returns {void}
 */
export function clearPianoCache() {
  sampleCache.clear();
}

/**
 * Devolve a entrada de cache de uma camada.
 *
 * @param {number} midi
 * @param {number} layer
 * @returns {AudioBuffer|null|undefined} `undefined` = nunca tentamos (ou a
 *   última tentativa falhou de um jeito passageiro), `null` = ausência
 *   confirmada, `AudioBuffer` = pronta.
 */
function cacheEntry(midi, layer) {
  const porCamada = sampleCache.get(midi);

  if (!porCamada) return undefined;

  return porCamada.get(layer);
}

/**
 * Guarda uma entrada de cache para uma camada.
 *
 * @param {number} midi
 * @param {number} layer
 * @param {AudioBuffer|null} buffer A amostra ou `null` (ausência confirmada).
 * @returns {void}
 */
function setCacheEntry(midi, layer, buffer) {
  let porCamada = sampleCache.get(midi);

  if (!porCamada) {
    porCamada = new Map();
    sampleCache.set(midi, porCamada);
  }

  porCamada.set(layer, buffer);
}

function decodeAudio(context, arrayBuffer) {
  return new Promise((resolve, reject) => {
    const maybePromise = context.decodeAudioData(arrayBuffer, resolve, reject);

    if (maybePromise && typeof maybePromise.then === "function") {
      maybePromise.then(resolve, reject);
    }
  });
}

/**
 * Busca e decodifica a amostra de uma nota, com cache em memória.
 *
 * A função **nunca lança**: quando não consegue a amostra, devolve `null`.
 * Uma nota fora da faixa do piano nem chega a tocar a rede — não há arquivo
 * para ela, e a busca seria puro desperdício.
 *
 * Só a **ausência confirmada** (o servidor respondeu que o arquivo não
 * existe) fica guardada no cache. Uma falha de rede ou um áudio que não
 * pôde ser decodificado são passageiros: a entrada fica vazia e a próxima
 * reprodução da nota tenta de novo.
 *
 * @param {number} midi Altura MIDI.
 * @param {number} [layer] Camada (1 = suave, 2 = forte). Padrão: 2, a camada
 *   forte — a velocidade padrão do player (0,75) cai na camada 2.
 * @returns {Promise<AudioBuffer|null>} A amostra ou `null`.
 */
export async function loadPianoNote(midi, layer = pickPianoLayer(DEFAULT_VELOCITY)) {
  if (!hasPianoSample(midi)) return null;

  const jaSabido = cacheEntry(midi, layer);

  if (jaSabido !== undefined) return jaSabido;

  try {
    const context = getAudioContext();

    if (!context) return null;

    const url = getPianoSampleUrl(midi, layer);
    const response = await fetch(url);

    if (!response.ok) {
      // O servidor respondeu: o arquivo não existe. A ausência é real e
      // guardar evita repetir a mesma busca a cada repetição da nota.
      setCacheEntry(midi, layer, null);

      return null;
    }

    const data = await response.arrayBuffer();
    const buffer = await decodeAudio(context, data);

    setCacheEntry(midi, layer, buffer);

    return buffer;
  } catch {
    // A rede falhou ou o áudio não pôde ser decodificado: é passageiro.
    // Não guardamos nada no cache, para que a próxima reprodução da nota
    // tente a busca de novo.
    return null;
  }
}

/**
 * Agenda uma amostra no contexto de áudio compartilhado, pela saída do
 * piano sem estouro (`pianoOutput`).
 *
 * @param {AudioBuffer} buffer A amostra pronta.
 * @param {number} velocity Velocidade do toque; normalizada em [0,1]
 *   (inválida volta ao padrão, nunca `NaN`, nunca estoura).
 * @param {number} when Atraso, em segundos, a partir de agora.
 * @param {number} [masterVolume=1] Escala master da amostra (ex.: volume
 *   do piano); o resultado é clampado em [0,1].
 * @returns {void}
 */
export function scheduleSample(buffer, velocity, when, masterVolume = 1) {
  const context = getAudioContext();

  if (!context) return;

  const fonte = context.createBufferSource();

  fonte.buffer = buffer;

  // A dinâmica vem da camada escolhida (suave ou forte); o volume da nota
  // é `clamp(velocity * masterVolume, 0, 1)`, clampado **uma vez no
  // resultado**: `velocity` normalizada [0,1] × `masterVolume` clampado
  // [0,1] → clamp(...,0,1). Velocidade/master inválidos → padrão seguro
  // (nunca `0` acidental, nunca `NaN`). O volume do usuário entra uma vez
  // no `masterGain` da saída do piano (`pianoOutput`); aqui não se duplica.
  const ganho = context.createGain();

  ganho.gain.value = clampGain(normalizeVelocity(velocity) * normalizeMaster(masterVolume));

  fonte.connect(ganho);
  // Nunca direto em `context.destination`: input → compressor → master → destination.
  ganho.connect(getPianoOutput(context) ?? context.destination);
  fonte.start(context.currentTime + when);
}

/** Velocidade normalizada em [0,1]; inválida volta ao padrão (nunca `NaN`, nunca `0` acidental). */
function normalizeVelocity(velocity) {
  const numeric = parseFiniteNumber(velocity);

  if (numeric === null) return DEFAULT_VELOCITY;

  return Math.min(1, Math.max(0, numeric));
}

/** `masterVolume` clampado em [0,1]; inválido → 1 (sem efeito, nunca `0` acidental). */
function normalizeMaster(masterVolume) {
  const numeric = parseFiniteNumber(masterVolume);

  if (numeric === null) return 1;

  return Math.min(1, Math.max(0, numeric));
}

/**
 * Toca a nota no sintetizador, sem nunca derrubar o app.
 *
 * @param {number} midi
 * @param {number} velocity
 * @param {number} when
 * @returns {void}
 */
function playFallback(midi, velocity, when) {
  try {
    playSynthNote(midi, { velocity, when });
  } catch {
    // Sem Web Audio (ou com o contexto fechado) não há som: e tudo bem.
  }
}

/**
 * Busca a amostra em segundo plano, para as próximas notas.
 *
 * @param {number} midi
 * @param {number} layer
 * @returns {void}
 */
function warmCache(midi, layer) {
  // `loadPianoNote` já resolve `null` quando falha; o `catch` é só a rede
  // de segurança para o caso de algo inesperado.
  loadPianoNote(midi, layer).catch(() => undefined);
}

/**
 * Toca uma nota de piano.
 *
 * A amostra real é a primeira escolha; o sintetizador é a rede de segurança.
 * Quando a amostra ainda não está em cache (primeira vez da nota, ou
 * arquivo que não existe), o sintetizador toca **agora** — o aluno não
 * espera a rede para ouvir a nota — e a amostra é buscada em segundo plano
 * para as próximas vezes.
 *
 * @param {number} midi Altura MIDI.
 * @param {{ velocity?: number, when?: number }} [options]
 * @param {number} [options.velocity] Volume da nota (0 a 1).
 * @param {number} [options.when] Atraso, em segundos, a partir de agora.
 * @returns {void}
 */
export function playPianoNote(midi, { velocity = DEFAULT_VELOCITY, when = 0 } = {}) {
  // Velocidade normalizada [0,1]; inválida volta ao padrão (nunca silencia total).
  const velocidade = normalizeVelocity(velocity);

  if (!hasPianoSample(midi)) {
    // Fora da faixa do piano: sintetizador, sem tocar a rede.
    playFallback(midi, velocidade, when);
    return;
  }

  const layer = pickPianoLayer(velocidade);
  const entrada = cacheEntry(midi, layer);

  if (entrada) {
    try {
      scheduleSample(entrada, velocidade, when);
      return;
    } catch {
      // A agendação falhou: o sintetizador assume.
    }
  }

  playFallback(midi, velocidade, when);

  if (entrada === undefined) {
    // Nunca tentamos esta camada: vale buscar em segundo plano.
    warmCache(midi, layer);
  }
}
