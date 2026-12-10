/**
 * Faixas de backing track compartilhadas pelo professor.
 *
 * A biblioteca do professor vive no Supabase (tabela `backing_tracks` + bucket
 * `faixas`). O aluno baixa os metadados na sincronização e o áudio sob
 * demanda, guardando o Blob no mesmo `AUDIO_STORE` das faixas próprias.
 */

import { createId } from "../domain.js";
import { validateAudioFile, validateAudioMetadata } from "./audioTracks.js";
import {
  AUDIO_STORE,
  openMediaDatabase,
  runStoreTransaction,
} from "./mediaDb.js";
import { cloudUserId } from "./cloudSync.js";
import { supabaseClient } from "./supabase.js";

/** Bucket de áudio compartilhado. */
const BACKING_BUCKET = "faixas";

/** Chave do cache local do aluno. */
export const BACKING_TRACKS_CACHE_KEY = "12notas:faixas:v1";

/** Mensagem padrão quando falta sessão. */
const SEM_SESSAO = "Sem sessão ativa.";

function erroFaixa(error, fallback) {
  if (error && typeof error === "object" && "message" in error) {
    const message = String(error.message ?? "").trim();
    if (message) return message;
  }
  const message = String(error ?? "").trim();
  return message || fallback;
}

/**
 * Normaliza uma linha da tabela `backing_tracks`.
 *
 * @param {unknown} row
 * @returns {object|null}
 */
export function normalizeBackingTrackRow(row) {
  if (!row || typeof row !== "object") return null;

  const id = String(row.id ?? "").trim();
  if (!id) return null;

  const professorId = String(row.professor_id ?? "").trim();
  if (!professorId) return null;

  const name = String(row.name ?? "").trim();
  if (!name) return null;

  const originalBpm = Number(row.original_bpm);
  if (!Number.isFinite(originalBpm)) return null;

  const path = String(row.path ?? "").trim();
  if (!path) return null;

  return {
    id,
    professorId,
    name: name.slice(0, 80),
    originalBpm: Math.min(220, Math.max(40, Math.round(originalBpm))),
    timeSignature: String(row.time_signature ?? "4/4"),
    mode: row.mode === "follow" ? "follow" : "original",
    durationSec: Number.isFinite(Number(row.duration_sec))
      ? Math.round(Number(row.duration_sec))
      : 0,
    size: Number.isFinite(Number(row.size)) ? Math.round(Number(row.size)) : 0,
    type: String(row.type ?? ""),
    path,
    createdAt: row.created_at || new Date().toISOString(),
    updatedAt: row.updated_at || null,
  };
}

/* ── Cache local ─────────────────────────────────────────────────────────── */

function cacheEntryIsValid(entry) {
  if (!entry || typeof entry !== "object" || Array.isArray(entry)) return false;
  if (typeof entry.studentId !== "string" || !entry.studentId.trim()) return false;
  if (!Array.isArray(entry.tracks)) return false;
  return true;
}

