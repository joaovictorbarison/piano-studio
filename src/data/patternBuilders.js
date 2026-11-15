/**
 * Construtores paramétricos de conteúdo (motor de partitura — Lote 1).
 *
 * Por que este arquivo existe?
 * Porque o conteúdo do app é **gerado**, não digitado. Em vez de centenas de
 * exercícios escritos à mão — cada um com sua partitura, sua mão esquerda e
 * sua mão direita —, o app pergunta: "escala maior em Dó, duas oitavas",
 * "bossa em Dó", "cadência I-IV-V-I". Cada pergunta vira um `Pattern`
 * inteiro, do mesmo jeito que o motor de partitura lê.
 *
 * O que os construtores **não** fazem:
 * - não tocam som e não desenham: aqui é só dado puro;
 * - não guardam estado: a mesma chamada devolve sempre o mesmo padrão;
 * - não inventam música: a levada bossa é a bossa que o catálogo descreve,
 *   nas mesmas posições da grade.
 *
 * A grade: um compasso de 4/4 com `stepsPerBeat: 4` tem **16 passos**.
 *
 * ```
 * passo:   0   1   2   3  |  4   5   6   7  |  8   9  10  11  | 12  13  14  15
 * tempo:   1   &   2   &  |  2   &   3   &  |  3   &   4   &  |  4   &   5   &
 * ```
 *
 * As levadas usam essa grade; escalas e arpejos põem uma nota a cada
 * colcheia (2 passos) e tiram o número de compassos do próprio conteúdo,
 * para que nenhuma nota fique fora da grade.
 *
 * A altura de uma nota simples é o número, a de um acorde em bloco é a lista
 * e a de uma leitura rítmica é a lista vazia (sem pitch) — as três formas que
 * o modelo admite. Por isso os construtores não passam por
 * `normalizePattern`: normalizar aqui trocaria a altura simples por uma
 * lista de um elemento. As quatro vistas normalizam na leitura, então as
 * três formas convivem.
 */

import { getChordType } from "./chords.js";
import { NOTE_TO_PC, getScale } from "./theory.js";
import { buildProgressionChords, getProgression } from "./progressions.js";
import {
  PATTERN_LEVELS,
  PATTERN_TIME_SIGNATURES,
  beatsPerBar,
} from "../lib/pattern.js";

/** Andamento usado quando ninguém informa um BPM. */
const DEFAULT_BPM = 80;

/** Limites de andamento aceitos pelo modelo. */
const MIN_BPM = 40;
const MAX_BPM = 220;

/** Swing máximo aceito pelo modelo. */
const MAX_SWING = 0.75;

/** Passos de um compasso de 4/4 na grade de semicolcheia. */
const STEPS_PER_BAR_4_4 = 16;

/** Uma oitava, em semitons. */
const OCTAVE = 12;

/** A quinta, em semitons acima da fundamental. */
const FIFTH = 7;

/** A oitava em que a tônica sai quando ninguém pede outra (C4 = 60). */
const DEFAULT_OCTAVE = 4;

/** As mãos que uma voz pode ter. */
const HANDS = ["left", "right", "extra"];

/** Intervalos de um acorde maior, usados quando o tipo é desconhecido. */
const DEFAULT_CHORD_SEMITONES = [0, 4, 7];

/**
 * A grafia de cada classe de altura.
 *
 * A convenção é a do app (`keys.js`): bemol para as notas que ele chama de
 * "bemol" (Db, Eb, Ab, Bb) e sustenido para as que ele chama de "sustenido"
 * (C#, D#, F#, G#). Nunca "A#" no lugar de "Bb".
 *
 * @type {Record<number, string>}
 */
const PC_TO_NAME = {
  0: "C",
  1: "Db",
  2: "D",
  3: "Eb",
  4: "E",
  5: "F",
  6: "F#",
  7: "G",
  8: "Ab",
  9: "A",
  10: "Bb",
  11: "B",
};

