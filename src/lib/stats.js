/**
 * Cálculos de progresso (base para as telas Hoje e Progresso).
 *
 * Separar contas de interface é uma boa prática: aqui não há botão nem cor,
 * só lógica. Assim podemos testar os números sem abrir o navegador.
 */

import { toDateKey } from "../domain.js";

/**
 * Converte "AAAA-MM-DD" em uma data local ao meio-dia.
 *
 * Meio-dia evita sustos com horário de verão: se somarmos dias à meia-noite,
 * uma mudança de fuso pode pular ou repetir uma hora.
 *
 * @param {string} key
 * @returns {Date}
 */
export function parseDateKey(key) {
  const [year, month, day] = String(key).split("-").map(Number);
  return new Date(year, month - 1, day, 12, 0, 0, 0);
}

/**
 * Devolve os 7 dias da semana atual, de segunda a domingo.
 *
 * @param {Date} [today]
 * @returns {Array<{ key: string, label: string, date: Date }>}
 */
export function getWeekDays(today = new Date()) {
  const base = new Date(
    today.getFullYear(),
    today.getMonth(),
    today.getDate(),
    12,
    0,
    0,
    0,
  );
  const weekday = base.getDay(); // 0 = domingo, 1 = segunda...
  const offsetToMonday = weekday === 0 ? -6 : 1 - weekday;
  const labels = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"];

  return labels.map((label, index) => {
    const date = new Date(base);
    date.setDate(base.getDate() + offsetToMonday + index);
    return { key: toDateKey(date), label, date };
  });
}

/**
 * Soma os minutos por dia.
 *
 * @param {import("../domain.js").PracticeSession[]} sessions
 * @returns {Record<string, number>}
 */
export function getMinutesByDate(sessions) {
  return (sessions ?? []).reduce((totals, session) => {
    if (!session?.date) return totals;
    totals[session.date] = (totals[session.date] ?? 0) + (Number(session.minutes) || 0);
    return totals;
  }, {});
}

/**
 * Devolve os minutos de cada dia da semana atual.
 *
 * @param {import("../domain.js").PracticeSession[]} sessions
 * @param {Date} [today]
 * @returns {Array<{ key: string, label: string, date: Date, minutes: number }>}
 */
export function getWeekData(sessions, today = new Date()) {
  const byDate = getMinutesByDate(sessions);
  return getWeekDays(today).map((day) => ({
    ...day,
    minutes: byDate[day.key] ?? 0,
  }));
}

/**
 * Soma os minutos da semana atual.
 *
 * @param {import("../domain.js").PracticeSession[]} sessions
 * @param {Date} [today]
 * @returns {number}
 */
export function getWeekMinutes(sessions, today = new Date()) {
  return getWeekData(sessions, today).reduce((total, day) => total + day.minutes, 0);
}

/**
 * Soma todos os minutos registrados.
 *
 * @param {import("../domain.js").PracticeSession[]} sessions
 * @returns {number}
 */
export function getTotalMinutes(sessions) {
  return (sessions ?? []).reduce(
    (total, session) => total + (Number(session.minutes) || 0),
    0,
  );
}

/**
 * Lista os dias (sem repetir) em que houve prática.
 *
 * @param {import("../domain.js").PracticeSession[]} sessions
 * @returns {Set<string>}
 */
export function getPracticeDates(sessions) {
  return new Set(
    (sessions ?? []).map((session) => session?.date).filter(Boolean),
  );
}

/**
 * Calcula a ofensiva atual (dias seguidos com prática).
 *
 * Regra: conta a partir de hoje; se hoje ainda não houve prática, começa
 * a contar de ontem. Assim a ofensiva não “zera” só porque o dia começou.
 *
 * @param {import("../domain.js").PracticeSession[]} sessions
 * @param {Date} [today]
 * @returns {number}
 */
