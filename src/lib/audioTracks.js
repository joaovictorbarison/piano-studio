/**
 * Faixas de áudio enviadas pelo aluno (F3).
 *
 * O arquivo de som fica no IndexedDB, junto dos anexos, através do mesmo
 * abridor (`mediaDb.js`). Aqui cuidamos de validar o arquivo, guardar o Blob e
 * calcular como ele deve tocar:
 *
 * - **Tempo original:** o áudio mantém o andamento da gravação.
 * - **Seguir o metrônomo:** a taxa de reprodução acompanha o BPM, com o tom
 *   preservado (`preservesPitch`). Se o navegador não preserva o tom, a faixa
 *   toca no tempo original e a tela avisa — o metadado não é reescrito.
 */

import { createId } from "../domain.js";
import {
  AUDIO_STORE,
  openMediaDatabase,
  runStoreTransaction,
} from "./mediaDb.js";

/** Limite por arquivo: 25 MB. */
export const AUDIO_MAX_BYTES = 25 * 1024 * 1024;

export const MIN_AUDIO_BPM = 40;
export const MAX_AUDIO_BPM = 220;

/** Extensões aceitas quando o navegador não informa o tipo do arquivo. */
export const AUDIO_EXTENSIONS = ["mp3", "m4a", "wav", "ogg", "aac", "flac"];

/**
 * Confere o tipo e o tamanho do arquivo antes de guardar.
 *
 * @param {{ name?: string, type?: string, size?: number }|null|undefined} file
 * @returns {{ ok: true } | { ok: false, error: string }}
 */
export function validateAudioFile(file) {
  if (!file) {
    return { ok: false, error: "Escolha um arquivo de áudio." };
  }

  const type = String(file.type ?? "");
  const name = String(file.name ?? "");
  const extension = name.includes(".")
    ? name.split(".").pop().toLowerCase()
    : "";
  const isAllowed =
    type.startsWith("audio/") || AUDIO_EXTENSIONS.includes(extension);

  if (!isAllowed) {
    return {
      ok: false,
      error: "Use um arquivo de áudio: MP3, M4A, WAV, OGG, AAC ou FLAC.",
    };
  }

  const size = Number(file.size);
  if (!Number.isFinite(size) || size <= 0) {
    return { ok: false, error: "O arquivo de áudio está vazio." };
  }

  if (size > AUDIO_MAX_BYTES) {
    return {
      ok: false,
      error: "O áudio passa de 25 MB. Escolha um arquivo menor.",
    };
  }

  return { ok: true };
}

/**
 * Confere nome e BPM informados no formulário.
 *
 * @param {{ name?: string, originalBpm?: number }} metadata
 * @returns {{ ok: true } | { ok: false, error: string }}
 */
export function validateAudioMetadata(metadata = {}) {
  const name = String(metadata.name ?? "").trim();

  if (!name) {
    return { ok: false, error: "Dê um nome para a faixa." };
  }

  if (name.length > 80) {
    return { ok: false, error: "O nome pode ter no máximo 80 caracteres." };
  }

  const bpm = Number(metadata.originalBpm);
  if (
    !Number.isInteger(bpm) ||
    bpm < MIN_AUDIO_BPM ||
    bpm > MAX_AUDIO_BPM
  ) {
    return {
      ok: false,
      error: `O BPM original precisa ser um número inteiro entre ${MIN_AUDIO_BPM} e ${MAX_AUDIO_BPM}.`,
    };
  }

  return { ok: true };
}

/**
 * Guarda o arquivo de áudio e devolve só a identidade dele.
 *
 * @param {File|Blob & { name?: string, type?: string, size?: number }} file
 * @param {{ id?: string }} [options]
 * @returns {Promise<
 *   | { ok: true, track: { id: string, size: number, type: string } }
 *   | { ok: false, error: string }
 * >}
 */
export async function saveAudioTrack(file, options = {}) {
  const validation = validateAudioFile(file);
  if (!validation.ok) return validation;

  const id = options.id || createId("aud");
  const type = String(file.type ?? "");

  try {
    const db = await openMediaDatabase();

    await runStoreTransaction(db, AUDIO_STORE, "readwrite", (store) =>
      store.put({
        id,
        blob: file,
        updatedAt: new Date().toISOString(),
      }),
    );

    db.close();

    return { ok: true, track: { id, size: file.size, type } };
  } catch {
    return {
      ok: false,
      error: "Não foi possível guardar o áudio neste navegador.",
    };
  }
}

/**
 * Carrega o arquivo de áudio guardado.
 *
 * @param {string} id
 * @returns {Promise<{ ok: true, blob: Blob } | { ok: false, error: string }>}
 */
export async function loadAudioTrack(id) {
  try {
    const db = await openMediaDatabase();

    const record = await runStoreTransaction(db, AUDIO_STORE, "readonly", (store) =>
      store.get(id),
    );

    db.close();

    if (!record) {
      return {
        ok: false,
        error: "O arquivo de áudio não foi encontrado neste aparelho.",
      };
    }

    return { ok: true, blob: record.blob };
  } catch {
    return {
      ok: false,
      error: "Não foi possível abrir o áudio neste navegador.",
    };
  }
}

