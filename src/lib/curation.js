/**
 * Curadoria de peças feita pelo professor.
 *
 * A escola pode sobrescrever o texto e os vídeos que vêm do catálogo e
 * anexar materiais próprios à peça. Este módulo concentra a regra pura de
 * mesclagem e o cache local: nada aqui fala com banco, nuvem ou arquivos —
 * só decide de onde vem cada campo, de quem é a autoria e o que fica
 * guardado no navegador.
 */

import { videoRefsForPiece } from "../data/videoRefs.js";
import { createId } from "../domain.js";
import { normalizarLinkVideo } from "./videoLinks.js";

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

/**
 * Converte um link colado pelo professor em um vídeo da curadoria.
 *
 * A curadoria só aceita YouTube: o player embutido do detalhe da peça é o do
 * YouTube, então Instagram (aceito no repertório da comunidade) fica de fora.
 * O vídeo nasce no mesmo formato dos vídeos do catálogo, trocando apenas a
 * origem pela curadoria.
 *
 * @param {string} url
 * @param {{ title?: string, credit?: string }} [options]
 * @returns {{
 *   ok: true,
 *   video: { id: string, title: string, url: string, credit: string, source: "YouTube" }
 * } | { ok: false, error: string }}
 */
export function videoFromUrl(url, { title, credit } = {}) {
  const link = normalizarLinkVideo(url);

  if (!link.ok || link.provider !== "youtube") {
    return { ok: false, error: "Use um link do YouTube." };
  }

  const titulo = String(title ?? "").trim();

  if (!titulo) {
    return { ok: false, error: "Informe o título do vídeo." };
  }

  return {
    ok: true,
    video: {
      id: createId("vid"),
      title: titulo,
      url: link.url,
      credit: String(credit ?? "").trim(),
      source: "YouTube",
    },
  };
}

/**
 * Lista de vídeos com o principal na frente.
 *
 * Devolve sempre uma cópia: a lista original pode vir do estado do React e
 * não deve ser reordenada no lugar. `mainId` desconhecido mantém a ordem.
 *
 * @param {Array<{ id?: string }>} videos
 * @param {string|null|undefined} mainId
 * @returns {Array}
 */
export function orderVideosWithMain(videos, mainId) {
  const lista = Array.isArray(videos) ? [...videos] : [];
  const indice = lista.findIndex((video) => video?.id === mainId);

  if (indice <= 0) return lista;

  const [principal] = lista.splice(indice, 1);
  lista.unshift(principal);

  return lista;
}

/** Chave do cache local da curadoria no `localStorage`. */
export const CURATION_CACHE_KEY = "12notas:curadoria:v1";

/**
 * O cache tem o mínimo para ser confiável?
 *
 * Precisa saber de qual aluno é (para não mostrar a curadoria de outro) e
 * ter o mapa por `catalogId`. Qualquer outra coisa é cache velho ou
 * corrompido e é descartado.
 *
 * @param {unknown} entry
 * @returns {boolean}
 */
function cacheEntryIsValid(entry) {
  return Boolean(
    entry &&
      typeof entry.studentId === "string" &&
      entry.studentId.length > 0 &&
      entry.byCatalogId &&
      typeof entry.byCatalogId === "object" &&
      !Array.isArray(entry.byCatalogId),
  );
}

/**
 * Lê o cache local da curadoria.
 *
 * Sem `storage`, sem chave, JSON inválido ou entrada incompleta devolve
 * `null`: o app segue como se nunca tivesse aberto offline.
 *
 * @param {Storage|undefined|null} [storage]
 * @returns {Object|null}
 */
export function readCurationCache(storage = globalThis.localStorage) {
  if (!storage) return null;

  try {
    const bruto = storage.getItem(CURATION_CACHE_KEY);

    if (!bruto) return null;

    const entrada = JSON.parse(bruto);

    return cacheEntryIsValid(entrada) ? entrada : null;
  } catch {
    return null;
  }
}

/**
 * Grava o cache local da curadoria.
 *
 * Entrada inválida ou `storage` indisponível devolve `false` sem lançar —
 * cache é otimização, nunca motivo para quebrar a tela.
 *
 * @param {Object} entry
 * @param {Storage|undefined|null} [storage]
 * @returns {boolean}
 */
export function writeCurationCache(entry, storage = globalThis.localStorage) {
  if (!storage || !cacheEntryIsValid(entry)) return false;

  try {
    storage.setItem(CURATION_CACHE_KEY, JSON.stringify(entry));
    return true;
  } catch {
    return false;
  }
}

/**
 * Apaga o cache local da curadoria, se houver.
 *
 * @param {Storage|undefined|null} [storage]
 * @returns {void}
 */
export function clearCurationCache(storage = globalThis.localStorage) {
  if (!storage) return;

  try {
    storage.removeItem(CURATION_CACHE_KEY);
  } catch {
    // Sem cache gravável não há nada a limpar.
  }
}

/**
 * O cache pertence ao aluno informado?
 *
 * Só devolve o cache quando os dois ids são strings não vazias e iguais;
 * caso contrário, `null` — evita reaproveitar a curadoria de outra pessoa.
 *
 * @param {Object|null|undefined} cache
 * @param {string|null|undefined} studentId
 * @returns {Object|null}
 */
export function cacheForStudent(cache, studentId) {
  const alvo = typeof studentId === "string" ? studentId.trim() : "";
  const dono = typeof cache?.studentId === "string" ? cache.studentId.trim() : "";

  return alvo && dono && alvo === dono ? cache : null;
}
