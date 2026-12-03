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
import { validateAttachmentFile } from "./attachments.js";
import { cloudUserId } from "./cloudSync.js";
import {
  ATTACHMENTS_STORE,
  openMediaDatabase,
  runStoreTransaction,
} from "./mediaDb.js";
import { supabaseClient } from "./supabase.js";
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

/** Bucket de arquivos da curadoria. */
const CURATION_BUCKET = "curadoria";

/** Mensagem padrão quando falta sessão. */
const SEM_SESSAO = "Sem sessão ativa.";

/**
 * Extrai uma mensagem de erro legível, sem lançar.
 *
 * @param {unknown} error
 * @param {string} fallback
 * @returns {string}
 */
function erroCuradoria(error, fallback) {
  if (error && typeof error === "object" && "message" in error) {
    const message = String(error.message ?? "").trim();
    if (message) return message;
  }

  const message = String(error ?? "").trim();
  return message || fallback;
}

/**
 * Valida o campo `videos` da curadoria.
 *
 * Aceita `null` (herda o catálogo) ou uma lista de itens com `id`, `title` e
 * `url`. Qualquer outro formato é recusado antes de tocar na nuvem.
 *
 * @param {unknown} videos
 * @returns {boolean}
 */
function videosValidos(videos) {
  if (videos === null || videos === undefined) return true;
  if (!Array.isArray(videos)) return false;

  return videos.every((video) => video?.id && video?.title && video?.url);
}

/**
 * Lista as curadorias visíveis para o aluno conectado.
 *
 * O RLS já restringe a consulta à curadoria do professor do aluno, então não
 * filtramos por id aqui. Sem linhas é um resultado vazio bem-sucedido.
 *
 * @returns {Promise<
 *   | { ok: true, professorId: string|null, byCatalogId: Record<string, object> }
 *   | { ok: false, error: string }
 * >}
 */
export async function listarCuradoriasDoAluno() {
  try {
    const { data, error } = await supabaseClient()
      .from("piece_curations")
      .select("*");

    if (error) {
      return { ok: false, error: erroCuradoria(error, "Não foi possível carregar a curadoria.") };
    }

    const rows = Array.isArray(data) ? data : [];
    const byCatalogId = {};

    for (const row of rows) {
      const curation = normalizeCurationRow(row);
      if (!curation) continue;
      byCatalogId[curation.catalogId] = curation;
    }

    const professorId = rows.find((row) => row?.professor_id)?.professor_id ?? null;

    return {
      ok: true,
      professorId: professorId ? String(professorId) : null,
      byCatalogId,
    };
  } catch (error) {
    return { ok: false, error: erroCuradoria(error, "Não foi possível carregar a curadoria.") };
  }
}

/**
 * Lista as curadorias criadas pelo professor conectado.
 *
 * @returns {Promise<
 *   | { ok: true, curations: Array<object> }
 *   | { ok: false, error: string }
 * >}
 */
export async function listarMinhasCuradorias() {
  try {
    const userId = await cloudUserId();
    if (!userId) return { ok: false, error: SEM_SESSAO };

    const { data, error } = await supabaseClient()
      .from("piece_curations")
      .select("*")
      .eq("professor_id", userId);

    if (error) {
      return { ok: false, error: erroCuradoria(error, "Não foi possível carregar suas curadorias.") };
    }

    const curations = (Array.isArray(data) ? data : [])
      .map(normalizeCurationRow)
      .filter(Boolean);

    return { ok: true, curations };
  } catch (error) {
    return { ok: false, error: erroCuradoria(error, "Não foi possível carregar suas curadorias.") };
  }
}

/**
 * Busca a curadoria do professor conectado para uma peça do catálogo.
 *
 * @param {string} catalogId
 * @returns {Promise<
 *   | { ok: true, curation: object|null }
 *   | { ok: false, error: string }
 * >}
 */
export async function buscarCuradoria(catalogId) {
  try {
    const userId = await cloudUserId();
    if (!userId) return { ok: false, error: SEM_SESSAO };

    const { data, error } = await supabaseClient()
      .from("piece_curations")
      .select("*")
      .eq("professor_id", userId)
      .eq("catalog_id", String(catalogId ?? ""))
      .maybeSingle();

    if (error) {
      return { ok: false, error: erroCuradoria(error, "Não foi possível carregar a curadoria.") };
    }

    return { ok: true, curation: normalizeCurationRow(data) };
  } catch (error) {
    return { ok: false, error: erroCuradoria(error, "Não foi possível carregar a curadoria.") };
  }
}

