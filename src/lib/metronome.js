/**
 * Metrônomo (tarefa F1-18).
 *
 * Por que não usar apenas `setInterval` para tocar os cliques?
 * Porque `setInterval` não é preciso: o navegador pode atrasar ou agrupar
 * chamadas, e o andamento "balança". A solução usada por metrônomos na web é
 * separar duas coisas:
 *
 * 1. um relógio de agendamento (roda a cada 25 ms);
 * 2. o relógio de áudio do navegador (`AudioContext.currentTime`), que agenda
 *    cada clique com alguns milissegundos de antecedência.
 *
 * Assim o som é marcado no tempo exato do áudio, mesmo que o JavaScript atrase.
 * Conceito: "lookahead scheduling" (agendamento com antecedência).
 *
 * A Web Audio API é nativa do navegador — não precisa de arquivo de som nem
 * de internet.
 */

import { resumeAudioContext } from "./audioContext.js";

export const MIN_BPM = 40;
export const MAX_BPM = 220;
export const DEFAULT_BPM = 80;

/** Compassos disponíveis nesta versão. */
export const TIME_SIGNATURES = [
  { id: "2/4", beatsPerBar: 2 },
  { id: "3/4", beatsPerBar: 3 },
  { id: "4/4", beatsPerBar: 4 },
];

export const DEFAULT_TIME_SIGNATURE = "4/4";

/** Quanto tempo antes do som o agendador "enxerga" (em segundos). */
const SCHEDULE_AHEAD_SECONDS = 0.1;

/** De quanto em quanto tempo o agendador acorda (em milissegundos). */
const LOOKAHEAD_MS = 25;

/**
 * Mantém o BPM dentro dos limites e sem casas decimais.
 *
 * @param {number|string} value
 * @returns {number}
 */
export function clampBpm(value) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return DEFAULT_BPM;

  return Math.min(MAX_BPM, Math.max(MIN_BPM, Math.round(numeric)));
}

/**
 * Volume entre 0 (mudo) e 1 (máximo).
 *
 * @param {number|string} value
 * @returns {number}
 */
export function clampVolume(value) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return 0.8;

  return Math.min(1, Math.max(0, numeric));
}

/**
 * Decide o próximo volume ao tocar no botão de mudo.
 *
 * Se houver som, silencia (0). Se estiver mudo, volta ao último volume
 * audível — ou 80% quando não existe memória válida.
 *
 * @param {number} currentVolume
 * @param {number} [lastAudibleVolume=0.8]
 * @returns {number}
 */
export function getNextVolume(currentVolume, lastAudibleVolume = 0.8) {
  const current = clampVolume(currentVolume);
  if (current > 0) return 0;

  const restored = clampVolume(lastAudibleVolume);
  return restored > 0 ? restored : 0.8;
}

/**
 * Quantos tempos tem o compasso escolhido.
 *
 * @param {string} signatureId
 * @returns {number}
 */
export function getBeatsPerBar(signatureId) {
  return (
    TIME_SIGNATURES.find((entry) => entry.id === signatureId)?.beatsPerBar ?? 4
  );
}

/**
 * Duração de um tempo em segundos.
 *
 * 60 BPM = 60 batidas por minuto = 1 batida por segundo.
 *
 * @param {number} bpm
 * @returns {number}
 */
export function secondsPerBeat(bpm) {
  return 60 / clampBpm(bpm);
}

/** Tolerado pela UI: `subdivision` sempre estaria em um desses valores. */
export const SUBDIVISIONS = ["none", "eighth", "triplet"];

/** Tolerados pela UI: `sound` sempre estaria em um desses valores. */
export const SOUNDS = ["woodblock", "bell", "electronic"];

/**
 * Normaliza o valor de `subdivision`.
 *
 * @param {unknown} value
 * @returns {"none"|"eighth"|"triplet"}
 */
export function normalizeSubdivision(value) {
  const s = String(value ?? "").trim().toLowerCase();
  if (SUBDIVISIONS.includes(s)) return s;

  return "none";
}

/**
 * Normaliza o valor de `sound`.
 *
 * @param {unknown} value
 * @returns {"woodblock"|"bell"|"electronic"}
 */
