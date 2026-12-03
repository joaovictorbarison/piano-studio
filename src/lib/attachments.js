/**
 * Anexos locais de partitura (F2-04).
 *
 * Por que IndexedDB e não localStorage?
 * O localStorage guarda só texto e tem pouco espaço. Um PDF ou uma foto
 * precisa de espaço maior e de dados binários. O IndexedDB é o cofre do
 * navegador feito para isso.
 *
 * Regra importante: o arquivo fica **neste aparelho**. O backup JSON guarda
 * apenas os metadados do anexo, nunca o conteúdo do arquivo.
 */

import { createId } from "../domain.js";
import {
  ATTACHMENTS_STORE,
  openMediaDatabase,
  runStoreTransaction,
} from "./mediaDb.js";
import { supabaseClient } from "./supabase.js";

/** Limite por arquivo: 10 MB. */
export const ATTACHMENT_MAX_BYTES = 10 * 1024 * 1024;

/** Extensões de imagem aceitas como material. */
const IMAGE_MATERIAL_EXTENSIONS = [".jpg", ".jpeg", ".png", ".gif", ".webp"];

export { isMediaStorageAvailable as isAttachmentStorageAvailable } from "./mediaDb.js";

/**
 * Um nome de arquivo de MIDI? (mesma régua do validador)
 *
 * @param {string} [name]
 * @returns {boolean}
 */
export function isMidiAttachmentName(name = "") {
  const ext = String(name).toLowerCase();
  return ext.endsWith(".mid") || ext.endsWith(".midi");
}

/**
 * Um anexo de partitura (PDF ou imagem)? MIDI fica de fora — é arquivo de
 * "tocar", não de leitura.
 *
 * @param {{ name?: string, type?: string }|null|undefined} attachment
 * @returns {boolean}
 */
export function isReadableAttachment(attachment) {
  if (!attachment) return false;
  if (isMidiAttachmentName(attachment.name)) return false;

  // Fonte única de verdade: o helper decide pdf/imagem por MIME ou extensão.
  const tipo = detectarTipoMaterial(attachment);
  return tipo === "pdf" || tipo === "image";
}

/**
 * Tipo do material: "pdf" | "image" | "outro".
 *
 * Detecta por MIME ou por extensão do nome. PDF: MIME `application/pdf` ou
 * extensão `.pdf`. Imagem: MIME `image/*` ou extensão de imagem. Senão: "outro".
 * A extensão (nome) é a fonte quando o MIME vem vazio/ausente.
 *
 * @param {{ blob?: Blob, type?: string, name?: string }|null|undefined} material
 * @returns {"pdf" | "image" | "outro"}
 */
export function detectarTipoMaterial(material = {}) {
  if (!material) return "outro";
  const { blob, type, name } = material;
  const typeStr = String(type ?? blob?.type ?? "").toLowerCase();
  const nameStr = String(name ?? "").toLowerCase();
  const dotIndex = nameStr.lastIndexOf(".");
  const ext = dotIndex === -1 ? "" : nameStr.slice(dotIndex);

  if (typeStr === "application/pdf" || ext === ".pdf") return "pdf";
  if (typeStr.startsWith("image/") || IMAGE_MATERIAL_EXTENSIONS.includes(ext)) {
    return "image";
  }
  return "outro";
}

/**
 * Tamanho de arquivo de um jeito fácil de ler ("2,3 MB", "512 KB").
 *
 * @param {number} bytes
 * @returns {string}
 */
export function formatAttachmentSize(bytes) {
  const size = Number(bytes);

  if (!Number.isFinite(size) || size <= 0) return "";

  if (size >= 1024 * 1024) {
    return `${(size / (1024 * 1024)).toFixed(1).replace(".", ",")} MB`;
  }

  return `${Math.max(1, Math.round(size / 1024))} KB`;
}

/**
 * Rótulo curto do tipo de anexo ("MIDI", "Imagem", "PDF").
 *
 * @param {{ name?: string, type?: string }|null|undefined} attachment
 * @returns {string}
 */
export function attachmentTypeLabel(attachment) {
  const name = String(attachment?.name ?? "").toLowerCase();

  if (isMidiAttachmentName(name)) return "MIDI";

  return String(attachment?.type ?? "").startsWith("image/") ? "Imagem" : "PDF";
}

/**
 * Confere o tipo e o tamanho antes de guardar.
 *
 * @param {{ name?: string, type?: string, size?: number }|null|undefined} file
 * @returns {{ ok: true } | { ok: false, error: string }}
 */
export function validateAttachmentFile(file) {
  if (!file) {
    return { ok: false, error: "Escolha um arquivo." };
  }

  const type = String(file.type ?? "").toLowerCase();
  const name = String(file.name ?? "").toLowerCase();

  const isMidi =
    name.endsWith(".mid") ||
    name.endsWith(".midi") ||
    type === "audio/midi" ||
    type === "audio/x-midi" ||
    type === "audio/mid" ||
    type === "audio/x-step";

  const materialTipo = detectarTipoMaterial(file);
  const isPdfOrImage = materialTipo === "pdf" || materialTipo === "image";

  if (!isMidi && !isPdfOrImage) {
    return { ok: false, error: "Use um MIDI, um PDF ou uma imagem." };
  }

  const size = Number(file.size);
  if (!Number.isFinite(size) || size <= 0) {
    return { ok: false, error: "O arquivo está vazio." };
  }

  if (size > ATTACHMENT_MAX_BYTES) {
    return { ok: false, error: "O arquivo passa de 10 MB. Escolha um menor." };
  }

  return { ok: true };
}

