/**
 * As 30 levadas do catálogo como padrões do motor de partitura.
 *
 * Cada levada do catálogo vira um `Pattern` executável: a fundamental e a
 * quinta ficam na mão esquerda, o acorde na mão direita — a mesma receita
 * do piloto. O estilo de ritmo é o mais próximo disponível no motor
 * (`bossa`, `samba`, `blues`, `pop`, `stride`, `waltz`).
 *
 * A tonalidade vem do campo `key` da levada, traduzida do português pelo
 * `parsePortugueseKey` (o catálogo fala português, o motor fala ASCII).
 */

import { NOTE_TO_PC } from "../theory.js";
import { parsePortugueseKey } from "../../lib/keys.js";
import { levadaPattern } from "../patternBuilders.js";
import { LEVADA_CATALOG } from "../levadaCatalog.js";

/** O estilo mais próximo de cada estilo de levada. */
const STYLE_MAP = {
  "Balada Pop": "pop",
  "Blues": "blues",
  "Blues/Boogie": "blues",
  "Bossa Nova": "bossa",
  "Bossa/Samba": "bossa",
  "Funk": "pop",
  "Funk-Jazz": "blues",
  "Gospel": "stride",
  "Gospel/Pop": "pop",
  "Jazz Fusion": "stride",
  "Jazz": "stride",
  "Jazz/Blues": "blues",
  "Jazz/Stride": "stride",
  "Latin Jazz": "bossa",
  "Latin": "bossa",
  "Pop simples": "pop",
  "Pop/Folk": "pop",
  "Pop/Marcha": "pop",
  "Pop/Rock": "pop",
  "Reggae": "pop",
  "Rock": "pop",
  "Rock/Blues": "blues",
  "Samba-Rock": "bossa",
  "Solo Piano": "stride",
  "Stride": "stride",
  "Valsa": "waltz",
};

/**
 * A altura MIDI da fundamental da levada, na 2ª oitava (Dó2 = 36).
 *
 * @param {string} tonic Tônica ASCII ("C", "F#", "Bb").
 * @returns {number}
 */
function rootMidiOf(tonic) {
  const pc = NOTE_TO_PC[tonic];

  return typeof pc === "number" ? 36 + pc : 36;
}

/**
 * Um `Pattern` para uma levada do catálogo.
 *
 * @param {Object} levada
 * @returns {Object}
 */
function patternParaLevada(levada) {
  const parsed = parsePortugueseKey(levada.key);
  const style = STYLE_MAP[levada.style] ?? "pop";
  const pattern = levadaPattern({
    id: `lev-${levada.id}`,
    title: levada.name,
    style,
    rootMidi: rootMidiOf(parsed?.tonic ?? "C"),
    bars: 2,
    level: levada.level,
    bpm: levada.bpmMin,
    timeSignature: levada.timeSignature ?? "4/4",
    voicing: parsed?.mode === "minor" ? "min7" : "maj7",
  });

  return {
    ...pattern,
    description: levada.description,
    tags: [...pattern.tags, "levadas"],
  };
}

/**
 * Todas as 30 levadas do catálogo como `Pattern`s do motor.
 *
 * @type {Array<import("../../lib/pattern.js").Pattern>}
 */
export const LEVADA_PATTERNS = LEVADA_CATALOG.map(patternParaLevada);
