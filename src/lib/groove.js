/**
 * Sequenciador puro dos grooves (F3).
 *
 * Este arquivo não toca som: ele transforma o padrão do catálogo em eventos
 * por tempo, com swing e humanização. O `DrumPlayer` é quem agenda os eventos
 * no relógio do áudio.
 *
 * Determinismo: a humanização usa um hash de `(compasso, evento)`, nunca
 * `Math.random()`. Assim a mesma levada soa igual a cada reprodução.
 */

import { getGroove } from "../data/grooveCatalog.js";

/**
 * Desloca o contratempo de colcheia para criar swing.
 *
 * @param {number} at
 * @param {number} swing
 * @returns {number}
 */
export function applySwing(at, swing) {
  if (Math.abs((at % 1) - 0.5) < 1e-9) {
    return Math.floor(at) + swing;
  }

  return at;
}

/**
 * Hash determinístico de números, devolvendo um valor em [0, 1).
 *
 * @param {number[]} values
 * @returns {number}
 */
function hashToUnit(values) {
  let hash = 2166136261;

  for (const value of values) {
    hash ^= (value + 0x9e3779b9) | 0;
    hash = Math.imul(hash, 16777619);
  }

  hash ^= hash >>> 13;
  hash = Math.imul(hash, 0x5bd1e995);
  hash ^= hash >>> 15;

  return (hash >>> 0) / 4294967296;
}

/**
 * Gera pequenas variações de tempo e intensidade por evento.
 *
 * Escovas variam mais (som mais orgânico); baquetas variam menos.
 *
 * @param {{ inst: string, vel: number }} event
 * @param {number} barIndex
 * @param {number} eventIndex
 * @param {"brush"|"stick"|"shared"} kit
 * @returns {{ offsetSec: number, velocityFactor: number }}
 */
export function humanize(event, barIndex, eventIndex, kit) {
  const noise = hashToUnit([barIndex, eventIndex, 7]);
  const noiseTwo = hashToUnit([barIndex, eventIndex, 13]);
  const isBrush = kit === "brush";
  const offsetRange = isBrush ? 0.01 : 0.004;
  const velocityRange = isBrush ? 0.08 : 0.05;

  return {
    offsetSec: (noise * 2 - 1) * offsetRange,
    velocityFactor: 1 + (noiseTwo * 2 - 1) * velocityRange,
  };
}

/**
 * Devolve os eventos do groove que caem dentro de um tempo.
 *
 * @param {string} grooveId
 * @param {number} barIndex compasso absoluto da bateria (0, 1, 2…)
 * @param {number} beatIndex tempo dentro do compasso (0 a 3)
 * @returns {Array<{ inst: string, offsetBeats: number, vel: number, accent: boolean }>}
 */
export function getGrooveEventsForBeat(grooveId, barIndex, beatIndex) {
  const groove = getGroove(grooveId);
  if (!groove) return [];

  const cycleBar = barIndex % groove.bars;
  const barStart = cycleBar * 4;
  const windowStart = barStart + beatIndex;
  const windowEnd = windowStart + 1;

  return groove.pattern
    .map((event) => ({ ...event, swungAt: applySwing(event.at, groove.swing) }))
    .filter(
      (event) =>
        event.swungAt >= windowStart &&
        event.swungAt < windowEnd &&
        (!event.every || barIndex % event.every === 0),
    )
    .map((event) => ({
      inst: event.inst,
      offsetBeats: event.swungAt - windowStart,
      vel: event.vel,
      accent: Boolean(event.accent),
    }));
}

/**
 * Sugere um groove a partir do estilo de uma levada.
 *
 * A ordem importa: "Rock/Blues" é blues, "Samba-Rock" é bossa. Levadas em 3/4
 * (valsas) não recebem bateria nesta entrega.
 *
 * @param {{ style?: string, timeSignature?: string }|null|undefined} levada
 * @returns {string|null}
 */
export function suggestGrooveForLevada(levada) {
  if (!levada || levada.timeSignature !== "4/4") return null;

  const style = String(levada.style ?? "").toLowerCase();

  if (/(bossa|samba|latin)/.test(style)) return "bossa-nova";
  if (/(jazz|stride)/.test(style)) return "jazz-swing";
  if (/(blues|boogie)/.test(style)) return "blues-shuffle";
  if (/(balada|solo piano)/.test(style)) return "pop-ballad";
  if (/(rock|reggae|gospel|funk)/.test(style)) return "rock-backbeat";
  if (/(pop|folk|marcha)/.test(style)) return "pop-backbeat";

  return null;
}