/**
 * As alturas de um acorde, a partir da fundamental.
 *
 * A fórmula vem do dicionário de acordes (`chords.js`), que é a fonte única
 * dos intervalos. Tipo fora da tabela cai em maior: um acorde desconhecido é
 * um acorde maior, não um erro.
 *
 * @param {number} rootMidi Altura da fundamental.
 * @param {string} type Tipo do acorde ("maj", "dom7", "sus4"…).
 * @returns {number[]} As alturas, da fundamental para cima.
 */
export function chordTones(rootMidi, type) {
  const root = Math.round(Number(rootMidi) || 0);
  const chordType = getChordType(String(type ?? ""));
  const semitones = chordType ? chordType.semitones : DEFAULT_CHORD_SEMITONES;

  return semitones.map((interval) => root + interval);
}

/**
 * A classe de altura de uma altura MIDI.
 *
 * @param {number} midi
 * @returns {number} De 0 (Dó) a 11 (Si).
 */
function pitchClass(midi) {
  return ((Math.round(Number(midi) || 0) % 12) + 12) % 12;
}

/**
 * A altura MIDI de uma nota nomeada.
 *
 * `octave` segue o padrão do MIDI: C4 = 60.
 *
 * @param {string} name Nome da nota ("C", "F#", "Bb").
 * @param {number} octave Oitava (4 = a do meio).
 * @returns {number}
 */
function midiOf(name, octave) {
  const wanted = Number(octave);
  const oct = Number.isFinite(wanted) ? wanted : DEFAULT_OCTAVE;

  return 12 * (oct + 1) + (NOTE_TO_PC[name] ?? 0);
}

/**
 * Limita o andamento ao que o modelo aceita.
 *
 * @param {unknown} value
 * @returns {number}
 */
function clampBpm(value) {
  const bpm = Number(value);

  if (!Number.isFinite(bpm)) return DEFAULT_BPM;

  return Math.min(MAX_BPM, Math.max(MIN_BPM, Math.round(bpm)));
}

/**
 * Limita o swing ao que o modelo aceita.
 *
 * @param {unknown} value
 * @returns {number}
 */
function clampSwing(value) {
  const swing = Number(value);

  if (!Number.isFinite(swing)) return 0;

  return Math.min(MAX_SWING, Math.max(0, swing));
}

/**
 * Converte uma posição da grade de 4/4 na posição da grade do padrão.
 *
 * As levadas são escritas em passos de semicolcheia (16 por compasso de
 * 4/4). Em outro compasso ou outra subdivisão as posições são reescaladas
 * para caber no compasso, mantendo o desenho da levada.
 *
 * @param {number} slot Posição na grade de 4/4.
 * @param {number} barLength Passos do compasso do padrão.
 * @returns {number}
 */
function toStep(slot, barLength) {
  return Math.round((slot * barLength) / STEPS_PER_BAR_4_4);
}

/**
 * Converte uma duração da grade de 4/4 na duração da grade do padrão.
 *
 * @param {number} dur Duração na grade de 4/4.
 * @param {number} barLength Passos do compasso do padrão.
 * @returns {number}
 */
function toDur(dur, barLength) {
  return Math.max(1, Math.round((dur * barLength) / STEPS_PER_BAR_4_4));
}

/**
 * Monta o `Pattern` final, com os mesmos padrões do modelo.
 *
 * @param {Object} options
 * @returns {Object} O padrão, pronto para a grade.
 */