export function readBackingTracksCache(storage = globalThis.localStorage) {
  if (!storage) return null;
  try {
    const raw = storage.getItem(BACKING_TRACKS_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!cacheEntryIsValid(parsed)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function writeBackingTracksCache(entry, storage = globalThis.localStorage) {
  if (!storage || !cacheEntryIsValid(entry)) return false;
  try {
    storage.setItem(BACKING_TRACKS_CACHE_KEY, JSON.stringify(entry));
    return true;
  } catch {
    return false;
  }
}

export function clearBackingTracksCache(storage = globalThis.localStorage) {
  if (!storage) return;
  try {
    storage.removeItem(BACKING_TRACKS_CACHE_KEY);
  } catch {
    // best-effort
  }
}

export function cacheForStudent(cache, studentId) {
  const alvo = typeof studentId === "string" ? studentId.trim() : "";
  const dono = typeof cache?.studentId === "string" ? cache.studentId.trim() : "";
  return alvo && dono && alvo === dono ? cache : null;
}

/* ── Nuvem ───────────────────────────────────────────────────────────────── */

export async function listarFaixasDoProfessor() {
  try {
    const { data, error } = await supabaseClient()
      .from("backing_tracks")
      .select("*");

    if (error) {
      return { ok: false, error: erroFaixa(error, "Não foi possível carregar as faixas.") };
    }

    const tracks = (Array.isArray(data) ? data : [])
      .map(normalizeBackingTrackRow)
      .filter(Boolean);

    const professorId =
      tracks.length > 0 ? tracks[0].professorId : null;

    return { ok: true, professorId, tracks };
  } catch (error) {
    return { ok: false, error: erroFaixa(error, "Não foi possível carregar as faixas.") };
  }
}

export async function listarMinhasFaixas() {
  try {
    const userId = await cloudUserId();
    if (!userId) return { ok: false, error: SEM_SESSAO };

    const { data, error } = await supabaseClient()
      .from("backing_tracks")
      .select("*")
      .eq("professor_id", userId);

    if (error) {
      return { ok: false, error: erroFaixa(error, "Não foi possível carregar suas faixas.") };
    }

    const tracks = (Array.isArray(data) ? data : [])
      .map(normalizeBackingTrackRow)
      .filter(Boolean);

    return { ok: true, tracks };
  } catch (error) {
    return { ok: false, error: erroFaixa(error, "Não foi possível carregar suas faixas.") };
  }
}

export async function enviarFaixaCompartilhada(file, metadata = {}) {
  const fileValidation = validateAudioFile(file);
  if (!fileValidation.ok) return fileValidation;

  const metaValidation = validateAudioMetadata(metadata);
  if (!metaValidation.ok) return metaValidation;

  try {
    const userId = await cloudUserId();
    if (!userId) return { ok: false, error: SEM_SESSAO };

    const id = createId("aud");
    const path = `${userId}/${id}`;

    const { error: uploadError } = await supabaseClient()
      .storage.from(BACKING_BUCKET)
      .upload(path, file, { upsert: false });

    if (uploadError) {
      return { ok: false, error: erroFaixa(uploadError, "Não foi possível enviar a faixa.") };
    }

    const { data, error } = await supabaseClient()
      .from("backing_tracks")
      .insert({
        id,
        professor_id: userId,
        name: String(metadata.name ?? "").trim().slice(0, 80),
        original_bpm: Number(metadata.originalBpm),
        time_signature: metadata.timeSignature || "4/4",
        mode: metadata.mode === "follow" ? "follow" : "original",
        duration_sec: Number.isFinite(Number(metadata.durationSec))
          ? Math.round(Number(metadata.durationSec))
          : 0,
        size: Number(file.size ?? 0),
        type: String(file.type ?? ""),
        path,
      })
      .select("*")
      .single();

    if (error) {
      await supabaseClient().storage.from(BACKING_BUCKET).remove([path]);
      return { ok: false, error: erroFaixa(error, "Não foi possível salvar a faixa.") };
    }

    return { ok: true, track: normalizeBackingTrackRow(data) };
  } catch (error) {
    return { ok: false, error: erroFaixa(error, "Não foi possível enviar a faixa.") };
  }
}

export async function removerFaixaCompartilhada(id) {
  try {
    const userId = await cloudUserId();
    if (!userId) return { ok: false, error: SEM_SESSAO };

    // Descobre o path antes de apagar a linha.
    const { data: existing } = await supabaseClient()
      .from("backing_tracks")
      .select("path")
      .eq("professor_id", userId)
      .eq("id", String(id ?? ""))
      .maybeSingle();

    const { error } = await supabaseClient()
      .from("backing_tracks")
      .delete()
      .eq("professor_id", userId)
      .eq("id", String(id ?? ""));

    if (error) {
      return { ok: false, error: erroFaixa(error, "Não foi possível remover a faixa.") };
    }

    const path = existing?.path;
    if (path) {
      try {
        await supabaseClient().storage.from(BACKING_BUCKET).remove([path]);
      } catch {
        // best-effort
      }
    }

    return { ok: true };
  } catch (error) {
    return { ok: false, error: erroFaixa(error, "Não foi possível remover a faixa.") };
  }
}

export async function baixarFaixaDoProfessor(track) {
  const path = String(track?.path ?? "").trim();
  if (!path) {
    return { ok: false, error: "Não foi possível baixar a faixa do professor." };
  }

  const id = String(track?.id ?? "").trim();
  if (!id) {
    return { ok: false, error: "Não foi possível baixar a faixa do professor." };
  }

  // 1. Tenta no IndexedDB local.
  try {
    const db = await openMediaDatabase();
    const record = await runStoreTransaction(db, AUDIO_STORE, "readonly", (store) =>
      store.get(id),
    );
    db.close();
    if (record?.blob) {
      return { ok: true, blob: record.blob };
    }
  } catch {
    // segue para o download
  }

  // 2. Download do bucket.
  try {
    const { data, error } = await supabaseClient()
      .storage.from(BACKING_BUCKET)
      .download(path);

    if (error || !data) {
      return { ok: false, error: "Conecte-se para baixar a faixa do professor." };
    }

    // 3. Cache best-effort.
    try {
      const db = await openMediaDatabase();
      await runStoreTransaction(db, AUDIO_STORE, "readwrite", (store) =>
        store.put({
          id,
          blob: data,
          updatedAt: new Date().toISOString(),
        }),
      );
      db.close();
    } catch {
      // cache falhou; ainda retorna o blob
    }

    return { ok: true, blob: data };
  } catch {
    return { ok: false, error: "Conecte-se para baixar a faixa do professor." };
  }
}
