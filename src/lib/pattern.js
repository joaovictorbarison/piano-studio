/**
 * Modelo canônico de partitura tocável (motor de partitura — Lote 1).
 *
 * Um `Pattern` é a **grade rítmica** que alimenta as quatro vistas do motor:
 * pentagrama, notas caindo, grade de levada e áudio. As quatro saem do mesmo
 * modelo, então um conserto no dado arruma as quatro de uma vez.
 *
 * Por que uma grade de passos e não notação musical?
 * Porque a grade é o denominador comum: o passo 4 é o mesmo para a mão
 * esquerda e para a direita, e é dele que saem o pentagrama, o áudio e a
 * grade visual. A notação fina (ligadura, articulação, dinâmica) fica para
 * depois, no campo opcional `notation` de cada nota.
 *
 * Um `Pattern` não sabe o que é. "Escala maior", "Bossa" e "Cadência" são
 * `tags`: quem manda no conteúdo é a camada de dados, não o motor.
 *
 * Geometria da grade:
 * - `timeSignature` diz quantos **tempos** tem o compasso;
 * - `stepsPerBeat` diz quantos **passos** tem cada tempo (4 = semicolcheias);
 * - a grade inteira tem `bars × beatsPerBar × stepsPerBeat` passos.
 *
 * Tudo aqui é dado puro: nenhuma função toca som, mede tempo nem desenha.
 */

/**
 * Uma nota (ou acorde) dentro de um `Pattern`.
 *
 * @typedef {Object} PatternNote
 * @property {number} step         Índice do primeiro passo (0 = início do compasso 1).
 * @property {number} dur          Duração em passos.
 * @property {number[]} midi       Alturas; lista vazia = leitura rítmica (sem altura).
 * @property {number} vel          Velocidade de 0 a 1.
 * @property {boolean} accent      Acento — o mesmo vocabulário dos grooves.
 * @property {number|null} every   Toca só a cada N compassos (null = sempre).
 * @property {"start"|"stop"|null} tie Ligadura que atravessa compasso.
 * @property {string|null} notation Reenquadramento opcional ("staccato", "accent"…).
 */

/**
 * Uma voz dentro de um `Pattern`.
 *
 * @typedef {Object} PatternVoice
 * @property {"left"|"right"|"extra"} hand
 * @property {PatternNote[]} notes
 */

/**
 * Símbolo de acorde exibido acima do pentagrama.
 *
 * O acorde não gera nota: as notas estão escritas à mão na voz, o símbolo é
 * só o rótulo.
 *
 * @typedef {Object} PatternChord
 * @property {number} step
 * @property {number} dur
 * @property {string} symbol
 */

/**
 * O modelo completo.
 *
 * @typedef {Object} Pattern
 * @property {string} id
 * @property {string} title
 * @property {"iniciante"|"basico"|"intermediario"|"avancado"} level
 * @property {string|null} tonic   Tônica em ASCII: "C", "F#", "Bb".
 * @property {string|null} mode    "major", "minor" ou nome modal.
 * @property {"2/4"|"3/4"|"4/4"|"3/8"|"9/8"} timeSignature
 * @property {number} bpm
 * @property {number} stepsPerBeat Subdivisão do tempo (4 = semicolcheias; 3 = terças).
 * @property {number} bars
 * @property {number} swing        0 = reto; 0,66 = swing (mesma semântica de `applySwing`).
 * @property {string|null} grooveId Groove de bateria que acompanha.
 * @property {PatternVoice[]} voices
 * @property {PatternChord[]} chords
 * @property {string[]} tags
 * @property {string} description
 */

/** Níveis de experiência aceitos pelo modelo. */
export const PATTERN_LEVELS = [
  "iniciante",
  "basico",
  "intermediario",
  "avancado",
];

/** Compassos aceitos pelo modelo. */
export const PATTERN_TIME_SIGNATURES = ["2/4", "3/4", "4/4", "3/8", "9/8"];

/** Altura mais grave do piano (A0). */
export const MIN_MIDI = 21;

/** Altura mais aguda do piano (C8). */
export const MAX_MIDI = 108;

/** Mãos possíveis numa voz. */
const HANDS = ["left", "right", "extra"];