/**
 * Remove uma faixa do aparelho.
 *
 * @param {string} id
 * @returns {Promise<{ ok: boolean }>}
 */
export async function deleteAudioTrack(id) {
  try {
    const db = await openMediaDatabase();

    await runStoreTransaction(db, AUDIO_STORE, "readwrite", (store) =>
      store.delete(id),
    );

    db.close();

    return { ok: true };
  } catch {
    return { ok: false };
  }
}

/**
 * Remove todas as faixas guardadas neste navegador.
 *
 * @returns {Promise<{ ok: boolean }>}
 */
export async function clearAudioTracks() {
  try {
    const db = await openMediaDatabase();

    await runStoreTransaction(db, AUDIO_STORE, "readwrite", (store) =>
      store.clear(),
    );

    db.close();

    return { ok: true };
  } catch {
    return { ok: false };
  }
}

/**
 * Calcula a taxa de reprodução para acompanhar o metrônomo.
 *
 * A taxa fica entre 0,5× e 2× para não destruir o áudio.
 *
 * @param {number} originalBpm
 * @param {number} targetBpm
 * @returns {number}
 */
export function followRate(originalBpm, targetBpm) {
  const original = Number(originalBpm);
  const target = Number(targetBpm);

  if (!Number.isFinite(original) || original <= 0) return 1;

  return Math.min(2, Math.max(0.5, target / original));
}

/**
 * Avisa quando a taxa sai da faixa em que o áudio ainda soa natural.
 *
 * @param {number} rate
 * @returns {string|null}
 */
export function getRateWarning(rate) {
  const numeric = Number(rate);

  if (!Number.isFinite(numeric)) return null;
  if (numeric < 0.67 || numeric > 1.5) {
    return "O tempo ficou fora da faixa segura; o áudio pode soar estranho.";
  }

  return null;
}

/**
 * Decide como a faixa deve tocar num dado momento.
 *
 * @param {{
 *   mode?: "original"|"follow",
 *   originalBpm?: number,
 *   targetBpm?: number,
 *   pitchSupported?: boolean
 * }} input
 * @returns {{ rate: number, preservesPitch: boolean, warning: string|null }}
 */
export function getPlaybackPlan({
  mode,
  originalBpm,
  targetBpm,
  pitchSupported = false,
} = {}) {
  if (mode !== "follow") {
    return { rate: 1, preservesPitch: false, warning: null };
  }

  const rate = followRate(originalBpm, targetBpm);
  const preservesPitch = pitchSupported;

  let warning = null;
  if (!pitchSupported) {
    warning =
      "Este navegador não preserva o tom; a faixa pode soar estranha em velocidades diferentes.";
  } else {
    warning = getRateWarning(rate);
  }

  return { rate, preservesPitch, warning };
}

/**
 * Diz se o elemento de áudio preserva o tom ao mudar a velocidade.
 *
 * A propriedade padrão é `preservesPitch`; navegadores antigos usam o prefixo
 * `webkitPreservesPitch`.
 *
 * @param {object|null} [target]
 * @returns {boolean}
 */
export function supportsPitchPreservation(
  target = globalThis.HTMLMediaElement?.prototype,
) {
  if (!target || typeof target !== "object") return false;

  return "preservesPitch" in target || "webkitPreservesPitch" in target;
}

/**
 * Aplica um plano de reprodução ao elemento de áudio.
 *
 * Só escreve `preservesPitch` quando o navegador oferece a propriedade. Criar
 * a propriedade num navegador sem suporte faria a próxima detecção achar que
 * ele suporta — e o tom mudaria justamente no aparelho que não sabe preservá-lo.
 *
 * @param {object|null} audio
 * @param {{ rate: number, preservesPitch: boolean }|null} plan
 * @returns {boolean} `true` quando o elemento aceitou o plano
 */
export function applyPlaybackPlan(audio, plan) {
  if (!audio || !plan) return false;

  const key = "preservesPitch" in audio
    ? "preservesPitch"
    : "webkitPreservesPitch" in audio
      ? "webkitPreservesPitch"
      : "";

  if (key) audio[key] = Boolean(plan.preservesPitch);

  audio.playbackRate = Number(plan.rate) || 1;
  return true;
}

/**
 * Solta o elemento de áudio ao sair da tela.
 *
 * Pausar antes de revogar a URL evita que o som continue tocando "fantasma",
 * sem nenhum controle visível para parar.
 *
 * @param {object|null} audio
 */
export function releaseAudioElement(audio) {
  if (!audio) return;

  try {
    audio.pause?.();
  } catch {
    // O elemento pode já estar sem fonte; seguir é correto.
  }

  try {
    audio.removeAttribute?.("src");
    audio.load?.();
  } catch {
    // Sem suporte a `load`, a URL revogada já impede novos trechos.
  }
}
