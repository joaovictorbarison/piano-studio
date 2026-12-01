/**
 * Curadoria de peças feita pelo professor.
 *
 * A escola pode sobrescrever o texto e os vídeos que vêm do catálogo e
 * anexar materiais próprios à peça. Este módulo concentra a regra pura de
 * mesclagem: nada aqui fala com banco, nuvem, cache ou arquivos — só decide
 * de onde vem cada campo e de quem é a autoria.
 */

import { videoRefsForPiece } from "../data/videoRefs.js";

/**
 * Mescla a curadoria do professor com o que o catálogo já oferece.
 *
 * Sem `piece.catalogId` não existe curadoria: a peça é do próprio aluno e
 * volta com o texto dela, sem vídeos e sem anexos.
 *
 * Regras:
 * - descrição: o texto do professor só vence quando não é vazio;
 * - vídeos: `null`/ausente herda o catálogo; `[]` significa "sem vídeos";
 * - anexos: vêm sempre do professor (o catálogo não tem anexos).
 *
 * @param {{ catalogId?: string|null, description?: string }|null|undefined} piece
 * @param {{ description?: string|null, videos?: Array|null, attachments?: Array }|null|undefined} curation
 * @returns {{
 *   description: string,
 *   descriptionFromTeacher: boolean,
 *   videos: Array,
 *   videosFromTeacher: boolean,
 *   attachments: Array
 * }}
 */
export function curationForPiece(piece, curation) {
  const catalogDescription = String(piece?.description ?? "");
  const catalogVideos = videoRefsForPiece(piece);

  if (!piece?.catalogId || !curation) {
    return {
      description: catalogDescription,
      descriptionFromTeacher: false,
      videos: catalogVideos,
      videosFromTeacher: false,
      attachments: [],
    };
  }

  const teacherDescription = String(curation.description ?? "").trim();
  const descriptionFromTeacher = teacherDescription.length > 0;
  const videosFromTeacher = Array.isArray(curation.videos);

  return {
    description: descriptionFromTeacher ? teacherDescription : catalogDescription,
    descriptionFromTeacher,
    videos: videosFromTeacher ? curation.videos : catalogVideos,
    videosFromTeacher,
    attachments: Array.isArray(curation.attachments) ? curation.attachments : [],
  };
}

/**
 * Normaliza uma linha de `piece_curations` vinda da nuvem.
 *
 * Linha sem `catalog_id` não pertence a nenhuma peça do catálogo e é
 * descartada. `videos: null` é preservado como `null` — significa "herda o
 * catálogo", diferente de `[]` ("o professor tirou todos").
 *
 * @param {Object|null|undefined} row
 * @returns {{
 *   catalogId: string,
 *   description: string,
 *   videos: Array<{ id: string, title: string, url: string }>|null,
 *   attachments: Array<{ id: string, name: string, path: string }>,
 *   updatedAt: string|null
 * }|null}
 */
export function normalizeCurationRow(row) {
  if (!row?.catalog_id) return null;

  return {
    catalogId: String(row.catalog_id),
    description: String(row.description ?? ""),
    videos: Array.isArray(row.videos)
      ? row.videos.filter((video) => video?.id && video?.title && video?.url)
      : null,
    attachments: Array.isArray(row.attachments)
      ? row.attachments.filter(
          (attachment) => attachment?.id && attachment?.name && attachment?.path,
        )
      : [],
    updatedAt: row.updated_at ?? null,
  };
}

/**
 * A curadoria não tem nada que valha a pena guardar?
 *
 * Texto vazio, nenhum vídeo (`null` herda o catálogo) e nenhum anexo.
 * `videos: []` **não** é vazio: é a decisão explícita de não mostrar vídeos.
 *
 * @param {{ description?: string|null, videos?: Array|null, attachments?: Array }} curation
 * @returns {boolean}
 */
export function curationIsEmpty({ description = "", videos = null, attachments = [] } = {}) {
  const hasDescription = String(description ?? "").trim().length > 0;
  const hasVideos = videos !== null && videos !== undefined;
  const hasAttachments = Array.isArray(attachments) && attachments.length > 0;

  return !hasDescription && !hasVideos && !hasAttachments;
}
