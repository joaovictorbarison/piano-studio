/**
 * Backup manual (tarefas F1-19 e F1-20).
 *
 * Por que existe?
 * Os dados ficam no localStorage do navegador. Se o usuário limpar os dados
 * do navegador, trocar de aparelho ou usar o modo privado, tudo se perde.
 * O backup é um arquivo `.json` que ele guarda onde quiser (Drive, e-mail,
 * pasta) e pode trazer de volta depois.
 *
 * Formato do arquivo exportado:
 * {
 *   "app": "12-notas",
 *   "type": "backup",
 *   "appVersion": 5,
 *   "exportedAt": "2026-11-04T...",
 *   "data": { "version", "settings", "routines", "sessions", "pieces", "audioTracks", "patternProgress", "quiz", "updatedAt" }
 * }
 *
 * O campo `data` é o estado completo. A "capa" (app/type/exportedAt) serve
 * para reconhecer o arquivo e mostrar informações sem abrir o conteúdo.
 *
 * Importante: o backup guarda só os metadados dos anexos. O arquivo em si
 * (PDF/imagem) fica no IndexedDB e **não** entra no JSON.
 */

import { APP_VERSION, isValidState, normalizeState } from "../domain.js";

/** Marca que identifica um backup do 12 Notas. */
export const BACKUP_APP = "12-notas";

/** Tipo do arquivo, para distinguir de outros exports no futuro. */
export const BACKUP_TYPE = "backup";

function failure(error) {
  return { ok: false, error };
}

/**
 * Monta o objeto que será salvo no arquivo.
 *
 * Não alteramos o estado recebido: copiamos só os campos necessários. Assim
 * o backup não carrega lixo temporário da tela.
 *
 * @param {import("../domain.js").AppState} state
 * @param {Date} [exportedAt]
 * @returns {object}
 */
export function createBackupPayload(state, exportedAt = new Date()) {
  return {
    app: BACKUP_APP,
    type: BACKUP_TYPE,
    appVersion: APP_VERSION,
    exportedAt: exportedAt.toISOString(),
    data: {
      version: state.version ?? APP_VERSION,
      settings: state.settings,
      routines: state.routines,
      sessions: state.sessions,
      pieces: state.pieces ?? [],
      audioTracks: state.audioTracks ?? [],
      patternProgress: state.patternProgress ?? {},
      quiz: state.quiz,
      updatedAt: state.updatedAt,
    },
  };
}

/**
 * Lê e valida o texto de um arquivo de backup.
 *
 * Aceita dois formatos:
 * 1. o backup oficial (com a "capa" app/type/data);
 * 2. um estado "cru" (só version/settings/routines/sessions), para não
 *    quebrar arquivos exportados por versões anteriores.
 *
 * Devolve sempre um objeto com `ok`. Quem chama mostra o erro sem travar.
 *
 * @param {string} text
 * @returns
 *   | { ok: true, state: import("../domain.js").AppState, routines: number, sessions: number, pieces: number, audioTracks: number, exportedAt: string|null }
 *   | { ok: false, error: string }
 */
export function parseBackupFile(text) {
  if (typeof text !== "string" || !text.trim()) {
    return failure("O arquivo está vazio.");
  }

  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch {
    return failure(
      "O arquivo não é um JSON válido. Escolha um backup exportado pelo 12 Notas.",
    );
  }

  const isWrapped = parsed?.app === BACKUP_APP && parsed?.data;
  const candidate = isWrapped ? parsed.data : parsed;

  if (!candidate || typeof candidate !== "object" || Array.isArray(candidate)) {
    return failure("Este arquivo não parece ser um backup do 12 Notas.");
  }

  if (!isValidState(candidate)) {
    return failure("O backup não contém dados válidos do 12 Notas.");
  }

  if (candidate.version > APP_VERSION) {
    return failure(
      "Este backup foi criado por uma versão mais nova do app. Atualize o 12 Notas antes de importar.",
    );
  }

  const state = normalizeState(candidate);

  return {
    ok: true,
    state,
    routines: state.routines.length,
    sessions: state.sessions.length,
    pieces: state.pieces.length,
    audioTracks: state.audioTracks.length,
    exportedAt: typeof parsed?.exportedAt === "string" ? parsed.exportedAt : null,
  };
}

/**
 * Nome do arquivo com dia e hora, para não sobrescrever backups do mesmo dia.
 *
 * @param {Date} [date]
 * @returns {string}
 */
export function buildBackupFileName(date = new Date()) {
  const pad = (value) => String(value).padStart(2, "0");
  const day = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  const time = `${pad(date.getHours())}${pad(date.getMinutes())}`;

  return `12-notas-backup-${day}-${time}.json`;
}

/**
 * Gera o arquivo e dispara o download no navegador.
 *
 * Como funciona (conceito):
 * - `Blob` é um "pedaço de arquivo" criado na memória;
 * - `URL.createObjectURL` transforma esse pedaço em um endereço temporário;
 * - um link invisível (`<a download>`) é clicado pelo próprio código;
 * - depois revogamos o endereço para liberar memória.
 *
 * @param {import("../domain.js").AppState} state
 * @param {Date} [now]
 * @returns {{ ok: true, fileName: string } | { ok: false, error: string }}
 */
export function downloadBackup(state, now = new Date()) {
  try {
    const payload = createBackupPayload(state, now);
    const fileName = buildBackupFileName(now);
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");

    anchor.href = url;
    anchor.download = fileName;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();

    // Esperamos um instante antes de liberar: alguns navegadores cancelam o
    // download se o endereço for revogado imediatamente.
    setTimeout(() => URL.revokeObjectURL(url), 1000);

    return { ok: true, fileName };
  } catch {
    return failure("Não foi possível gerar o arquivo de backup.");
  }
}
