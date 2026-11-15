/**
 * Camada de armazenamento do 12 Notas (tarefa F1-02).
 *
 * O que é "localStorage"?
 * É um cofre simples que todo navegador oferece. Ele guarda textos (strings)
 * no próprio aparelho, por site. Não precisa de internet nem de conta.
 *
 * Limitações importantes:
 * - só guarda texto (por isso convertemos objetos em JSON);
 * - o espaço é pequeno (alguns megabytes);
 * - se o usuário limpar os dados do navegador, tudo se perde.
 *
 * Por isso, na Fase 1, também temos exportar/importar backup (F1-19/F1-20).
 */

import {
  APP_VERSION,
  createEmptyState,
  isValidState,
  normalizeState,
} from "../domain.js";

/** Chave onde o estado principal é guardado. */
export const STORAGE_KEY = "12notas:state";

/** Chave onde guardamos uma cópia de dados corrompidos, para não perder tudo. */
export const CORRUPT_STORAGE_KEY = "12notas:state:corrupt";

/**
 * Descobre o localStorage disponível.
 *
 * Em alguns navegadores (modo privado antigo, políticas de privacidade), só
 * o ato de acessar `localStorage` já lança erro. Por isso o `try/catch`.
 *
 * @returns {Storage|null}
 */
function getDefaultStorage() {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

/**
 * Lê o estado salvo.
 *
 * Regras de segurança:
 * 1. se não há nada salvo, devolve um estado vazio;
 * 2. se o texto não for JSON válido, guarda uma cópia em CORRUPT_STORAGE_KEY
 *    e devolve um estado vazio (o app abre, em vez de quebrar);
 * 3. se o formato não for reconhecido, faz o mesmo;
 * 4. se for de uma versão mais nova do app, também recusa — e preserva a
 *    cópia, para não sobrescrever dados de uma versão futura.
 *
 * @param {Storage|null} [storage]
 * @returns {import("../domain.js").AppState}
 */
export function loadState(storage = getDefaultStorage()) {
  if (!storage) return createEmptyState();

  let raw;
  try {
    raw = storage.getItem(STORAGE_KEY);
  } catch {
    return createEmptyState();
  }

  if (!raw) return createEmptyState();

  try {
    const parsed = JSON.parse(raw);

    if (!isValidState(parsed)) {
      throw new Error("Formato de dados inválido.");
    }

    if (parsed.version > APP_VERSION) {
      throw new Error("Dados salvos por uma versão mais nova do app.");
    }

    return migrateState(parsed);
  } catch {
    preserveCorruptCopy(raw, storage);
    return createEmptyState();
  }
}

/**
 * Grava o estado no navegador.
 *
 * Retorna um resultado em vez de lançar erro: assim a tela pode avisar
 * "não foi possível salvar" sem travar o app.
 *
 * @param {import("../domain.js").AppState} state
 * @param {Storage|null} [storage]
 * @returns {{ ok: true, savedAt: string } | { ok: false, error: string }}
 */
export function saveState(state, storage = getDefaultStorage()) {
  if (!storage) {
    return {
      ok: false,
      error: "Este navegador não permite salvar dados no aparelho.",
    };
  }

  try {
    const savedAt = new Date().toISOString();
    const payload = {
      ...state,
      version: APP_VERSION,
      updatedAt: savedAt,
    };

    storage.setItem(STORAGE_KEY, JSON.stringify(payload));
    return { ok: true, savedAt };
  } catch (error) {
    const isFull = error?.name === "QuotaExceededError" || error?.code === 22;

    return {
      ok: false,
      error: isFull
        ? "O espaço de armazenamento do navegador está cheio. Exporte um backup e remova dados antigos."
        : "Não foi possível salvar os dados neste navegador.",
    };
  }
}

/**
 * Apaga o estado principal (não apaga a cópia de dados corrompidos).
 *
 * @param {Storage|null} [storage]
 * @returns {boolean}
 */
export function clearState(storage = getDefaultStorage()) {
  if (!storage) return false;

  try {
    storage.removeItem(STORAGE_KEY);
    return true;
  } catch {
    return false;
  }
}

/**
 * Converte dados de versões antigas para o formato atual.
 *
 * Versão 1 → 2:
 * - cria a lista `pieces` (repertório), que antes não existia;
 * - cada item de rotina ganha `pieceIds` e `levadaId`;
 * - as configurações ganham `level`.
 *
 * Versão 2 → 3: cria `audioTracks` e os campos novos do metrônomo.
 *
 * Versão 3 → 5: cria `quiz` (progresso do jogo de teoria) e
 * `patternProgress` (progresso de cada padrão tocável). Os dois formatos
 * vieram de ramificações diferentes sobre a versão 3 e, juntos, formam a
 * versão 5.
 *
 * `normalizeState` preenche os campos que faltarem sem apagar o que já existe.
 * Por isso os dados antigos do usuário continuam funcionando.
 *
 * @param {import("../domain.js").AppState} state
 * @returns {import("../domain.js").AppState}
 */
export function migrateState(state) {
  return normalizeState({
    ...state,
    pieces: state.pieces ?? [],
    audioTracks: state.audioTracks ?? [],
    patternProgress: state.patternProgress ?? {},
    quiz: state.quiz,
  });
}

/**
 * Guarda uma cópia do texto que não conseguimos ler.
 *
 * Isso dá uma chance de recuperação manual no futuro, em vez de simplesmente
 * descartar os dados do usuário.
 *
 * @param {string} raw
 * @param {Storage} storage
 */
function preserveCorruptCopy(raw, storage) {
  try {
    storage.setItem(CORRUPT_STORAGE_KEY, raw);
    storage.removeItem(STORAGE_KEY);
  } catch {
    // Se nem isso funcionar, seguimos com o estado vazio.
  }
}
