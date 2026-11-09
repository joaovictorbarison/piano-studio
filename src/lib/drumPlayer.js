/**
 * Tocador de bateria (F3).
 *
 * O `MetronomeEngine` é o único relógio: a cada tempo ele avisa
 * `onScheduleBeat(time, beatIndex, secondsPerBeat, drumBarIndex)`. Aqui
 * traduzimos o groove daquele tempo em fontes de áudio agendadas com
 * antecedência — o mesmo mecanismo de "lookahead" usado pelo clique.
 *
 * Importante: nenhum loop é pré-renderizado. Cada batida é uma amostra
 * escolhida na hora, então acelerar ou desacelerar não muda o tom.
 */

import { getGrooveEventsForBeat, humanize } from "./groove.js";
import { loadDrumKit, pickSample } from "./drumKit.js";

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

/**
 * Converte os eventos de um tempo em batidas prontas para agendar.
 *
 * Inclui `offsetBeats` (swing) e `inst` além do que a interface precisa, para
 * o tocador posicionar o som e localizar a amostra carregada.
 *
 * @param {{
 *   grooveId: string,
 *   barIndex: number,
 *   beatIndex: number,
 *   kit: string
 * }} input
 * @returns {Array<{
 *   inst: string,
 *   file: string,
 *   offsetBeats: number,
 *   offsetSec: number,
 *   vel: number,
 *   playbackRate: number
 * }>}
 */
export function buildBeatEvents({ grooveId, barIndex, beatIndex, kit }) {
  const events = getGrooveEventsForBeat(grooveId, barIndex, beatIndex);

  return events.map((event, index) => {
    const eventIndex = beatIndex * 16 + index;
    const human = humanize(event, barIndex, eventIndex, kit);
    const velocity = clamp(event.vel * human.velocityFactor, 0.01, 1);

    return {
      inst: event.inst,
      file: pickSample({
        kit,
        inst: event.inst,
        velocity,
        barIndex,
        eventIndex,
      }),
      offsetBeats: event.offsetBeats,
      offsetSec: human.offsetSec,
      vel: velocity,
      playbackRate: clamp(human.velocityFactor, 0.95, 1.05),
    };
  });
}

/**
 * Toca os grooves no relógio do metrônomo.
 */
export class DrumPlayer {
  constructor({ context = null, kit = "brush", grooveId = null, volume = 0.7 } = {}) {
    this.context = context;
    this.kit = kit;
    this.grooveId = grooveId;
    this.volume = clamp(Number(volume) || 0, 0, 1);
    this.buffers = new Map();
    this.sources = new Set();
  }

  /**
   * Carrega as amostras do kit.
   *
   * @returns {Promise<{ ok: boolean, error?: string }>}
   */
  async load() {
    const result = await loadDrumKit(this.kit, this.context);

    if (!result.ok) return result;

    this.buffers = result.buffers;
    return { ok: true };
  }

  setGroove(grooveId) {
    this.grooveId = grooveId;
  }

  setVolume(volume) {
    this.volume = clamp(Number(volume) || 0, 0, 1);
  }

  /**
   * Agenda as batidas de um tempo.
   *
   * @param {number} time instante do tempo no relógio do áudio
   * @param {number} beatIndex 0 a 3
   * @param {number} secondsPerBeat
   * @param {number} barIndex compasso absoluto da bateria
   */
  scheduleBeat(time, beatIndex, secondsPerBeat, barIndex) {
    if (!this.context || !this.grooveId) return;

    const events = buildBeatEvents({
      grooveId: this.grooveId,
      barIndex,
      beatIndex,
      kit: this.kit,
    });

    for (const event of events) {
      const buffer = this.buffers.get(event.file);
      if (!buffer) continue;

      const source = this.context.createBufferSource();
      source.buffer = buffer;
      source.playbackRate.value = event.playbackRate;

      const gain = this.context.createGain();
      gain.gain.value = event.vel * this.volume;

      source.connect(gain);
      gain.connect(this.context.destination);

      const when =
        time + event.offsetBeats * secondsPerBeat + event.offsetSec;

      source.start(Math.max(when, this.context.currentTime));
      this.sources.add(source);
      source.onended = () => this.sources.delete(source);
    }
  }

  /** Para todas as batidas agendadas. */
  stop() {
    for (const source of this.sources) {
      try {
        source.stop();
      } catch {
        // A fonte pode já ter terminado; ignorar é correto.
      }
    }

    this.sources.clear();
  }

  /** Para o som e descarta as amostras carregadas. */
  dispose() {
    this.stop();
    this.buffers = new Map();
  }
}
