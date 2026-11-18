/**
 * Transposição de padrões do motor de partitura.
 *
 * Um `Pattern` é puramente dado: mudar a tonalidade = deslocar cada midi
 * pelo mesmo intervalo e trocar o `tonic` no esqueleto. Os cifres seguem a
 * raiz + o sufixo ("Cmaj7" → "Dmaj7", "F#°" → "G#°" …).
 *
 * A chave alvo vem do nome ASCII ("C#", "Db", "Bb"…); a armadura é
 * recalculada pelo ScoreView a partir do `tonic`. Imagens duplicadas ou
 * rarezas de enarmônicos se resolvem em baixo nível (pcToName).
 *
 * @param {import("./pattern.js").Pattern} pattern
 * @param {string} targetTonic Nome da tônica escolhida ("C", "F#", "Bb", …).
 * @returns {import("./pattern.js").Pattern}
 */

import { NOTE_TO_PC } from "../data/theory.js";

/** Pitch class → nome ASCII enarmônico (sustenido e bemol como opções). */
const FLAT_PC = ["C", "Db", "D", "Eb", "E", "F", "Gb", "G", "Ab", "A", "Bb", "B"];
const SHARP_PC = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];

/**
 * Pitch class (0–11) → nome ASCII; usa a família indicada (flat/sharp).
 *
 * @param {number} pc
 * @param {boolean} [preferFlat]
 * @returns {string}
 */
function pcToName(pc, preferFlat = false) {
  return (preferFlat ? FLAT_PC : SHARP_PC)[((pc % 12) + 12) % 12];
}

/**
 * Maior nome com acidente compatível com a tônica (sustenido ou bemol).
 *
 * @param {string} tonic Tônica ASCII do alvo (ex.: "Bb", "F#").
 * @returns {boolean} `true` para alvos com bemol como acidental predominante.
 */
function prefersFlat(tonic) {
  return String(tonic ?? "").includes("b");
}

/**
 * Pitch class de um nome (tolera sustenido/bemol/duplo acidente).
 *
 * @param {string} name
 * @returns {number|null}
 */
function pcOfName(name) {
  const pc = NOTE_TO_PC[String(name ?? "").trim()];
  return typeof pc === "number" ? pc : null;
}

/**
 * Extrai raiz e sufixo de um cifrado (ex.: "F#m7" → { root: "F#", suffix: "m7" }).
 *
 * @param {string} symbol
 * @returns {{ root: string|null, suffix: string }}
 */
function parseChordSymbol(symbol) {
  const match = /^([A-G](?:##|#|bb|b)?)(.*)$/.exec(String(symbol ?? ""));
  if (!match) return { root: null, suffix: String(symbol ?? "") };

  return { root: match[1], suffix: match[2] ?? "" };
}

/**
 * Transpõe o cifrado: raiz sobe/desce delta, mantém o sufixo.
 *
 * @param {string} symbol
 * @param {number} delta
 * @param {boolean} preferFlat
 * @returns {string}
 */
function transposeChordSymbol(symbol, delta, preferFlat) {
  const parsed = parseChordSymbol(symbol);

  if (!parsed.root) return String(symbol ?? "");

  const pc = pcOfName(parsed.root);
  if (pc == null) return String(symbol ?? "");

  const newPC = ((pc + delta) % 12 + 12) % 12;
  return pcToName(newPC, preferFlat) + parsed.suffix;
}

/**
 * Transpõe todas as vozes/acordes de um padrão para outra tônica.
 *
 * O conteúdo estrutural (compasso, duração, vozes) é preservado; tudo o
 * que muda é a altura de cada nota e o cifres. O intervalo de transposição
 * é normalizado para [-6, +6] semitons. Não muta o objeto original.
 *
 * @param {import("./pattern.js").Pattern} pattern
 * @param {string} targetTonic Tônica alvo em ASCII.
 * @returns {import("./pattern.js").Pattern}
 */
export function transposePattern(pattern, targetTonic) {
  if (!pattern || !targetTonic) return pattern;

  const target = String(targetTonic ?? "").trim();
  const sourcePc = pcOfName(pattern.tonic) ?? 0;
  const targetPc = pcOfName(target);

  if (targetPc == null) return pattern;

  let delta = targetPc - sourcePc;
  if (delta > 6) delta -= 12;
  if (delta < -6) delta += 12;

  const flat = prefersFlat(target);

  const voices = (pattern.voices ?? []).map((voice) => ({
    ...voice,
    notes: voice.notes.map((note) => {
      const raw = note.midi;
      const shifted = Array.isArray(raw)
        ? raw.map((m) => Math.round(m + delta)).filter((m) => m >= 0 && m <= 127)
        : typeof raw === "number"
          ? Math.round(raw + delta)
          : raw;

      return { ...note, midi: shifted };
    }),
  }));

  const chords = (pattern.chords ?? []).map((chord) => ({
    ...chord,
    symbol: transposeChordSymbol(chord.symbol, delta, flat),
  }));

  return {
    ...pattern,
    tonic: target,
    voices,
    chords,
  };
}