/**
 * Remove a curadoria de uma peça e limpa seus arquivos, em melhor esforço.
 *
 * A remoção da linha é a operação principal: se algum arquivo não puder ser
 * apagado, a curadoria já não existe mais e o resultado continua ok.
 *
 * @param {string} catalogId
 * @param {Array<{ path?: string }>} [attachments]
 * @returns {Promise<{ ok: true } | { ok: false, error: string }>}
 */
export async function removerCuradoria(catalogId, attachments = []) {
  try {
    const userId = await cloudUserId();
    if (!userId) return { ok: false, error: SEM_SESSAO };

    const { error } = await supabaseClient()
      .from("piece_curations")
      .delete()
      .eq("professor_id", userId)
      .eq("catalog_id", String(catalogId ?? ""));

    if (error) {
      return { ok: false, error: erroCuradoria(error, "Não foi possível remover a curadoria.") };
    }

    const paths = (Array.isArray(attachments) ? attachments : [])
      .map((attachment) => attachment?.path)
      .filter(Boolean);

    if (paths.length > 0) {
      await Promise.allSettled(paths.map((path) => deleteCurationFile(path)));
    }

    return { ok: true };
  } catch (error) {
    return { ok: false, error: erroCuradoria(error, "Não foi possível remover a curadoria.") };
  }
}

/**
 * Salva a curadoria do professor para uma peça do catálogo.
 *
 * Texto vazio vira `null`, vídeos são validados e uma curadoria vazia é
 * removida em vez de gravada.
 *
 * @param {string} catalogId
 * @param {{ description?: string, videos?: Array|null, attachments?: Array }} [input]
 * @returns {Promise<
 *   | { ok: true, curation: object|null }
 *   | { ok: false, error: string }
 * >}
 */
export async function salvarCuradoria(catalogId, { description = "", videos = null, attachments = [] } = {}) {
  try {
    const userId = await cloudUserId();
    if (!userId) return { ok: false, error: SEM_SESSAO };

    const normalizedDescription = String(description ?? "").trim();
    const normalizedAttachments = Array.isArray(attachments) ? attachments : [];

    if (!videosValidos(videos)) {
      return { ok: false, error: "Os vídeos da curadoria são inválidos." };
    }

    const payload = {
      description: normalizedDescription || null,
      videos: videos ?? null,
      attachments: normalizedAttachments,
    };

    if (curationIsEmpty(payload)) {
      const removed = await removerCuradoria(catalogId, normalizedAttachments);
      return removed.ok ? { ok: true, curation: null } : removed;
    }

    const { data, error } = await supabaseClient()
      .from("piece_curations")
      .upsert(
        {
          professor_id: userId,
          catalog_id: String(catalogId ?? ""),
          description: payload.description,
          videos: payload.videos,
          attachments: payload.attachments,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "professor_id,catalog_id" },
      )
      .select("*")
      .single();

    if (error) {
      return { ok: false, error: erroCuradoria(error, "Não foi possível salvar a curadoria.") };
    }

    return { ok: true, curation: normalizeCurationRow(data) };
  } catch (error) {
    return { ok: false, error: erroCuradoria(error, "Não foi possível salvar a curadoria.") };
  }
}

/**
 * Envia um arquivo de curadoria para o bucket privado.
 *
 * @param {string} catalogId
 * @param {File|Blob & { name?: string, type?: string, size?: number }} file
 * @returns {Promise<
 *   | { ok: true, attachment: { id: string, name: string, type: string, size: number, path: string } }
 *   | { ok: false, error: string }
 * >}
 */