function makePattern({
  id,
  title,
  level,
  tonic = null,
  mode = null,
  timeSignature = "4/4",
  bpm,
  stepsPerBeat = 4,
  bars = 1,
  swing = 0,
  voices = [],
  chords = [],
  tags = [],
  description = "",
}) {
  const beats = Math.trunc(Number(stepsPerBeat));
  const count = Math.trunc(Number(bars));

  return {
    id: String(id ?? "").trim(),
    title: String(title ?? "").trim() || "Padrão",
    level: PATTERN_LEVELS.includes(level) ? level : "iniciante",
    tonic: tonic ? String(tonic).trim() : null,
    mode: mode ? String(mode).trim() : null,
    timeSignature: PATTERN_TIME_SIGNATURES.includes(timeSignature)
      ? timeSignature
      : "4/4",
    bpm: clampBpm(bpm),
    stepsPerBeat: Number.isFinite(beats) && beats >= 1 ? beats : 4,
    bars: Number.isFinite(count) && count >= 1 ? count : 1,
    swing: clampSwing(swing),
    grooveId: null,
    voices,
    chords,
    tags,
    description,
  };
}

/**
 * Monta as vozes de uma sequência de alturas.
 *
 * A mão direita toca as alturas como pedidas. Com `hands: "both"`, a mão
 * esquerda toca uma oitava abaixo — é assim que o app distribui escala e
 * arpejo entre as duas mãos. Com `hands: "left"` sozinha, a escala sai na
 * oitava pedida: quem escolhe a mão escolhe a oitava.
 *
 * @param {number[]} heights
 * @param {"right"|"left"|"both"} hands
 * @param {number} noteDur Duração de cada nota, em passos.
 * @returns {Array<{ hand: string, notes: Array<Object> }>}
 */
function buildVoices(heights, hands, noteDur) {
  const notes = (offset) =>
    heights.map((midi, index) => ({
      step: index * noteDur,
      dur: noteDur,
      midi: midi + offset,
    }));

  if (hands === "left") return [{ hand: "left", notes: notes(0) }];
  if (hands === "both") {
    return [
      { hand: "left", notes: notes(-OCTAVE) },
      { hand: "right", notes: notes(0) },
    ];
  }

  return [{ hand: "right", notes: notes(0) }];
}

/**
 * A inversão clássica de um acorde.
 *
 * As `k` alturas mais graves sobem uma oitava e vão para o fim da lista,
 * mantendo a ordem das restantes. A primeira inversão de C maior
 * (60, 64, 67) é E-G-C = 64, 67, 72 — não a rotação 64, 67, 60.
 *
 * @param {number[]} tones
 * @param {number} inversion
 * @returns {number[]}
 */
function invertChord(tones, inversion) {
  const asked = Math.trunc(Number(inversion) || 0);
  const k = Math.min(Math.max(asked, 0), Math.max(tones.length - 1, 0));

  if (k === 0) return [...tones];

  return [...tones.slice(k), ...tones.slice(0, k).map((tone) => tone + OCTAVE)];
}

/**
 * As alturas de uma escala, na forma pedida.
 *
 * `asc` sobe; `asc-desc` sobe e volta **sem repetir a nota do topo**; e
 * `asc-desc-3` sobe três oitavas e volta.
 *
 * @param {number[]} up As alturas da subida.
 * @param {string} shape
 * @returns {number[]}
 */
function shapeHeights(up, shape) {
  if (shape !== "asc-desc" && shape !== "asc-desc-3") return up;

  return [...up, ...up.slice(0, -1).reverse()];
}

/**
 * Uma escala na grade.
 *
 * As sete alturas vêm de `getScale` (`theory.js`) e a tônica sai na oitava
 * pedida: `startOctave: 4` põe o Dó em C4 (MIDI 60). Com `hands: "both"`, a
 * mão esquerda toca uma oitava abaixo da direita; com `hands: "left"`, a
 * escala sai na oitava pedida.
 *
 * @param {Object} options
 * @param {string} options.id
 * @param {string} options.title
 * @param {string} [options.tonic="C"] Tônica em ASCII ("C", "F#", "Bb").
 * @param {"major"|"minor"} [options.mode="major"]
 * @param {number} [options.octaves=2] Quantas oitavas a escala cobre.
 * @param {"right"|"left"|"both"} [options.hands="right"]
 * @param {number} [options.startOctave=4] Oitava da tônica (C4 = 60).
 * @param {"asc"|"asc-desc"|"asc-desc-3"} [options.shape="asc"]
 * @param {number} [options.stepsPerBeat=4]
 * @param {string} [options.level]
 * @param {string} [options.timeSignature="4/4"]
 * @param {number} [options.bpm]
 * @returns {Object} O padrão da escala.
 */
