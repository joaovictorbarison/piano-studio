/**
 * Memória de BPM por exercício (F3-02).
 *
 * A chave da memória distingue exercícios do catálogo (`exercise:<exerciseId>`)
 * de exercícios digitados à mão (`name:<nome normalizado>`), o mesmo critério
 * que o app usa para identificar exercícios livres no histórico.
 */

import { clampBpm } from "./metronome.js";

/** Teto de entradas da memória de andamento por exercício. */
export const MAX_BPM_MEMORY_ENTRIES = 200;

/**
 * Normaliza um nome para a chave `name:`.
 *
 * Minúsculas, sem acentos, sem espaços duplicados e sem bordas.
 *
 * @param {unknown} value
 * @returns {string}
 */
export function normalizeExerciseName(value) {
  return String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/\s+/g, " ");
}

/**
 * Chave da memória de BPM para um item de rotina/sessão.
 *
 * @param {{ exerciseId?: string | null, name?: string | null } | null | undefined} item
 * @returns {string | null} `null` quando não há `exerciseId` nem nome útil.
 */
export function exerciseBpmKey(item) {
  if (!item || typeof item !== "object") return null;

  const id = String(item.exerciseId ?? "").trim();
  if (id) return `exercise:${id}`;

  const name = normalizeExerciseName(item.name);
  // Um nome sem letras ou números (só pontuação) não identifica o exercício.
  if (!name || !/[\p{L}\p{N}]/u.test(name)) return null;
  return `name:${name}`;
}

/**
 * Normaliza a memória de andamento por exercício vinda de storage/importação.
 *
 * Chaves vazias ou com mais de 64 caracteres são descartadas. Valores
 * não-finitos são descartados; valores numéricos (inclusive `"150"`) são
 * clampados a 40–220. Mantém no máximo `MAX_BPM_MEMORY_ENTRIES` entradas,
 * descartando as mais antigas.
 *
 * @param {unknown} value
 * @returns {Record<string, number>}
 */
export function normalizeBpmMemory(value) {
  if (!value || typeof value !== "object") return {};

  const entries = [];
  for (const [rawKey, rawValue] of Object.entries(value)) {
    const key = String(rawKey ?? "").trim();
    if (!key || key.length > 64) continue;

    const numeric = Number(rawValue);
    if (!Number.isFinite(numeric)) continue;

    entries.push([key, clampBpm(numeric)]);
  }

  const kept = entries.slice(-MAX_BPM_MEMORY_ENTRIES);
  return Object.fromEntries(kept);
}