/**
 * Guarda o arquivo e devolve só os metadados.
 *
 * @param {File|Blob & { name?: string }} file
 * @param {{ id?: string }} [options]
 * @returns {Promise<
 *   | { ok: true, attachment: { id: string, name: string, type: string, size: number } }
 *   | { ok: false, error: string }
 * >}
 */
async function cloudUserId() {
  try {
    const { data } = await supabaseClient().auth.getSession();
    return data?.session?.user?.id ?? null;
  } catch {
    return null;
  }
}

export async function uploadAttachmentToCloud(id, blob) {
  const userId = await cloudUserId();
  if (!userId) return { ok: false, error: "Sem sessão ativa." };
  try {
    const path = `${userId}/${id}`;
    const { error } = await supabaseClient()
      .storage.from("attachments")
      .upload(path, blob, { upsert: true });
    if (error) return { ok: false, error: error.message };
    return { ok: true, path };
  } catch (error) {
    return { ok: false, error: error?.message ?? "Falha no upload." };
  }
}

export async function downloadAttachmentFromCloud(id) {
  const userId = await cloudUserId();
  if (!userId) return { ok: false, error: "Sem sessão ativa." };
  try {
    const path = `${userId}/${id}`;
    const { data, error } = await supabaseClient()
      .storage.from("attachments")
      .download(path);
    if (error || !data) return { ok: false, error: error?.message ?? "Não encontrado." };
    return { ok: true, blob: data };
  } catch (error) {
    return { ok: false, error: error?.message ?? "Falha no download." };
  }
}

export async function deleteAttachmentFromCloud(id) {
  const userId = await cloudUserId();
  if (!userId) return { ok: true };
  try {
    const path = `${userId}/${id}`;
    await supabaseClient().storage.from("attachments").remove([path]);
    return { ok: true };
  } catch {
    return { ok: true };
  }
}

export async function saveAttachment(file, options = {}) {
  const validation = validateAttachmentFile(file);
  if (!validation.ok) return validation;

  const id = options.id || createId("att");
  const name = String(file.name ?? "").trim() || "Arquivo";

  try {
    const db = await openMediaDatabase();

    await runStoreTransaction(db, ATTACHMENTS_STORE, "readwrite", (store) =>
      store.put({
        id,
        name,
        type: file.type,
        size: file.size,
        blob: file,
        updatedAt: new Date().toISOString(),
      }),
    );

    db.close();

    // Tenta enviar para a nuvem (se estiver conectado). Não bloqueia o fluxo.
    uploadAttachmentToCloud(id, file).catch(() => {});

    return {
      ok: true,
      attachment: { id, name, type: file.type, size: file.size },
    };
  } catch {
    return {
      ok: false,
      error: "Não foi possível guardar o arquivo neste navegador.",
    };
  }
}

/**
 * Carrega o arquivo guardado.
 *
 * @param {string} id
 * @returns {Promise<{ ok: true, blob: Blob } | { ok: false, error: string }>}
 */
export async function loadAttachment(id) {
  // 1. Tenta no IndexedDB local.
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
    // segue para o fallback na nuvem
  }

  // 2. Fallback: tenta baixar da nuvem (outro aparelho) e cacheia localmente.
  const downloaded = await downloadAttachmentFromCloud(id);
  if (downloaded.ok && downloaded.blob) {
    try {
      const db = await openMediaDatabase();
      await runStoreTransaction(db, ATTACHMENTS_STORE, "readwrite", (store) =>
        store.put({
          id,
          name: "Arquivo",
          type: downloaded.blob.type,
          size: downloaded.blob.size,
          blob: downloaded.blob,
          updatedAt: new Date().toISOString(),
        }),
      );
      db.close();
    } catch {
      // cache falhou; ainda retorna o blob
    }
    return { ok: true, blob: downloaded.blob };
  }

  return {
    ok: false,
    error: "O arquivo não foi encontrado neste aparelho.",
  };
}

/**
 * Remove todos os arquivos guardados neste navegador.
 *
 * Usado por "Apagar tudo" e pela importação de backup: os anexos antigos não
 * pertencem mais ao estado novo e não podem ficar ocupando espaço em silêncio.
 *
 * @returns {Promise<{ ok: boolean }>}
 */
export async function clearAttachments() {
  try {
    const db = await openMediaDatabase();

    await runStoreTransaction(db, ATTACHMENTS_STORE, "readwrite", (store) =>
      store.clear(),
    );

    db.close();

    return { ok: true };
  } catch {
    return { ok: false };
  }
}

/**
 * Remove o arquivo do aparelho.
 *
 * @param {string} id
 * @returns {Promise<{ ok: boolean }>}
 */
export async function deleteAttachment(id) {
  try {
    const db = await openMediaDatabase();

    await runStoreTransaction(db, ATTACHMENTS_STORE, "readwrite", (store) =>
      store.delete(id),
    );

    db.close();
  } catch {
    // segue
  }

  deleteAttachmentFromCloud(id).catch(() => {});

  return { ok: true };
}