/** Tipos de ligadura que atravessam compasso. */
const TIE_KINDS = ["start", "stop"];

const DEFAULT_BPM = 80;
const MIN_BPM = 40;
const MAX_BPM = 220;
const MAX_SWING = 0.75;

/** Casas decimais guardadas na posição do passo. */
const STEP_PRECISION = 1e6;

/**
 * Tira o ruído de ponto flutuante da posição do passo.
 *
 * Sem isso, `4 + 0,66 × 4` vira 6,640000000000001: um erro de meio
 * bilionésimo que ninguém quer ver no desenho nem no agendamento do áudio.
 * O swing é um valor de "feeling" (duas casas), então arredondar aqui não
 * perde nada.
 *
 * @param {number} value
 * @returns {number}
 */
function roundStep(value) {
  return Math.round(value * STEP_PRECISION) / STEP_PRECISION;
}

/**
 * Mantém um número dentro dos limites, com reserva quando o valor não serve.
 *
 * @param {unknown} value
 * @param {number} min
 * @param {number} max
 * @param {number} fallback
 * @returns {number}
 */
function clamp(value, min, max, fallback) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return fallback;

  return Math.min(max, Math.max(min, numeric));
}

/**
 * Converte uma altura (ou lista de alturas) em inteiros válidos.
 *
 * Aceita número solto (`60`) e lista (`[60, 64]`). O que não for número
 * some. Uma nota sem altura é legítima: leitura rítmica não tem pitch.
 *
 * @param {unknown} value
 * @returns {number[]}
 */
function normalizeMidiList(value) {
  const list = Array.isArray(value) ? value : [value];
  const midis = [];

  for (const item of list) {
    if (typeof item !== "number" && typeof item !== "string") continue;
    if (item === "") continue;

    const midi = Number(item);
    if (Number.isFinite(midi)) midis.push(Math.round(midi));
  }

  return midis;
}

/**
 * Normaliza uma nota da grade.
 *
 * @param {unknown} note
 * @returns {PatternNote}
 */
function normalizeNote(note) {
  const source = note && typeof note === "object" ? note : {};
  const step = Math.trunc(Number(source.step));
  const dur = Math.trunc(Number(source.dur));
  const every = Math.trunc(Number(source.every));

  return {
    step: Number.isFinite(step) && step > 0 ? step : 0,
    dur: Number.isFinite(dur) && dur >= 1 ? dur : 1,
    midi: normalizeMidiList(source.midi),
    vel: clamp(source.vel, 0, 1, 0.8),
    accent: Boolean(source.accent),
    every: Number.isFinite(every) && every >= 1 ? every : null,
    tie: TIE_KINDS.includes(source.tie) ? source.tie : null,
    notation:
      typeof source.notation === "string" && source.notation.trim()
        ? source.notation.trim()
        : null,
  };
}

/**
 * Normaliza uma voz (mão esquerda, direita ou extra).
 *
 * @param {unknown} voice
 * @returns {PatternVoice}
 */
function normalizeVoice(voice) {
  const source = voice && typeof voice === "object" ? voice : {};
  const notes = Array.isArray(source.notes) ? source.notes : [];

  return {
    hand: HANDS.includes(source.hand) ? source.hand : "right",
    notes: notes.map(normalizeNote),
  };
}

/**
 * Normaliza um símbolo de acorde.
 *
 * @param {unknown} chord
 * @returns {PatternChord}
 */
function normalizeChord(chord) {
  const source = chord && typeof chord === "object" ? chord : {};
  const step = Math.trunc(Number(source.step));
  const dur = Math.trunc(Number(source.dur));

  return {
    step: Number.isFinite(step) && step > 0 ? step : 0,
    dur: Number.isFinite(dur) && dur >= 1 ? dur : 1,
    symbol: typeof source.symbol === "string" ? source.symbol.trim() : "",
  };
}

/**
 * Quantos tempos tem o compasso escolhido.
 *
 * Só os compassos de `PATTERN_TIME_SIGNATURES` são reconhecidos; qualquer
 * outro (como "6/8") cai no 4/4, que é o compasso padrão do app. O tempo é
 * contado em semínimas: compassos de colcheia (x/8) valem `(x * 4) / 8`,
 * então 3/8 tem 1,5 tempo e 9/8 tem 4,5 tempos.
 *
 * @param {string} signature
 * @returns {number}
 */
