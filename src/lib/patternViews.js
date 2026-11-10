/**
 * As quatro vistas derivadas do `Pattern` (motor de partitura — Lote 1).
 *
 * Um `Pattern` é o dado; as quatro vistas são quatro leituras dele:
 * - **eventos** — o que o áudio agenda;
 * - **pentagrama** — o que o desenho da partitura escreve;
 * - **notas caindo** — o que a vista de notas caindo desce;
 * - **grade** — o que a grade rítmica da levada mostra.
 *
 * Por que quatro funções separadas e não uma?
 * Porque cada tela quer um formato diferente, mas todas precisam dizer a
 * mesma coisa: o áudio, o pentagrama, as notas caindo e a grade têm de
 * concordar no passo e na hora de cada nota. Se uma delas calculasse o
 * tempo por conta própria, o som e a imagem começariam a andar juntos mas
 * não iguais — e o que se ouve deixaria de bater com o que se vê.
 *
 * Por isso as quatro passam pelas mesmas duas medidas:
 * - `stepTimeSeconds` — o tempo de um passo, com o swing já aplicado;
 * - `patternNotes` — as alturas, uma entrada por altura (acorde de três
 *   notas são três entradas; nota sem altura é uma entrada só, com a
 *   lista de alturas vazia).
 *
 * Nada aqui toca som nem desenha: são dados puros, prontos para quem
 * quiser usar.
 */

import {
  PATTERN_TIME_SIGNATURES,
  effectiveStep,
  patternNotes,
  stepsPerBar,
  totalSteps,
} from "./pattern.js";

/** Andamento usado quando ninguém informa um BPM válido. */
const DEFAULT_BPM = 80;

/** Milissegundos por segundo — a grade do tempo do desenho. */
const MS_PER_SECOND = 1000;

/**
 * A altura de uma nota, ou `null` quando ela não tem altura.
 *
 * Uma leitura rítmica não tem pitch: a altura vira `null` e quem desenha
 * decide que ali vai a linha rítmica (pentagrama) ou o traço (grade).
 *
 * @param {{ midi: number[] }} note
 * @returns {number|null}
 */
function heightOf(note) {
  return note.midi.length > 0 ? note.midi[0] : null;
}

/**
 * O andamento a usar no cálculo do tempo.
 *
 * Vence o BPM que o chamador passou; na falta dele (ou quando ele não
 * serve), vale o BPM do próprio padrão.
 *
 * @param {Pattern} pattern
 * @param {number} bpm
 * @returns {number}
 */
function resolveBpm(pattern, bpm) {
  for (const candidate of [bpm, pattern?.bpm]) {
    const value = Number(candidate);

    if (Number.isFinite(value) && value > 0) return value;
  }

  return DEFAULT_BPM;
}

/**
 * O tempo absoluto de um passo, em segundos desde o começo.
 *
 * Esta é a medida que as quatro vistas compartilham: um passo vira tempo, e
 * o swing entra dentro dele por `effectiveStep` — por isso as quatro vistas
 * não podem discordar do horário de uma nota.
 *
 * O transporte também usa esta função para **reancorar** o resto do padrão
 * quando o andamento muda no meio da música: o passo corrente vira a nova
 * âncora e os eventos seguintes são recalculados a partir daqui.
 *
 * @param {Pattern} pattern
 * @param {number} step
 * @param {number} bpm
 * @returns {number}
 */
export function stepTimeSeconds(pattern, step, bpm) {
  const secondsPerBeat = 60 / resolveBpm(pattern, bpm);
  const stepsPerBeat = Number(pattern?.stepsPerBeat) || 4;

  return (effectiveStep(pattern, step) / stepsPerBeat) * secondsPerBeat;
}

/**
 * Os eventos de áudio do padrão, um por altura.
 *
 * Um acorde de três notas vira três eventos: cada altura tem o seu tempo,
 * a sua duração e a sua velocidade. O `timeSec` é o instante em que a nota
 * soa; o `durSec` é quanto tempo ela dura — que, com swing, não é
 * simplesmente `dur × passo`, e sim a diferença entre o fim deslocado e o
 * início deslocado.
 *
 * Uma nota sem altura (leitura rítmica) não vira evento: não há altura
 * para soar. Ela continua visível nas vistas de desenho.
 *
 * @param {Pattern} pattern
 * @param {number} bpm
 * @returns {Array<{
 *   timeSec: number,
 *   midi: number,
 *   durSec: number,
 *   vel: number,
 *   hand: string,
 *   step: number,
 *   accent: boolean,
 * }>}
 */