export function scalePattern({
  id,
  title,
  tonic = "C",
  mode = "major",
  octaves = 2,
  hands = "right",
  startOctave = 4,
  shape = "asc",
  stepsPerBeat = 4,
  level,
  timeSignature = "4/4",
  bpm,
} = {}) {
  const scale = getScale(tonic, mode) ?? [];
  const base = midiOf(tonic, startOctave);
  const tonicPc = NOTE_TO_PC[tonic] ?? 0;

  // Cada nome da escala é a distância, em semitons, que ele está acima da
  // tônica — é assim que a escala sobe de oitava em oitava.
  const offsets = scale.map(
    (name) => ((NOTE_TO_PC[name] ?? tonicPc) - tonicPc + 12) % 12,
  );

  const count = shape === "asc-desc-3" ? 3 : Math.max(1, Math.trunc(Number(octaves) || 1));
  const up = [];

  for (let octave = 0; octave < count; octave += 1) {
    for (const offset of offsets) up.push(base + OCTAVE * octave + offset);
  }

  // A tônica de cima fecha a última oitava: duas oitavas são 7 + 8 alturas.
  if (offsets.length > 0) up.push(base + OCTAVE * count);

  const heights = shapeHeights(up, shape);
  const noteDur = Math.max(1, Math.round(stepsPerBeat / 2));
  const barLength = beatsPerBar(timeSignature) * stepsPerBeat;
  const bars = Math.max(1, Math.ceil((heights.length * noteDur) / barLength));
  const modeLabel = mode === "minor" ? "menor" : "maior";

  return makePattern({
    id,
    title,
    level,
    tonic,
    mode,
    timeSignature,
    bpm,
    stepsPerBeat,
    bars,
    voices: buildVoices(heights, hands, noteDur),
    chords: [],
    tags: ["escala", modeLabel],
    description: `Escala ${modeLabel} de ${count} oitava${count > 1 ? "s" : ""}${shape === "asc" ? "" : ", ida e volta"}.`,
  });
}

/**
 * Um arpejo na grade.
 *
 * O acorde sai de `chordTones` e passa pela **inversão clássica**: as `k`
 * alturas mais graves sobem uma oitava e vão para o fim da lista. Depois a
 * inversão é repetida, uma oitava acima, quantas vezes o arpejo pedir.
 *
 * As mãos seguem a mesma regra da escala: `both` põe a esquerda uma oitava
 * abaixo da direita, e `left` sozinha sai na oitava pedida.
 *
 * @param {Object} options
 * @param {string} options.id
 * @param {string} options.title
 * @param {string} [options.tonic="C"] Tônica em ASCII.
 * @param {string} [options.type="maj"] Tipo do acorde.
 * @param {number} [options.octaves=1] Quantas oitavas o arpejo cobre.
 * @param {"right"|"left"|"both"} [options.hands="right"]
 * @param {number} [options.inversion=0] Graus de inversão (1 = primeira).
 * @param {number} [options.startOctave=4] Oitava da fundamental (C4 = 60).
 * @param {number} [options.stepsPerBeat=4]
 * @param {string} [options.level]
 * @param {string} [options.timeSignature="4/4"]
 * @param {number} [options.bpm]
 * @returns {Object} O padrão do arpejo.
 */