export function beatsPerBar(signature) {
  if (!PATTERN_TIME_SIGNATURES.includes(signature)) return 4;

  const [numerador, denominador] = signature.split("/").map((parte) =>
    parseInt(parte, 10),
  );
  if (
    !Number.isFinite(numerador) ||
    numerador <= 0 ||
    !Number.isFinite(denominador) ||
    denominador <= 0
  ) {
    return 4;
  }

  return (numerador * 4) / denominador;
}

/**
 * Quantos passos tem um compasso.
 *
 * @param {Pattern} pattern
 * @returns {number}
 */
export function stepsPerBar(pattern) {
  return (
    beatsPerBar(pattern?.timeSignature) * (Number(pattern?.stepsPerBeat) || 4)
  );
}

/**
 * Quantos passos tem o padrão inteiro.
 *
 * @param {Pattern} pattern
 * @returns {number}
 */
export function totalSteps(pattern) {
  return (Number(pattern?.bars) || 1) * stepsPerBar(pattern);
}

/**
 * Tempo, em segundos, da origem do passo dado (mesma regra de
 * `stepTimeSeconds`, de um ângulo só).
 */
function timeOfStep(pattern, step, bpm) {
  const stepsPerBeat = Number(pattern?.stepsPerBeat) || 4;
  const secondsPerBeat = 60 / (Number(bpm) || 80);

  return (effectiveStep(pattern, step) / stepsPerBeat) * secondsPerBeat;
}

/**
 * O maior passo cuja origem está em ou antes de `seconds`.
 *
 * Inverte a relação de `timeOfStep` por busca binária, monotônica mesmo
 * com swing (o swing só empurra passos para frente).
 *
 * @param {Object} pattern
 * @param {number} bpm
 * @param {number} seconds  Segundos desde o início do padrão.
 * @returns {number} índice do passo (ou `totalSteps` se o padrão acabou).
 */
export function stepAtTime(pattern, bpm, seconds) {
  const total = totalSteps(pattern);
  const sec = Number(seconds);

  if (!Number.isFinite(sec) || sec <= 0) return 0;
  if (timeOfStep(pattern, total, bpm) <= sec) return total;

  let lo = 0;
  let hi = total;

  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;

    if (timeOfStep(pattern, mid, bpm) <= sec) {
      lo = mid;
    } else {
      hi = mid - 1;
    }
  }

  return lo;
}

/**
 * Variante **fracionária** de `stepAtTime` (não altera `stepAtTime`, usada em
 * outros lugares): devolve `passo inteiro + fração linear dentro do passo`,
 * para **posicionamento em tempo real** sem arredondar.
 *
 * `lo = stepAtTime(pattern, bpm, seconds)` (inteiro, clampado `[0, total]`;
 * mesma regra de não-finito/`<=0 → 0`). Se `lo < total`:
 *
 * ```
 * frac = (seconds - timeOfStep(lo)) / (timeOfStep(lo + 1) - timeOfStep(lo))
 * ```
 *
 * e resultado `lo + frac`, com `frac ∈ [0,1)`. **Clampa `[0, totalSteps]`**
 * (não extrapola). Se o intervalo `[lo, lo+1]` não avança no tempo
 * (`span ≤ 0`, possível com arredondamento/swing) ou `lo ≥ total`, devolve
 * `lo`/`total`. **Swing-safe monotônico:** `timeOfStep` é monotônico
 * não-decrescente (swing só empurra passos para frente) e `lo` é monotônico,
 * então a saída não decresce. **Sem drift:** entrada igual → saída igual;
 * fronteira exata de passo não deixa resíduo fracionário. `stepAtTime` fica
 * intocado. Mesma base `timeOfStep` (já aplica `effectiveStep`/swing).
 *
 * @param {Object} pattern
 * @param {number} bpm
 * @param {number} seconds  Segundos desde o início do padrão.
 * @returns {number} passo real-time (`lo + frac`), `0` se não-finito/`<=0`,
 *   clampado `[0, totalSteps]`.
 */
