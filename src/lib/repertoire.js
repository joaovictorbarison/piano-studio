/**
 * Ajudas do repertório pessoal (F2-03).
 *
 * O repertório é a lista `state.pieces`. Estas funções só leem e filtram —
 * nada é salvo aqui.
 */

import { normalizePieceSearch } from "../data/pieceCatalog.js";
import { pieceAttachments } from "../domain.js";

/**
 * Filtra as peças do repertório por busca e estágio.
 *
 * A busca olha título e compositor, sem diferenciar acento ou maiúscula.
 *
 * @param {import("../domain.js").Piece[]} pieces
 * @param {{ query?: string, stage?: string }} [filters]
 * @returns {import("../domain.js").Piece[]}
 */
export function filterRepertoire(pieces, filters = {}) {
  const list = Array.isArray(pieces) ? pieces : [];
  const query = normalizePieceSearch(filters.query);
  const stage = String(filters.stage ?? "").trim();

  return list.filter((piece) => {
    if (stage && piece.stage !== stage) return false;
    if (!query) return true;

    const haystack = normalizePieceSearch(
      `${piece.title} ${piece.composer}`,
    );

    return haystack.includes(query);
  });
}

/**
 * Busca uma peça pelo id.
 *
 * @param {import("../domain.js").Piece[]} pieces
 * @param {string} id
 * @returns {import("../domain.js").Piece|null}
 */
export function getPieceById(pieces, id) {
  const list = Array.isArray(pieces) ? pieces : [];
  return list.find((piece) => piece.id === id) ?? null;
}

/**
 * As peças do repertório que têm um arquivo anexado (PDF, imagem ou MIDI).
 *
 * A ordem segue o repertório — nada de ordenar ou filtrar por conta própria.
 *
 * @param {import("../domain.js").Piece[]} pieces
 * @returns {import("../domain.js").Piece[]}
 */
export function piecesWithAttachments(pieces) {
  const list = Array.isArray(pieces) ? pieces : [];
  return list.filter((piece) => pieceAttachments(piece).length > 0);
}

/**
 * Mapa `catalogId` → anexo, para o catálogo marcar as peças que o aluno
 * já tem no repertório com um arquivo anexado.
 *
 * @param {import("../domain.js").Piece[]} pieces
 * @returns {Map<string, { id: string, name?: string, type?: string, size?: number }>}
 */
export function attachmentsByCatalogId(pieces) {
  const list = Array.isArray(pieces) ? pieces : [];
  const map = new Map();

  for (const piece of list) {
    const attachments = pieceAttachments(piece);
    if (piece?.catalogId && attachments.length > 0) {
      map.set(String(piece.catalogId), attachments[attachments.length - 1]);
    }
  }

  return map;
}

/**
 * Devolve o título da peça.
 *
 * Quando a peça foi excluída, usa o nome que ficou gravado no item da rotina
 * ou da sessão. Sem esse nome, devolve um aviso legível.
 *
 * @param {import("../domain.js").Piece[]} pieces
 * @param {string} id
 * @param {string} [fallback]
 * @returns {string}
 */
export function getPieceTitle(pieces, id, fallback = "Peça removida") {
  const piece = getPieceById(pieces, id);
  if (piece) return piece.title;

  const name = String(fallback ?? "").trim();
  return name || "Peça removida";
}
