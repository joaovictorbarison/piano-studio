/**
 * MIDI → Pattern.
 *
 * Converte um arquivo MIDI já parseado (`parseSmf`) num `Pattern` que o
 * motor de partitura consome diretamente (grade de semicolcheias, vozes
 * por mão, título escolhido pelo aluno).
 *
 * Mãos:
 * - duas ou mais faixas → faixa 0 é a mão esquerda; as demais, mão direita;
 * - uma faixa só → divide por registro: abaixo/igual da mediana →
 *   esquerda; acima → direita (a mediana é a "altura central" do arquivo).
 *
 * Quantização: ticks → grade de semicolcheias (`round(tick × 4 / resolution)`).
 * Erro ao passo mais próximo é aceito. Notas curtas viram 1 passo no mínimo.
 * Notas sem duração audível (duração zero ou inválida) são descartadas.
 */

import { normalizePattern } from "../lib/pattern.js";
import { createId } from "../domain.js";

/**
 * Mediana inferior de uma lista de alturas.
 *
 * @param {number[]} midis
 * @returns {number|null}
 */
function medianaInferior(midis) {
  if (midis.length === 0) return null;

  const ordenada = [...midis].sort((a, b) => a - b);
  return ordenada[Math.floor((ordenada.length - 1) / 2)];
}

/**
 * A voz a que a nota pertence (critério do arquivo de entrada).
 *
 * @param {object} nota
 * @param {boolean} solo true quando o arquivo tem uma faixa só
 * @param {number|null} mediana mediana inferior das alturas do arquivo
 * @param {Record<string, "left"|"right"|"ignore">|null} [handMap] mapa
 *   explícito de faixa → mão; quando presente, vence as regras acima
 * @returns {"left"|"right"}
 */
function maoDa(nota, solo, mediana, handMap) {
  if (handMap != null) {
    return handMap[nota.track];
  }

  if (!solo) {
    return nota.track === 0 ? "left" : "right";
  }

  if (mediana === null) return "right";

  return nota.midi <= mediana ? "left" : "right";
}

/**
 * Converte o MIDI parseado num `Pattern` do motor.
 *
 * @param {{
 *   bpm: number|null,
 *   timeSignature: string,
 *   resolution: number,
 *   tracks: Array<{ events: Array<object> }>,
 *   notes: Array<{ midi: number, startTick: number, durTick: number, velocity: number, track: number }>,
 * }} parsed Saída de `parseSmf`.
 * @param {{
 *   title?: string,
 *   tonic?: string|null,
 *   mode?: string|null,
 *   bpm?: number|null,
 *   handMap?: Record<string, "left"|"right"|"ignore">|null,
 * }} [options] Metadados de estudo. Sem eles, `tonic`/`mode` ficam `null`
 *   e o `bpm` vem do arquivo. Com `handMap`, só as faixas mapeadas como
 *   `"left"`/`"right"` entram no Pattern.
 * @returns {import("../lib/pattern.js").Pattern}
 */
export function midiToPattern(parsed, options = {}) {
  const resolution = Math.max(1, Number(parsed?.resolution) || 480);
  const ticksPorPasso = resolution / 4;
  const temposPorCompasso = {
    "4/4": 16,
    "3/4": 12,
    "2/4": 8,
    "3/8": 6,
    "9/8": 18,
  };

  const timeSignature = temposPorCompasso[parsed?.timeSignature]
    ? parsed.timeSignature
    : "4/4";
  const passosPorCompasso = temposPorCompasso[timeSignature];

  const notas = (Array.isArray(parsed?.notes) ? parsed.notes : []).filter(
    (nota) => nota?.channel !== 9,
  );
  const handMap = options?.handMap ?? null;
  const usaHandMap = handMap !== null;
  const solo =
    !usaHandMap && (Array.isArray(parsed?.tracks) ? parsed.tracks : []).length <= 1;
  const mediana = solo ? medianaInferior(notas.map((n) => n.midi)) : null;

  /** @type {{ left: Array<object>, right: Array<object> }} */
  const vozes = { left: [], right: [] };

  for (const nota of notas) {
    const startTick = Number(nota?.startTick);
    const durTick = Number(nota?.durTick);
    const midi = Number(nota?.midi);

    if (!Number.isFinite(startTick) || !Number.isFinite(midi)) continue;
    if (!Number.isFinite(durTick) || durTick <= 0) continue;

    if (usaHandMap) {
      const maoMapeada = handMap[String(nota.track)];
      if (maoMapeada !== "left" && maoMapeada !== "right") continue;
    }

    const step = Math.round(startTick / ticksPorPasso);
    const dur = Math.max(1, Math.round(durTick / ticksPorPasso));
    const mao = maoDa({ midi, track: nota.track }, solo, mediana, handMap);

    vozes[mao].push({ step, dur, midi });
  }

  // Converte em vozes assinadas, mantendo a ordem do arquivo.
  const voices = [
    { hand: "left", notes: vozes.left },
    { hand: "right", notes: vozes.right },
  ].filter((voz) => voz.notes.length > 0);

  const ultimoPasso = voices.reduce(
    (acc, voz) =>
      voz.notes.reduce(
        (maior, nota) => Math.max(maior, nota.step + nota.dur),
        acc,
      ),
    0,
  );
  const bars = Math.max(1, Math.ceil(Math.max(ultimoPasso, 1) / passosPorCompasso));

  return normalizePattern({
    id: createId("mid"),
    title: String(options?.title ?? "Meu MIDI").trim() || "Meu MIDI",
    level: "intermediario",
    tonic: options?.tonic ?? null,
    mode: options?.mode ?? null,
    timeSignature,
    bpm: Math.round(Number(options?.bpm) || Number(parsed?.bpm) || 120),
    stepsPerBeat: 4,
    bars,
    voices,
    description: "Convertido de arquivo MIDI pessoal.",
    tags: ["midi", "carregado-midi"],
  });
}