export function stepAtTimeFractional(pattern, bpm, seconds) {
  const total = totalSteps(pattern);
  const sec = Number(seconds);

  if (!Number.isFinite(sec) || sec <= 0) return 0;

  // Parte inteira: reutiliza `stepAtTime` (largest k com timeOfStep(k) <= sec, clampado [0,total]).
  const lo = stepAtTime(pattern, bpm, sec);
  if (lo >= total) return total;

  const inicioPasso = timeOfStep(pattern, lo, bpm);
  const inicioProximo = timeOfStep(pattern, lo + 1, bpm);
  const span = inicioProximo - inicioPasso;

  // Sem avanço no intervalo (span <= 0) → sem fração.
  if (!(span > 0)) return lo;

  let frac = (sec - inicioPasso) / span;
  if (frac < 0) frac = 0; // nunca negativo (lo garante timeOfStep(lo) <= sec), defensivo.

  const resultado = lo + frac;
  // Clampa [0, totalSteps]; `frac < 1` por construção (senão `lo` seria lo+1).
  return Math.min(total, Math.max(0, resultado));
}

/**
 * Confere se um objeto tem o formato mínimo de `Pattern`.
 *
 * Não olha as alturas: uma leitura rítmica pode não ter altura nenhuma.
 *
 * @param {unknown} value
 * @returns {boolean}
 */
export function isValidPattern(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  if (typeof value.id !== "string" || !value.id.trim()) return false;
  if (typeof value.title !== "string") return false;
  if (!PATTERN_TIME_SIGNATURES.includes(value.timeSignature)) return false;
  if (!Number.isInteger(value.stepsPerBeat) || value.stepsPerBeat < 1) {
    return false;
  }
  if (!Number.isInteger(value.bars) || value.bars < 1) return false;
  if (!Array.isArray(value.voices) || value.voices.length === 0) return false;

  return value.voices.every((voice) => voice && typeof voice === "object");
}

/**
 * Completa o que falta e joga fora o que não serve.
 *
 * Devolve sempre um `Pattern` pronto para a grade, mesmo quando a entrada
 * é `null` ou um rascunho pela metade.
 *
 * @param {unknown} input
 * @returns {Pattern}
 */
export function normalizePattern(input) {
  const source =
    input && typeof input === "object" && !Array.isArray(input) ? input : {};

  const stepsPerBeat = Math.trunc(Number(source.stepsPerBeat));
  const bars = Math.trunc(Number(source.bars));
  const voices = Array.isArray(source.voices) ? source.voices : [];
  const chords = Array.isArray(source.chords) ? source.chords : [];
  const tags = Array.isArray(source.tags) ? source.tags : [];

  return {
    id: String(source.id ?? "").trim(),
    title: String(source.title ?? "").trim() || "Padrão",
    level: PATTERN_LEVELS.includes(source.level) ? source.level : "iniciante",
    tonic: String(source.tonic ?? "").trim() || null,
    mode: String(source.mode ?? "").trim() || null,
    timeSignature: PATTERN_TIME_SIGNATURES.includes(source.timeSignature)
      ? source.timeSignature
      : "4/4",
    bpm: Math.round(clamp(source.bpm, MIN_BPM, MAX_BPM, DEFAULT_BPM)),
    stepsPerBeat:
      Number.isFinite(stepsPerBeat) && stepsPerBeat >= 1 ? stepsPerBeat : 4,
    bars: Number.isFinite(bars) && bars >= 1 ? bars : 1,
    swing: clamp(source.swing, 0, MAX_SWING, 0),
    grooveId: String(source.grooveId ?? "").trim() || null,
    description: String(source.description ?? "").trim(),
    voices: voices.map(normalizeVoice),
    chords: chords.map(normalizeChord),
    tags: tags.map((tag) => String(tag).trim()).filter(Boolean),
  };
}

/**
 * A altura que a ordenação usa; `-1` quando a nota não tem altura.
 *
 * A comparação precisa de número: sem altura, `midi[0]` é `undefined` e
 * `undefined - 60` dá `NaN` — e um `sort` com comparador `NaN` deixa a
 * ordem indeterminada.
 *
 * @param {{ midi: number[] }} note
 * @returns {number}
 */