export function arpeggioPattern({
  id,
  title,
  tonic = "C",
  type = "maj",
  octaves = 1,
  hands = "right",
  inversion = 0,
  startOctave = 4,
  stepsPerBeat = 4,
  level,
  timeSignature = "4/4",
  bpm,
} = {}) {
  const root = midiOf(tonic, startOctave);
  const tones = invertChord(chordTones(root, type), inversion);
  const count = Math.max(1, Math.trunc(Number(octaves) || 1));
  const heights = [];

  for (let octave = 0; octave < count; octave += 1) {
    for (const tone of tones) heights.push(tone + OCTAVE * octave);
  }

  const noteDur = Math.max(1, Math.round(stepsPerBeat / 2));
  const barLength = beatsPerBar(timeSignature) * stepsPerBeat;
  const bars = Math.max(1, Math.ceil((heights.length * noteDur) / barLength));

  return makePattern({
    id,
    title,
    level,
    tonic,
    timeSignature,
    bpm,
    stepsPerBeat,
    bars,
    voices: buildVoices(heights, hands, noteDur),
    chords: [],
    tags: ["arpejo", type],
    description: `Arpejo de ${type}.`,
  });
}

/**
 * A levada de cada estilo, na grade.
 *
 * O esqueleto é o mesmo para todos: uma grade de compassos, a mão esquerda
 * com a fundamental e a quinta, a mão direita com o acorde em bloco. O que
 * muda de estilo para estilo é **quando** cada mão toca — e é isso que está
 * na tabela.
 *
 * As posições estão em passos de semicolcheia (16 por compasso de 4/4):
 *
 * | estilo  | mão esquerda            | mão direita          | swing |
 * |---------|-------------------------|----------------------|-------|
 * | bossa   | fundamental 0, quinta 8 | acorde 6 e 14        | 0     |
 * | samba   | fundamental 0, quinta 2 | acorde 4 e 12        | 0     |
 * | blues   | fundamental 0, quinta 8 | acorde 4 e 12        | 0,66  |
 * | pop     | fundamental 0 e 8, quinta 4 e 12 | acorde 4 e 12 | 0     |
 * | stride  | fundamental 0 e 8       | acorde 4 e 12        | 0     |
 *
 * @type {Record<string, { swing: number, left: Array<Object>, right: Array<Object> }>}
 */
const LEVADA_RHYTHMS = {
  // Bossa: o baixo segura a fundamental no 1 e a quinta no 3; o acorde entra
  // no contratempo do 2 e do 4.
  bossa: {
    swing: 0,
    left: [
      { step: 0, dur: 8, pitch: "root" },
      { step: 8, dur: 8, pitch: "fifth" },
    ],
    right: [
      { step: 6, dur: 2 },
      { step: 14, dur: 2 },
    ],
  },
  // Samba: o baixo é um par de colcheias (fundamental e quinta) e o acorde
  // entra no 2 e no 4.
  samba: {
    swing: 0,
    left: [
      { step: 0, dur: 2, pitch: "root" },
      { step: 2, dur: 2, pitch: "fifth" },
    ],
    right: [
      { step: 4, dur: 2 },
      { step: 12, dur: 2 },
    ],
  },
  // Blues: o baixo é a fundamental no 1 e a quinta no 3, e a mão direita
  // comping nos tempos 2 e 4 com o balanço do swing.
  blues: {
    swing: 0.66,
    left: [
      { step: 0, dur: 4, pitch: "root" },
      { step: 8, dur: 4, pitch: "fifth" },
    ],
    right: [
      { step: 4, dur: 2 },
      { step: 12, dur: 2 },
    ],
  },
  // Pop: o baixo alterna fundamental e quinta nas semínimas; o acorde vem
  // nos tempos 2 e 4.
  pop: {
    swing: 0,
    left: [
      { step: 0, dur: 4, pitch: "root" },
      { step: 4, dur: 4, pitch: "fifth" },
      { step: 8, dur: 4, pitch: "root" },
      { step: 12, dur: 4, pitch: "fifth" },
    ],
    right: [
      { step: 4, dur: 4 },
      { step: 12, dur: 4 },
    ],
  },
  // Stride: a esquerda toca **uma** nota grave por meio compasso e a direita
  // responde com o acorde, duas oitavas acima do baixo.
  stride: {
    swing: 0,
    left: [
      { step: 0, dur: 4, pitch: "root" },
      { step: 8, dur: 4, pitch: "root" },
    ],
    right: [
      { step: 4, dur: 4 },
      { step: 12, dur: 4 },
    ],
  },
};