export async function uploadCurationFile(catalogId, file) {
  const validation = validateAttachmentFile(file);
  if (!validation.ok) return validation;

  try {
    const userId = await cloudUserId();
    if (!userId) return { ok: false, error: SEM_SESSAO };

    const id = createId("att");
    const path = `${userId}/${String(catalogId ?? "")}/${id}`;
    const { error } = await supabaseClient()
      .storage.from(CURATION_BUCKET)
      .upload(path, file, { upsert: false });

    if (error) {
      return { ok: false, error: erroCuradoria(error, "Não foi possível enviar o arquivo.") };
    }

    return {
      ok: true,
      attachment: {
        id,
        name: String(file?.name ?? "").trim() || "Arquivo",
        type: String(file?.type ?? ""),
        size: Number(file?.size ?? 0),
        path,
      },
    };
  } catch (error) {
    return { ok: false, error: erroCuradoria(error, "Não foi possível enviar o arquivo.") };
  }
}

/**
 * Remove um arquivo de curadoria do bucket.
 *
 * Sem caminho não há nada a apagar e o resultado é ok.
 *
 * @param {string|null|undefined} path
 * @returns {Promise<{ ok: true } | { ok: false, error: string }>}
 */
export async function deleteCurationFile(path) {
  if (!path) return { ok: true };

  try {
    const { error } = await supabaseClient()
      .storage.from(CURATION_BUCKET)
      .remove([String(path)]);

    if (error) {
      return { ok: false, error: erroCuradoria(error, "Não foi possível remover o arquivo.") };
    }

    return { ok: true };
  } catch (error) {
    return { ok: false, error: erroCuradoria(error, "Não foi possível remover o arquivo.") };
  }
}

/**
 * Carrega um arquivo de curadoria, com cache local em IndexedDB.
 *
 * O caminho ausente é recusado antes de qualquer acesso à rede ou ao banco
 * local, para que a UI possa falhar com segurança mesmo offline.
 *
 * @param {{ id?: string, name?: string, type?: string, size?: number, path?: string }|null|undefined} attachment
 * @returns {Promise<{ ok: true, blob: Blob } | { ok: false, error: string }>}
 */
export async function loadCurationFile(attachment) {
  const path = String(attachment?.path ?? "").trim();
  if (!path) {
    return { ok: false, error: "Não foi possível abrir a partitura do professor." };
  }

  const id = String(attachment?.id ?? "").trim();

  if (id) {
    try {
      const db = await openMediaDatabase();
      const record = await runStoreTransaction(
        db,
        ATTACHMENTS_STORE,
        "readonly",
        (store) => store.get(id),
      );
      db.close();

      if (record?.blob) {
        return { ok: true, blob: record.blob };
      }
    } catch {
      // Cache local indisponível: segue para o download.
    }
  }

  try {
    const { data, error } = await supabaseClient()
      .storage.from(CURATION_BUCKET)
      .download(path);

    if (error || !data) {
      return { ok: false, error: "Conecte-se para baixar a partitura do professor." };
    }

    if (id) {
      try {
        const db = await openMediaDatabase();
        await runStoreTransaction(db, ATTACHMENTS_STORE, "readwrite", (store) =>
          store.put({
            id,
            name: String(attachment?.name ?? "Arquivo").trim() || "Arquivo",
            type: String(attachment?.type ?? data.type ?? ""),
            size: Number(attachment?.size ?? data.size ?? 0),
            blob: data,
            updatedAt: new Date().toISOString(),
          }),
        );
        db.close();
      } catch {
        // Cache best-effort: o blob baixado ainda pode ser usado.
      }
    }

    return { ok: true, blob: data };
  } catch {
    return { ok: false, error: "Conecte-se para baixar a partitura do professor." };
  }
}

/**
 * Baixa um arquivo (partitura, anexo, material) do Storage privado.
 *
 * @param {{ path?: string, name?: string, type?: string }} attachment
 * @returns {Promise<{ ok: true, blob: Blob } | { ok: false, error: string }>}
 */
export async function downloadCurationFile(attachment) {
  const path = String(attachment?.path ?? "").trim();
  if (!path) {
    return { ok: false, error: "Conecte-se para baixar o arquivo." };
  }
  try {
    const { data, error } = await supabaseClient().storage.from(CURATION_BUCKET).download(path);
    if (error || !data) {
      return { ok: false, error: "Conecte-se para baixar o arquivo." };
    }
    return { ok: true, blob: data };
  } catch {
    return { ok: false, error: "Conecte-se para baixar o arquivo." };
  }
}