function sortHeight(note) {
  return note.midi.length > 0 ? note.midi[0] : -1;
}

/**
 * Achata todas as vozes numa lista só de notas.
 *
 * Cada altura vira uma nota: um acorde de três notas é três entradas. Uma
 * nota **sem altura** (leitura rítmica) sobrevive como uma entrada só, com
 * a lista de alturas vazia — ela tem ritmo, mas não tem pitch, e precisa
 * continuar visível nas vistas.
 *
 * A lista sai ordenada por passo e, no empate, pela altura — assim o desenho
 * da partitura e o desenho da grade veem as notas na mesma ordem.
 *
 * @param {Pattern} pattern
 * @returns {Array<PatternNote & { hand: string }>}
 */
export function patternNotes(pattern) {
  const voices = Array.isArray(pattern?.voices) ? pattern.voices : [];
  const notes = [];

  for (const voice of voices) {
    const normalized = normalizeVoice(voice);

    for (const note of normalized.notes) {
      // Nota sem altura: uma entrada só, com a lista vazia. Antes ela
      // sumia da lista inteira, e o conteúdo de leitura rítmica morria
      // com ela.
      if (note.midi.length === 0) {
        notes.push({ ...note, midi: [], hand: normalized.hand });
        continue;
      }

      for (const midi of note.midi) {
        notes.push({ ...note, midi: [midi], hand: normalized.hand });
      }
    }
  }

  return notes.sort((a, b) => a.step - b.step || sortHeight(a) - sortHeight(b));
}

/**
 * Agrupa as notas por passo de início.
 *
 * Serve para marcar os "acordes" da grade: num passo, quais alturas tocaram
 * (sem repetir a mesma altura duas vezes).
 *
 * Uma nota **sem altura** (leitura rítmica) não entra: não há altura para
 * casar, e um `undefined` no meio da lista faria a ordenação do grupo
 * (`a - b`) virar `NaN` — a ordem viraria indeterminada. Um passo que só tem
 * nota sem altura, por isso, nem chega a ser checkpoint.
 *
 * @param {Pattern} pattern
 * @returns {Array<{ step: number, midis: number[] }>}
 */
export function patternCheckpoints(pattern) {
  const groups = new Map();

  for (const note of patternNotes(pattern)) {
    // Nota sem altura: ela vive no desenho, não no checkpoint.
    if (note.midi.length === 0) continue;

    const group = groups.get(note.step) ?? { step: note.step, midis: [] };

    group.midis.push(note.midi[0]);
    groups.set(note.step, group);
  }

  return [...groups.values()].map((group) => ({
    step: group.step,
    midis: [...new Set(group.midis)].sort((a, b) => a - b),
  }));
}

/**
 * A posição do passo no tempo, já com o swing aplicado.
 *
 * O resultado pode ser fracionário: ele serve para **calcular tempo**, nunca
 * para indexar a grade. A grade sempre usa o passo inteiro, sem swing.
 *
 * O swing só existe na colcheia, e a colcheia só existe na grade de
 * semicolcheias (`stepsPerBeat = 4`): lá o passo 2 de cada grupo de 4 é a
 * segunda colcheia do tempo. Em tercina (3) ou semínima (2) não existe
 * colcheia na grade — deslocar qualquer passo daria um vaivém que não
 * acontece na notação real.
 *
 * @param {Pattern} pattern
 * @param {number} step
 * @returns {number}
 */
export function effectiveStep(pattern, step) {
  const swing = Number(pattern?.swing) || 0;
  if (swing <= 0) return step;
  if (pattern?.stepsPerBeat !== 4) return step;
  if (step % 4 !== 2) return step;

  // O início do tempo (passo 2 menos a segunda colcheia).
  const baseStep = step - 2;

  return roundStep(baseStep + swing * pattern.stepsPerBeat);
}

/**
 * O padrão tem swing efetivo?
 *
 * A partitura só marca "Swing" quando o deslocamento acontece de verdade.
 *
 * @param {Pattern} pattern
 * @returns {boolean}
 */
export function patternSwings(pattern) {
  return Number(pattern?.swing) > 0;
}