/**
 * Uma levada na grade.
 *
 * A fundamental e a quinta ficam na mão esquerda; o acorde em bloco fica na
 * mão direita, duas oitavas acima da fundamental — no stride é esse salto que
 * faz a levada ser stride.
 *
 * @param {Object} options
 * @param {string} options.id
 * @param {string} options.title
 * @param {string} [options.style="bossa"] "bossa", "samba", "blues", "pop" ou "stride".
 * @param {number} [options.rootMidi=36] Altura da fundamental (36 = Dó2).
 * @param {number} [options.bars=1]
 * @param {string} [options.level]
 * @param {number} [options.bpm]
 * @param {string} [options.timeSignature="4/4"]
 * @param {number} [options.stepsPerBeat=4]
 * @param {number} [options.swing] Sobrepõe o swing do estilo.
 * @param {string} [options.voicing="maj7"] Tipo do acorde da mão direita.
 * @returns {Object} O padrão da levada.
 */
export function levadaPattern({
  id,
  title,
  style = "bossa",
  rootMidi = 36,
  bars = 1,
  level,
  bpm,
  timeSignature = "4/4",
  stepsPerBeat = 4,
  swing,
  voicing = "maj7",
} = {}) {
  const rhythm = LEVADA_RHYTHMS[style] ?? LEVADA_RHYTHMS.bossa;
  const root = Math.round(Number(rootMidi) || 0);
  const barLength = beatsPerBar(timeSignature) * stepsPerBeat;
  const count = Math.max(1, Math.trunc(Number(bars) || 1));

  // O acorde da direita vive no registro médio: duas oitavas acima da
  // fundamental, para que as duas mãos nunca se atropelem.
  const chord = chordTones(root + 2 * OCTAVE, voicing);

  const left = [];
  const right = [];

  for (let bar = 0; bar < count; bar += 1) {
    const base = bar * barLength;

    for (const item of rhythm.left) {
      left.push({
        step: base + toStep(item.step, barLength),
        dur: toDur(item.dur, barLength),
        midi: item.pitch === "fifth" ? root + FIFTH : root,
      });
    }

    for (const item of rhythm.right) {
      right.push({
        step: base + toStep(item.step, barLength),
        dur: toDur(item.dur, barLength),
        midi: [...chord],
      });
    }
  }

  return makePattern({
    id,
    title,
    level,
    tonic: PC_TO_NAME[pitchClass(root)],
    timeSignature,
    bpm,
    stepsPerBeat,
    bars: count,
    swing: swing ?? rhythm.swing,
    voices: [
      { hand: "left", notes: left },
      { hand: "right", notes: right },
    ],
    chords: [],
    tags: ["levada", style],
    description: `Levada ${style}.`,
  });
}

/**
 * Os graus de cada cadência, na ordem em que soam.
 *
 * @type {Record<string, string[]>}
 */
const CADENCES = {
  "I-IV-V-I": ["I", "IV", "V", "I"],
  "ii-V-I": ["ii", "V", "I"],
  "V-I": ["V", "I"],
  plagal: ["IV", "I"],
  deceptiva: ["V", "vi"],
};

/**
 * Cada grau: quanto ele está acima da tônica e qual é a qualidade do acorde.
 *
 * @type {Record<string, { offset: number, type: string }>}
 */
const DEGREES = {
  I: { offset: 0, type: "maj" },
  ii: { offset: 2, type: "min" },
  III: { offset: 4, type: "maj" },
  IV: { offset: 5, type: "maj" },
  V: { offset: 7, type: "maj" },
  vi: { offset: 9, type: "min" },
  "vii°": { offset: 11, type: "dim" },
};