export function normalizeMetronomeSound(value) {
  const s = String(value ?? "").trim().toLowerCase();
  if (SOUNDS.includes(s)) return s;

  return "woodblock";
}

/**
 * Sub divisão(ões) do tempo principal, em segundos relativos ao início do
 * tempo. O `none` é vazio; `eighth` gera o clique do contratempo; `triplet`
 * gera os dois cliques do terço central.
 *
 * @param {number} segundosPorTempo Duração de um tempo em segundos.
 * @param {"none"|"eighth"|"triplet"} subdivision
 * @returns {number[]} Deslocamentos em segundos, a partir de 0.
 */
export function subdivisionsFor(segundosPorTempo, subdivision) {
  const s = Number(segundosPorTempo);
  if (!Number.isFinite(s) || s <= 0) return [];

  if (subdivision === "eighth") return [s / 2];
  if (subdivision === "triplet") return [s / 3, (2 * s) / 3];

  return [];
}

/**
 * Parâmetros de um clique (timbre + frequência + duração do envelope).
 *
 * @param {"woodblock"|"bell"|"electronic"} sound
 * @param {boolean} isAccent
 * @returns {{ type: OscillatorType, frequency: number, decay: number }}
 */
export function clickParams(sound, isAccent) {
  const s = String(sound ?? "woodblock");
  if (s === "bell") {
    return { type: "sine", frequency: isAccent ? 1560 : 990, decay: 0.09 };
  }
  if (s === "electronic") {
    return { type: "square", frequency: isAccent ? 1560 : 990, decay: 0.045 };
  }
  return { type: "triangle", frequency: isAccent ? 1560 : 1040, decay: 0.035 };
}

/**
 * Decide se a contagem de entrada está ligada.
 *
 * A contagem de 1 compasso só faz sentido com bateria. Ausente + groove = 1;
 * um `0` explícito desliga.
 *
 * @param {unknown} value
 * @param {boolean} hasGroove
 * @returns {0|1}
 */
export function normalizeCountInBars(value, hasGroove) {
  return hasGroove && Number(value) !== 0 ? 1 : 0;
}

/**
 * Converte o compasso absoluto no compasso da bateria, escondendo a contagem.
 *
 * @param {number} barIndex
 * @param {number} countInBars
 * @returns {number|null}
 */
export function getDrumBarIndex(barIndex, countInBars) {
  return barIndex < countInBars ? null : barIndex - countInBars;
}

/**
 * Motor de áudio do metrônomo.
 *
 * Separado da tela para que a interface cuide só de botões e estados, e o
 * áudio cuide de tempo e som.
 */
export class MetronomeEngine {
  constructor({ onBeat = null, onScheduleBeat = null, onStop = null, onError = null } = {}) {
    /** @type {((beat: number, isAccent: boolean, meta: { countIn: boolean }) => void)|null} */
    this.onBeat = onBeat;
    /** @type {((time: number, beatIndex: number, secondsPerBeat: number, drumBarIndex: number|null) => void)|null} */
    this.onScheduleBeat = onScheduleBeat;
    /** @type {(() => void)|null} */
    this.onStop = onStop;
    /** @type {((error: unknown) => void)|null} */
    this.onError = onError;
    /** @type {AudioContext|null} */
    this.context = null;
    /** @type {ReturnType<typeof setInterval>|null} */
    this.interval = null;
    /** @type {Set<ReturnType<typeof setTimeout>>} */
    this.pendingBeats = new Set();
    /** @type {Set<OscillatorNode>} */
    this.sources = new Set();
    this.nextNoteTime = 0;
    this.beat = 0;
    this.barIndex = 0;
    this.bpm = DEFAULT_BPM;
    this.beatsPerBar = 4;
    this.volume = 0.8;
    this.drumVolume = 0.7;
    this.grooveId = null;
    this.countInBars = 0;
    this.subdivision = "none";
    this.sound = "woodblock";
    this.running = false;
  }

  get isRunning() {
    return this.running;
  }

