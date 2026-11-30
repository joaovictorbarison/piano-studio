/**
 * Como uma peça do catálogo é tocada no app.
 *
 * Duas fontes alimentam o selo "Partitura tocável" e o botão "Ver partitura":
 * padrões tocáveis (`patternId`) e partituras eruditas embutidas (`ERUDITE_SCORES`).
 * Este helper unifica as duas, devolvendo `null` quando a peça é protegida
 * ou não tem nada tocável associado.
 */

import { getEruditeScore } from "../data/eruditeScores.js";
import { getPattern } from "../data/patterns/index.js";

/**
 * @param {Object} item  Card do catálogo (`kind: "catalog"`) ou peça própria.
 * @returns {null | { kind: "pattern", patternId: string } | { kind: "score", catalogId: string }}
 */
export function getCatalogPlayback(item) {
  if (!item || typeof item !== "object") return null;

  if (item.patternId && getPattern(item.patternId)) {
    return { kind: "pattern", patternId: item.patternId };
  }

  if (item.id && getEruditeScore(item.id)) {
    return { kind: "score", catalogId: item.id };
  }

  return null;
}