/**
 * Uma cadência na grade.
 *
 * Cada acorde ocupa um compasso: a mão esquerda toca a fundamental e a
 * direita o acorde em bloco. O símbolo do acorde (`chords`) é só o rótulo
 * acima do pentagrama — as alturas estão nas vozes.
 *
 * @param {Object} options
 * @param {string} options.id
 * @param {string} options.title
 * @param {"I-IV-V-I"|"ii-V-I"|"V-I"|"plagal"|"deceptiva"} [options.type="I-IV-V-I"]
 * @param {number} [options.rootMidi=36] Altura da tônica (36 = Dó2).
 * @param {string} [options.level]
 * @param {number} [options.bpm]
 * @param {string} [options.timeSignature="4/4"]
 * @param {number} [options.stepsPerBeat=4]
 * @returns {Object} O padrão da cadência.
 */
export function cadencePattern({
  id,
  title,
  type = "I-IV-V-I",
  rootMidi = 36,
  level,
  bpm,
  timeSignature = "4/4",
  stepsPerBeat = 4,
} = {}) {
  const degrees = CADENCES[type] ?? CADENCES["I-IV-V-I"];
  const root = Math.round(Number(rootMidi) || 0);
  const barLength = beatsPerBar(timeSignature) * stepsPerBeat;

  const chords = [];
  const left = [];
  const right = [];

  degrees.forEach((degree, index) => {
    const info = DEGREES[degree];
    const chordRoot = root + info.offset;
    const step = index * barLength;

    chords.push({
      step,
      dur: barLength,
      symbol: PC_TO_NAME[pitchClass(chordRoot)],
    });
    left.push({ step, dur: barLength, midi: chordRoot });
    right.push({
      step,
      dur: barLength,
      midi: chordTones(chordRoot + 2 * OCTAVE, info.type),
    });
  });

  return makePattern({
    id,
    title,
    level,
    tonic: PC_TO_NAME[pitchClass(root)],
    timeSignature,
    bpm,
    stepsPerBeat,
    bars: degrees.length,
    voices: [
      { hand: "left", notes: left },
      { hand: "right", notes: right },
    ],
    chords,
    tags: ["cadência", type],
    description: `Cadência ${type}.`,
  });
}

/**
 * Uma leitura rítmica na grade.
 *
 * `figures` é uma lista de durações em **semínimas** (1 = semínima,
 * 2 = mínima). Cada figura vira uma nota sem altura — o exercício é ler o
 * ritmo, não tocar uma nota específica. A célula de figuras se repete até
 * fechar o compasso.
 *
 * @param {Object} options
 * @param {string} options.id
 * @param {string} options.title
 * @param {number[]} [options.figures=[]] Durações em semínimas.
 * @param {number} [options.bars=1]
 * @param {"right"|"left"|"extra"} [options.hand="right"]
 * @param {string} [options.level]
 * @param {number} [options.bpm]
 * @param {string} [options.timeSignature="4/4"]
 * @param {number} [options.stepsPerBeat=4]
 * @returns {Object} O padrão da leitura.
 */
export function rhythmPattern({
  id,
  title,
  figures = [],
  bars = 1,
  hand = "right",
  level,
  bpm,
  timeSignature = "4/4",
  stepsPerBeat = 4,
} = {}) {
  const cell = (Array.isArray(figures) ? figures : [])
    .map(Number)
    .filter((figure) => Number.isFinite(figure) && figure > 0);
  const barLength = beatsPerBar(timeSignature) * stepsPerBeat;
  const count = Math.max(1, Math.trunc(Number(bars) || 1));

  const notes = [];

  for (let bar = 0; bar < count; bar += 1) {
    const limit = (bar + 1) * barLength;
    let step = bar * barLength;
    let index = 0;

    while (cell.length > 0 && step < limit) {
      const dur = Math.max(
        1,
        Math.round((cell[index % cell.length] * stepsPerBeat) / 2),
      );

      // A figura que não cabe no que resta do compasso fica de fora: o
      // silêncio do fim da barra é mais fiel que uma nota cortada.
      if (step + dur > limit) break;

      notes.push({ step, dur, midi: [] });
      step += dur;
      index += 1;
    }
  }

  return makePattern({
    id,
    title,
    level,
    timeSignature,
    bpm,
    stepsPerBeat,
    bars: count,
    voices: [
      { hand: HANDS.includes(hand) ? hand : "right", notes },
    ],
    chords: [],
    tags: ["leitura"],
    description: "Leitura rítmica.",
  });
}