  /**
   * Prepara (ou reaproveita) o contexto de áudio.
   *
   * O contexto é compartilhado com o resto do app (ver `audioContext.js`),
   * então aqui só pedimos que ele esteja rodando.
   *
   * Devolve `null` quando o navegador não oferece Web Audio. Pode ser chamado
   * antes de `start` — o painel usa isso para carregar a bateria.
   *
   * @returns {Promise<AudioContext|null>}
   */
  async ensureContext() {
    this.context = await resumeAudioContext();

    return this.context;
  }

  /**
   * Inicia o metrônomo.
   *
   * Precisa ser chamado a partir de um clique/toque: navegadores móveis só
   * liberam áudio depois de uma interação do usuário.
   *
   * @param {{
   *   bpm?: number,
   *   beatsPerBar?: number,
   *   volume?: number,
   *   drumVolume?: number,
   *   grooveId?: string|null,
   *   countInBars?: 0|1
   * }} [options]
   * @returns {Promise<boolean>} `false` se o navegador não tiver áudio.
   */
  async start({
    bpm = this.bpm,
    beatsPerBar = this.beatsPerBar,
    volume = this.volume,
    drumVolume = this.drumVolume,
    grooveId = this.grooveId,
    countInBars = this.countInBars,
    subdivision = this.subdivision,
    sound = this.sound,
  } = {}) {
    this.bpm = clampBpm(bpm);
    this.beatsPerBar = Math.max(1, Math.round(beatsPerBar) || 4);
    this.volume = clampVolume(volume);
    this.drumVolume = clampVolume(drumVolume);
    this.grooveId = grooveId ? String(grooveId) : null;
    this.countInBars = normalizeCountInBars(
      countInBars,
      Boolean(this.grooveId),
    );
    this.subdivision = normalizeSubdivision(subdivision);
    this.sound = normalizeMetronomeSound(sound);

    const context = await this.ensureContext();
    if (!context) return false;

    // O contexto pode ter sido fechado enquanto o `resume` acontecia
    // (ex.: usuário fechou o painel). Nesse caso, não há o que tocar.
    if (!this.context) return false;
    if (this.running) return true;

    this.running = true;
    this.beat = 0;
    this.barIndex = 0;
    this.nextNoteTime = context.currentTime + 0.06;
    this.tick();
    this.interval = setInterval(() => this.tick(), LOOKAHEAD_MS);

    return true;
  }

  /**
   * Atualiza o andamento, o compasso, o volume ou o acompanhamento sem
   * reiniciar o som.
   *
   * @param {{
   *   bpm?: number,
   *   beatsPerBar?: number,
   *   volume?: number,
   *   drumVolume?: number,
   *   grooveId?: string|null,
   *   countInBars?: 0|1
   * }} [options]
   */
  update({ bpm, beatsPerBar, volume, drumVolume, grooveId, countInBars, subdivision, sound } = {}) {
    if (bpm !== undefined) this.bpm = clampBpm(bpm);
    if (volume !== undefined) this.volume = clampVolume(volume);
    if (drumVolume !== undefined) this.drumVolume = clampVolume(drumVolume);
    if (grooveId !== undefined) this.grooveId = grooveId ? String(grooveId) : null;
    if (subdivision !== undefined) this.subdivision = normalizeSubdivision(subdivision);
    if (sound !== undefined) this.sound = normalizeMetronomeSound(sound);

    if (countInBars !== undefined || grooveId !== undefined) {
      this.countInBars = normalizeCountInBars(
        countInBars ?? this.countInBars,
        Boolean(this.grooveId),
      );
    }

    if (beatsPerBar !== undefined) {
      const next = Math.max(1, Math.round(beatsPerBar) || 4);

      if (next !== this.beatsPerBar) {
        this.beatsPerBar = next;
        this.beat = 0;
      }
    }
  }

  /** Para o som e cancela avisos visuais pendentes. */
  stop() {
    this.running = false;

    if (this.interval) {
      clearInterval(this.interval);
      this.interval = null;
    }

    for (const timeout of this.pendingBeats) clearTimeout(timeout);
    this.pendingBeats.clear();

    // Cliques já agendados nos próximos 100 ms seriam ouvidos depois do
    // "parar". Encerramos cada oscilador para o silêncio ser imediato.
    for (const source of this.sources) {
      try {
        source.stop();
      } catch {
        // O oscilador pode já ter terminado; não é um problema.
      }
    }
    this.sources.clear();

    this.onStop?.();
  }