export function calculateStreak(sessions, today = new Date()) {
  const dates = getPracticeDates(sessions);
  if (dates.size === 0) return 0;

  const cursor = new Date(
    today.getFullYear(),
    today.getMonth(),
    today.getDate(),
    12,
    0,
    0,
    0,
  );

  if (!dates.has(toDateKey(cursor))) {
    cursor.setDate(cursor.getDate() - 1);
  }

  let streak = 0;
  while (dates.has(toDateKey(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }

  return streak;
}

/**
 * Calcula o recorde de dias seguidos.
 *
 * @param {import("../domain.js").PracticeSession[]} sessions
 * @returns {number}
 */
export function calculateBestStreak(sessions) {
  const sorted = [...getPracticeDates(sessions)].sort();
  if (sorted.length === 0) return 0;

  let best = 1;
  let current = 1;

  for (let index = 1; index < sorted.length; index += 1) {
    const previous = parseDateKey(sorted[index - 1]);
    const next = parseDateKey(sorted[index]);
    const differenceInDays = Math.round((next - previous) / 86400000);

    current = differenceInDays === 1 ? current + 1 : 1;
    if (current > best) best = current;
  }

  return best;
}

/**
 * Devolve a sessão mais recente (ou null).
 *
 * @param {import("../domain.js").PracticeSession[]} sessions
 * @returns {import("../domain.js").PracticeSession|null}
 */
export function getLastSession(sessions) {
  const sorted = [...(sessions ?? [])].sort((a, b) => {
    const byDate = String(b.date ?? "").localeCompare(String(a.date ?? ""));
    if (byDate !== 0) return byDate;
    return String(b.createdAt ?? "").localeCompare(String(a.createdAt ?? ""));
  });

  return sorted[0] ?? null;
}

/**
 * Soma o tempo de prática por peça.
 *
 * Um exercício pode estar ligado a mais de uma peça (ex.: um trecho que
 * junta duas músicas). Nesse caso o tempo conta para cada peça ligada — é o
 * que o aluno espera ao ver "tempo nesta peça".
 *
 * Sessões antigas não têm `items` com `pieceIds` e são ignoradas sem erro.
 *
 * @param {import("../domain.js").PracticeSession[]} sessions
 * @returns {Map<string, number>} segundos por id de peça
 */
export function getSecondsByPiece(sessions) {
  const totals = new Map();

  (Array.isArray(sessions) ? sessions : []).forEach((session) => {
    (Array.isArray(session.items) ? session.items : []).forEach((item) => {
      const seconds = Number(item.seconds);
      if (!Number.isFinite(seconds) || seconds <= 0) return;

      (Array.isArray(item.pieceIds) ? item.pieceIds : []).forEach((pieceId) => {
        totals.set(pieceId, (totals.get(pieceId) ?? 0) + seconds);
      });
    });
  });

  return totals;
}

/**
 * Devolve o tempo total de uma peça em segundos.
 *
 * @param {import("../domain.js").PracticeSession[]} sessions
 * @param {string} pieceId
 * @returns {number}
 */
export function getPieceSeconds(sessions, pieceId) {
  return getSecondsByPiece(sessions).get(pieceId) ?? 0;
}

/**
 * Formata minutos de um jeito amigável.
 *
 * @param {number} minutes
 * @returns {string}
 */
export function formatMinutes(minutes) {
  const value = Math.max(0, Number(minutes) || 0);
  if (value < 60) return `${value} min`;

  const hours = value / 60;
  return `${hours.toFixed(1).replace(".", ",")} h`;
}

/**
 * Formata segundos para leitura humana.
 *
 * Devolve `null` quando o dado não existe (sessões antigas, que só guardaram
 * os nomes dos exercícios). Quem chama decide mostrar "não registrado".
 *
 * @param {number|null|undefined} seconds
 * @returns {string|null}
 */
export function formatSeconds(seconds) {
  if (seconds === null || seconds === undefined || Number.isNaN(Number(seconds))) {
    return null;
  }

  const value = Math.max(0, Math.round(Number(seconds)));
  if (value < 60) return `${value} s`;

  const minutes = Math.floor(value / 60);
  const rest = value % 60;

  return rest === 0 ? `${minutes} min` : `${minutes} min ${rest} s`;
}
