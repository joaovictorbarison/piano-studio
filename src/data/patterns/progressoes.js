/**
 * Uma seleção de progressões como padrões do motor de partitura.
 *
 * Cada progressão vira um `Pattern` executável em Dó maior: mãos juntas,
 * mão direita arpejada como bloco. A tonalidade e a cifra são as da
 * própria cadência (nunca a de uma gravação) — o aluno ouve a harmonia na
 * ordem em que o repertório real aparece.
 *
 * A ordem segue o nível (iniciante primeiro), não a importância: iniciante
 * são as progressões populares que o aluno já conhece de ouvido.
 */

import { getProgression, buildProgressionChords } from "../progressions.js";
import { progressionPattern } from "../patternBuilders.js";

/** As progressões iniciantes e semi-intermediárias para começar. */
const SELECIONADAS = [
  "p-1-5-6-4",
  "p-2-5-1",
  "p-1-4-5-1",
  "p-1-6-4-5",
  "p-1-6-2-5",
  "p-2-5-1-6",
  "p-1-4-5-4",
  "p-1-4",
];

/**
 * Uma `Pattern` para uma progressão da biblioteca.
 *
 * @param {string} id Id da biblioteca de progressões.
 * @returns {Object|null}
 */
function patternParaProgressao(id) {
  const source = getProgression(id);

  if (!source) return null;

  const built = progressionPattern({
    id: `prog-${id}`,
    title: source.name,
    progressionId: id,
    tonic: "C",
    mode: "major",
    level: source.level,
    bpm: 92,
  });

  return {
    ...built,
    description: source.description,
    tags: [...built.tags, "progressoes"],
  };
}

/**
 * Constrói o `Pattern` de uma progressão no tom escolhido pelo aluno.
 *
 * A numeração romana é a mesma em qualquer tom; o que muda são as alturas.
 * É o suficiente para o aluno treinar a mesma cadência em qualquer tonalidade.
 *
 * @param {string} progressionId Id da biblioteca (ex.: "p-1-5-6-4").
 * @param {string} [tonic] Tônica em ASCII ("C", "F#", "Bb"); na falta, Dó.
 * @returns {import("../../lib/pattern.js").Pattern|null}
 */
export function buildProgressionPattern(progressionId, tonic = "C") {
  const source = getProgression(progressionId);

  if (!source) return null;

  const built = progressionPattern({
    id: `prog-${progressionId}`,
    title: source.name,
    progressionId,
    tonic,
    mode: "major",
    level: source.level,
    bpm: 92,
  });

  return {
    ...built,
    description: source.description,
    tags: [...built.tags, "progressoes"],
  };
}

export { patternParaProgressao };

/**
 * As progressões executáveis, na ordem de nível.
 *
 * @type {Array<import("../../lib/pattern.js").Pattern>}
 */
export const PROGRESSAO_PATTERNS = SELECIONADAS.map(patternParaProgressao).filter(
  (pattern) => pattern !== null,
);

// Reexporta para os testes poderem conferir a montagem.
export { buildProgressionChords };