/**
 * As alturas MIDI de um acorde a partir dos nomes das notas.
 *
 * As notas de uma tríade ou tétrade ficam na mesma oitava da fundamental,
 * exceto quando a nota é mais grave que a fundamental (a 7ª de um acorde de
 * sétima, por exemplo) — nesse caso ela sobe uma oitava.
 *
 * @param {string[]} notes Nomes das notas, da fundamental para cima.
 * @param {number} octave Oitava da fundamental (4 = a do meio).
 * @returns {number[]}
 */
function chordMidiFromNames(notes, octave) {
  if (!Array.isArray(notes) || notes.length === 0) return [];

  const rootPc = NOTE_TO_PC[notes[0]] ?? 0;

  return notes.map((name) => {
    const pc = NOTE_TO_PC[name] ?? 0;
    const noteOctave = pc < rootPc ? octave + 1 : octave;
    return midiOf(name, noteOctave);
  });
}

/**
 * Uma progressão da biblioteca na grade.
 *
 * Cada acorde ocupa um compasso (ou uma fração dele, quando há mais compassos
 * que acordes). A mão esquerda toca a fundamental uma oitava abaixo; a direita
 * toca as demais notas do acorde. O símbolo vai em `chords`.
 *
 * @param {Object} options
 * @param {string} options.id
 * @param {string} options.title
 * @param {string} [options.progressionId] Id da progressão na biblioteca.
 * @param {string} [options.tonic="C"]
 * @param {"major"|"minor"} [options.mode="major"]
 * @param {number} [options.bars=1]
 * @param {string} [options.level]
 * @param {number} [options.bpm]
 * @param {string} [options.timeSignature="4/4"]
 * @param {number} [options.stepsPerBeat=4]
 * @returns {Object} O padrão da progressão.
 */
export function progressionPattern({
  id,
  title,
  progressionId,
  tonic = "C",
  mode = "major",
  bars = 1,
  level,
  bpm,
  timeSignature = "4/4",
  stepsPerBeat = 4,
} = {}) {
  const progression = getProgression(progressionId);
  const chords = buildProgressionChords(progression, tonic, mode);
  const barLength = beatsPerBar(timeSignature) * stepsPerBeat;
  const count = Math.max(1, Math.trunc(Number(bars) || 1));
  const total = Math.max(chords.length, 1);

  const left = [];
  const right = [];
  const symbols = [];

  chords.forEach((chord, index) => {
    const measure = Math.min(count - 1, Math.floor((index * count) / total));
    const step = measure * barLength;
    const rootName = chord.notes[0] ?? tonic;
    const rootMidi = midiOf(rootName, DEFAULT_OCTAVE);

    left.push({ step, dur: barLength, midi: rootMidi - OCTAVE });
    right.push({
      step,
      dur: barLength,
      midi: chordMidiFromNames(chord.notes, DEFAULT_OCTAVE),
    });
    symbols.push({ step, dur: barLength, symbol: chord.symbol });
  });

  return makePattern({
    id,
    title,
    level,
    tonic,
    mode,
    timeSignature,
    bpm,
    stepsPerBeat,
    bars: count,
    voices: [
      { hand: "left", notes: left },
      { hand: "right", notes: right },
    ],
    chords: symbols,
    tags: ["progressão"],
    description: `Progressão ${progression?.name ?? progressionId ?? ""}.`,
  });
}