  /**
   * Para tudo e solta o contexto de áudio.
   *
   * O contexto em si é do app e continua vivo: fechá-lo aqui mataria o som
   * de outras telas (a partitura, por exemplo). Quem fecha o contexto de
   * verdade é `closeAudioContext()`, no encerramento do app.
   */
  dispose() {
    this.stop();

    this.context = null;
  }

  /**
   * Agenda os próximos cliques que cabem na janela de antecedência.
   */
  tick() {
    if (!this.running || !this.context) return;

    // Se o navegador atrasou a chamada (aba em segundo plano, por exemplo),
    // o próximo clique pode ter ficado no passado. Agendamos a partir de
    // agora para não disparar vários cliques juntos de uma vez.
    if (this.nextNoteTime < this.context.currentTime) {
      this.nextNoteTime = this.context.currentTime + 0.03;
    }

    while (
      this.nextNoteTime <
      this.context.currentTime + SCHEDULE_AHEAD_SECONDS
    ) {
      const beat = this.beat;
      const isAccent = beat === 0;
      const seconds = secondsPerBeat(this.bpm);
      const isCountIn = this.barIndex < this.countInBars;

      this.scheduleClick(this.nextNoteTime, isAccent, 1);
      const secper = secondsPerBeat(this.bpm);
      for (const offset of subdivisionsFor(secper, this.subdivision)) {
        this.scheduleClick(this.nextNoteTime + offset, isAccent, 0.4);
      }
      this.queueVisualBeat(beat, isAccent, this.nextNoteTime, isCountIn);

      if (!isCountIn && this.grooveId) {
        this.onScheduleBeat?.(
          this.nextNoteTime,
          beat,
          seconds,
          getDrumBarIndex(this.barIndex, this.countInBars),
        );
      }

      this.nextNoteTime += seconds;
      this.beat = (this.beat + 1) % this.beatsPerBar;

      if (this.beat === 0) {
        this.barIndex += 1;
      }
    }
  }

  /**
   * Cria o som de um clique principal (tempo do compasso).
   *
   * O primeiro tempo do compasso é mais agudo e mais forte (acento). Os
   * outros são mais graves, para o ouvido perceber o ciclo.
   *
   * @param {number} time
   * @param {boolean} isAccent
   * @param {number} [volumeScale] Multiplicador de volume (1 ou menor para suave).
   */
  scheduleClick(time, isAccent, volumeScale = 1) {
    const context = this.context;
    if (!context) return;

    const params = clickParams(this.sound, isAccent);
    const oscillator = context.createOscillator();
    const gain = context.createGain();

    // Nunca usamos volume 0 no exponentialRamp: ele não aceita zero.
    const peak = Math.max(
      0.0001,
      this.volume * (isAccent ? 0.9 : 0.55) * volumeScale,
    );

    oscillator.type = params.type;
    oscillator.frequency.setValueAtTime(params.frequency, time);

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.exponentialRampToValueAtTime(peak, time + 0.002);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + params.decay);

    oscillator.connect(gain);
    gain.connect(context.destination);

    oscillator.onended = () => this.sources.delete(oscillator);
    this.sources.add(oscillator);

    oscillator.start(time);
    oscillator.stop(time + params.decay + 0.02);
  }

  /**
   * Agenda o destaque visual no mesmo instante do som.
   *
   * O áudio é agendado com antecedência; a tela precisa esperar o momento
   * certo para acender a bolinha do tempo.
   *
   * @param {number} beat
   * @param {boolean} isAccent
   * @param {number} time
   * @param {boolean} [countIn]
   */
  queueVisualBeat(beat, isAccent, time, countIn = false) {
    const onBeat = this.onBeat;
    if (!onBeat || !this.context) return;

    const delay = Math.max(0, (time - this.context.currentTime) * 1000);
    const timeout = setTimeout(() => {
      this.pendingBeats.delete(timeout);
      if (this.running) onBeat(beat, isAccent, { countIn });
    }, delay);

    this.pendingBeats.add(timeout);
  }
}
