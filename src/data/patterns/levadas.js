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
import { chordTones, levadaPattern } from "../patternBuilders.js";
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
/**
 * "Blues básico 12 compassos" na forma completa: I–IV–V em C7, F7 e G7.
 *
 * O construtor genérico (`levadaPattern`) só repete a tónica — não existe
 * "forma de blues" nele. Aqui o compasso vira o comping de sempre (baixo na
 * fundamental e na quinta, mão direita nos tempos 2 e 4 em semínimas),
 * agora com a harmonia mudando a cada compasso como o catálogo promete.
 */
const BLUES_12_BARS = [
  // { tonic, symbol } por compasso, na ordem da forma clássica.
  { tonic: "C", symbol: "C7" },
  { tonic: "C", symbol: "C7" },
  { tonic: "C", symbol: "C7" },
  { tonic: "C", symbol: "C7" },
  { tonic: "F", symbol: "F7" },
  { tonic: "F", symbol: "F7" },
  { tonic: "C", symbol: "C7" },
  { tonic: "C", symbol: "C7" },
  { tonic: "G", symbol: "G7" },
  { tonic: "F", symbol: "F7" },
  { tonic: "C", symbol: "C7" },
  { tonic: "G", symbol: "G7" },
];

/** MIDI do baixo (uma oitava abaixo) e do acorde (no médio) por tônica. */
const BLUES_NOTES = {
  C: { baixo: 36, acorde: 60 }, // Dó2 / Dó4
  F: { baixo: 41, acorde: 65 }, // Fá2 / Fá4
  G: { baixo: 43, acorde: 67 }, // Sol2 / Sol4
};

const BAR_LENGTH = 16; // 4/4 × 4 passos por tempo

function blues12Pattern(levada) {
  const left = [];
  const right = [];
  const chords = [];

  BLUES_12_BARS.forEach(({ tonic, symbol }, bar) => {
    const base = bar * BAR_LENGTH;
    const notas = BLUES_NOTES[tonic];
    const acorde = chordTones(notas.acorde, "dom7");
    const acento = bar === 0 || bar === 8 ? 0.9 : 0.8;

    // Baixo: fundamental no tempo 1, quinta no tempo 3.
    left.push({ step: base + 0, dur: 4, midi: [notas.baixo], vel: acento, accent: bar === 0 });
    left.push({ step: base + 8, dur: 4, midi: [notas.baixo + 7], vel: 0.7 });

    // Mão direita: acorde dominante nos contratempos do 2 e do 4, em
    // semínimas (tempo reto): sem pulso de bandeira colcheia sob o acorde.
    right.push({ step: base + 4, dur: 4, midi: [...acorde], vel: 0.8, accent: true });
    right.push({ step: base + 12, dur: 4, midi: [...acorde], vel: 0.7 });

    chords.push({ step: base, dur: BAR_LENGTH, symbol });
  });

  return {
    id: `lev-${levada.id}`,
    title: levada.name,
    level: levada.level,
    tonic: "C",
    mode: "major",
    timeSignature: "4/4",
    bpm: levada.bpmMin,
    stepsPerBeat: 4,
    bars: 12,
    swing: 0,
    grooveId: null,
    voices: [
      { hand: "left", notes: left },
      { hand: "right", notes: right },
    ],
    chords,
    tags: ["levada", "blues", "levadas"],
    description: levada.description,
  };
}

function patternParaLevada(levada) {
  if (levada.id === "levada-04") return blues12Pattern(levada);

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