export function patternToEvents(pattern, bpm) {
  return patternNotes(pattern)
    // Nota sem altura não tem o que soar: ela vive no desenho, não no áudio.
    .filter((note) => heightOf(note) !== null)
    .map((note) => {
      const startSec = stepTimeSeconds(pattern, note.step, bpm);
      const endSec = stepTimeSeconds(pattern, note.step + note.dur, bpm);

      return {
        timeSec: startSec,
        midi: heightOf(note),
        durSec: endSec - startSec,
        vel: note.vel,
        hand: note.hand,
        step: note.step,
        accent: note.accent,
      };
    });
}

/**
 * O que o pentagrama vai escrever.
 *
 * Sai sempre com os dois pentagramas do piano — `left` primeiro, `right`
 * depois — mesmo quando uma das mãos não tem nota nenhuma (aí a lista de
 * notas vai vazia, e o desenho decide o que fazer com um pentagrama mudo).
 *
 * O compasso escrito é o mesmo que a grade contou: um compasso fora da
 * lista do modelo é tratado como 4/4, como em `pattern.js`.
 *
 * Como na grade, uma nota que atravessa a barra continua com o passo e a
 * duração que tinha: quem atravessa a barra é o desenho, não o dado.
 *
 * Uma nota sem altura (leitura rítmica) entra com `midi: null`: o
 * pentagrama escreve a linha rítmica e não a cabeça de nota.
 *
 * @param {Pattern} pattern
 * @returns {{
 *   timeSignature: string,
 *   key: { tonic: string|null, mode: string|null },
 *   staves: Array<{
 *     hand: string,
 *     notes: Array<{ step: number, dur: number, midi: number|null, tie: string|null }>,
 *   }>,
 *   chords: Array<{ step: number, symbol: string }>,
 * }}
 */
export function patternToStaff(pattern) {
  const staves = [
    { hand: "left", notes: [] },
    { hand: "right", notes: [] },
  ];

  for (const note of patternNotes(pattern)) {
    // A partitura é um grande pentagrama de duas linhas: uma voz fora do
    // par (`extra`) entra na linha de cima — ela não pode sumir do desenho.
    const staff = note.hand === "left" ? staves[0] : staves[1];

    staff.notes.push({
      step: note.step,
      dur: note.dur,
      midi: heightOf(note),
      tie: note.tie,
    });
  }

  const chords = Array.isArray(pattern?.chords) ? pattern.chords : [];

  return {
    timeSignature: PATTERN_TIME_SIGNATURES.includes(pattern?.timeSignature)
      ? pattern.timeSignature
      : "4/4",
    key: {
      tonic: pattern?.tonic || null,
      mode: pattern?.mode || null,
    },
    staves,
    chords: chords.map((chord) => ({
      step: Number(chord?.step) || 0,
      symbol: String(chord?.symbol ?? ""),
    })),
  };
}

/**
 * As notas caindo, em milissegundos.
 *
 * É a mesma lista de eventos com as unidades trocadas: a vista de notas
 * caindo trabalha em milissegundos, o áudio em segundos.
 *
 * @param {Pattern} pattern
 * @param {number} bpm
 * @returns {Array<{
 *   midi: number,
 *   startMs: number,
 *   durMs: number,
 *   hand: string,
 *   step: number,
 * }>}
 */
export function patternToFalling(pattern, bpm) {
  return patternToEvents(pattern, bpm).map((event) => ({
    midi: event.midi,
    startMs: event.timeSec * MS_PER_SECOND,
    durMs: event.durSec * MS_PER_SECOND,
    hand: event.hand,
    step: event.step,
  }));
}

/**
 * A grade rítmica da levada.
 *
 * `columns` tem exatamente `totalSteps` posições: a coluna do passo `n`
 * lista as alturas que **começam** naquele passo. Uma nota que atravessa a
 * barra fica só na coluna em que começou — ela não invade o compasso
 * seguinte, e nenhum passo se perde na conta.
 *
 * Uma nota sem altura (leitura rítmica) entra na coluna com `midi: null`:
 * a grade mostra o traço do ritmo, sem linha de altura.
 *
 * @param {Pattern} pattern
 * @returns {{
 *   stepsPerBar: number,
 *   totalSteps: number,
 *   columns: Array<Array<{ hand: string, midi: number|null }>>,
 * }}
 */
export function patternToGrid(pattern) {
  const total = totalSteps(pattern);
  const columns = Array.from({ length: total }, () => []);

  for (const note of patternNotes(pattern)) {
    // Nota que começa depois da grade não cabe em coluna nenhuma.
    if (note.step >= total) continue;

    columns[note.step].push({ hand: note.hand, midi: heightOf(note) });
  }

  return {
    stepsPerBar: stepsPerBar(pattern),
    totalSteps: total,
    columns,
  };
}
