/**
 * Resolve o `patternId` de um item de rotina a partir do catálogo.
 *
 * O catálogo é a única fonte de verdade: primeiro procuramos o exercício,
 * depois a levada, depois a peça do repertório. Quando o item não aponta
 * para nada (ex.: exercício livre, memória do aluno), devolvemos `null`.
 */

import { EXERCISE_CATALOG } from "../data/exerciseCatalog.js";
import { getLevada } from "../data/levadaCatalog.js";
import { getPieceById } from "./repertoire.js";

/**
 * @param {Object} item  Item de rotina (mesmo formato de `RoutineItem`).
 * @param {Array}  pieces Peças do repertório (pendente `pieces` do estado).
 * @returns {string|null}
 */
export function patternIdForItem(item, pieces = []) {
  if (!item || typeof item !== "object") return null;

  const exerciseId = typeof item.exerciseId === "string" ? item.exerciseId : null;
  if (exerciseId) {
    const exercise = EXERCISE_CATALOG.find((entry) => entry.id === exerciseId);
    if (exercise?.patternId) return exercise.patternId;
  }

  if (item.levadaId) {
    const levada = getLevada(item.levadaId);
    if (levada?.patternId) return levada.patternId;
  }

  const pieceId = item.pieceIds?.[0] ?? null;
  if (pieceId) {
    const piece = getPieceById(pieces, pieceId);
    if (piece?.patternId) return piece.patternId;
  }

  return null;
}
