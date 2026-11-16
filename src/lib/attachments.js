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

/** Limite por arquivo: 10 MB. */
export const ATTACHMENT_MAX_BYTES = 10 * 1024 * 1024;

export { isMediaStorageAvailable as isAttachmentStorageAvailable } from "./mediaDb.js";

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

  const isPdfOrImage =
    type === "application/pdf" || type.startsWith("image/");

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
  try {
    const db = await openMediaDatabase();

    const record = await runStoreTransaction(
      db,
      ATTACHMENTS_STORE,
      "readonly",
      (store) => store.get(id),
    );

    db.close();

    if (!record) {
      return {
        ok: false,
        error: "O arquivo não foi encontrado neste aparelho.",
      };
    }

    return { ok: true, blob: record.blob };
  } catch {
    return {
      ok: false,
      error: "Não foi possível abrir o arquivo neste navegador.",
    };
  }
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

    return { ok: true };
  } catch {
    return { ok: false };
  }
}
