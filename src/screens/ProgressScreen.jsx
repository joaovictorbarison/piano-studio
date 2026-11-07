/**
 * Tela "Progresso": números e histórico das sessões salvas.
 *
 * F1-17: histórico ordenado, filtro por período e acesso ao detalhe de cada
 * sessão (onde ficam a anotação e o tempo por exercício).
 */

import { useState } from "react";
import {
  Award,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  Clock,
  Flame,
  ListMusic,
  Music,
} from "lucide-react";

import {
  Badge,
  Card,
  EmptyState,
  MetricCard,
  PageHeader,
  WeeklyChart,
} from "../components/ui.jsx";
import { toDateKey } from "../domain.js";
import {
  calculateBestStreak,
  calculateStreak,
  formatMinutes,
  formatSeconds,
  getSecondsByPiece,
  getTotalMinutes,
  getWeekData,
} from "../lib/stats.js";
import { classNames } from "../lib/classNames.js";

const PERIODS = [
  { id: "7", label: "7 dias", days: 7 },
  { id: "30", label: "30 dias", days: 30 },
  { id: "all", label: "Tudo", days: null },
];

function formatSessionDate(dateKey) {
  const [year, month, day] = String(dateKey).split("-").map(Number);
  const date = new Date(year, month - 1, day, 12);

  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

/**
 * Data limite do filtro (hoje menos N dias), ao meio-dia para evitar
 * problemas de fuso na virada do dia.
 */
function getCutoffKey(days) {
  const cutoff = new Date();
  cutoff.setHours(12, 0, 0, 0);
  cutoff.setDate(cutoff.getDate() - days);
  return toDateKey(cutoff);
}

function countItems(session) {
  if (Array.isArray(session.items) && session.items.length > 0) {
    return session.items.length;
  }
  return Array.isArray(session.completedItems) ? session.completedItems.length : 0;
}

export function ProgressScreen({ sessions, pieces = [], onNavigate, onOpenSession }) {
  const [period, setPeriod] = useState("all");

  const sortedSessions = [...sessions].sort((a, b) => {
    const byDate = String(b.date ?? "").localeCompare(String(a.date ?? ""));
    if (byDate !== 0) return byDate;
    return String(b.createdAt ?? "").localeCompare(String(a.createdAt ?? ""));
  });

  const selected = PERIODS.find((entry) => entry.id === period) ?? PERIODS[2];
  const visibleSessions = selected.days
    ? sortedSessions.filter((session) => session.date >= getCutoffKey(selected.days))
    : sortedSessions;

  const weekData = getWeekData(sessions);
  const totalMinutes = getTotalMinutes(sessions);
  const streak = calculateStreak(sessions);
  const bestStreak = calculateBestStreak(sessions);

  /**
   * Cruza o tempo somado por peça com o repertório atual.
   *
   * Peças excluídas não aparecem aqui: o histórico delas continua legível na
   * sessão, mas não faz sentido listar uma peça que já saiu do repertório.
   */
  const pieceTotals = [...getSecondsByPiece(sessions).entries()]
    .map(([pieceId, seconds]) => {
      const piece = pieces.find((entry) => entry.id === pieceId);
      return piece ? { id: pieceId, title: piece.title, seconds } : null;
    })
    .filter(Boolean)
    .sort((a, b) => b.seconds - a.seconds)
    .slice(0, 5);

  const maxPieceSeconds = pieceTotals[0]?.seconds ?? 0;

  return (
    <div>
      <PageHeader
        eyebrow="Progresso"
        title="Sua evolução"
        subtitle="Tudo o que aparece aqui vem das sessões que você concluiu."
      />

      <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        <MetricCard
          icon={Flame}
          value={streak}
          label="dias seguidos"
          tone="amber"
        />
        <MetricCard
          icon={Award}
          value={bestStreak}
          label="recorde de sequência"
          tone="blue"
        />
        <MetricCard
          icon={Clock}
          value={formatMinutes(totalMinutes)}
          label="tempo total"
          tone="green"
        />
        <MetricCard
          icon={CheckCircle2}
          value={sessions.length}
          label="sessões concluídas"
          tone="amber"
        />
      </div>

      <Card className="mt-4">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold text-slate-100">Semana atual</h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Minutos praticados por dia
            </p>
          </div>
          <Badge tone="slate">Seg — Dom</Badge>
        </div>
        <WeeklyChart data={weekData} />
      </Card>

      {pieceTotals.length > 0 && (
        <Card className="mt-4">
          <div className="mb-3 flex items-start justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-slate-100">
                Tempo por peça
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Onde o seu estudo do repertório foi investido
              </p>
            </div>
            <Badge tone="slate">
              {pieceTotals.length === 1
                ? "1 peça"
                : `${pieceTotals.length} peças`}
            </Badge>
          </div>

          <ul className="space-y-3">
            {pieceTotals.map((piece) => (
              <li key={piece.id} className="flex items-center gap-3">
                <div className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-emerald-500/20 bg-emerald-500/10 text-emerald-300">
                  <Music className="h-3.5 w-3.5" />
                </div>

                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-slate-200">
                    {piece.title}
                  </p>
                  <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-800">
                    <div
                      className="h-full rounded-full bg-amber-400"
                      style={{
                        width: `${Math.max(
                          6,
                          Math.round((piece.seconds / maxPieceSeconds) * 100),
                        )}%`,
                      }}
                    />
                  </div>
                </div>

                <span className="shrink-0 text-xs font-semibold text-slate-300">
                  {formatSeconds(piece.seconds)}
                </span>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <div className="mt-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-slate-100">Histórico</h2>

          <div className="flex gap-1">
            {PERIODS.map((entry) => (
              <button
                key={entry.id}
                type="button"
                onClick={() => setPeriod(entry.id)}
                aria-pressed={period === entry.id}
                className={classNames(
                  "inline-flex min-h-11 items-center rounded-full border px-3 text-[11px] font-semibold transition",
                  period === entry.id
                    ? "border-amber-500/30 bg-amber-500/10 text-amber-300"
                    : "border-slate-800 text-slate-400 hover:bg-slate-800/60 hover:text-slate-200",
                )}
              >
                {entry.label}
              </button>
            ))}
          </div>
        </div>

        {sortedSessions.length === 0 ? (
          <EmptyState
            icon={ListMusic}
            title="Nenhuma sessão ainda"
            description="Quando você concluir um treino, ele aparece aqui com data, duração e anotação."
            action={
              <button
                type="button"
                onClick={() => onNavigate("praticar")}
                className="text-sm font-semibold text-amber-300 transition hover:text-amber-200"
              >
                Ir para Praticar
              </button>
            }
          />
        ) : visibleSessions.length === 0 ? (
          <Card className="px-6 py-8 text-center text-sm text-slate-500">
            Nenhuma sessão nos últimos {selected.days} dias.
          </Card>
        ) : (
          <div className="space-y-2">
            {visibleSessions.map((session) => {
              const itemsCount = countItems(session);

              return (
                <Card key={session.id} padding="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-2">
                      <div className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-slate-700 bg-slate-800/70 text-slate-400">
                        <Music className="h-3.5 w-3.5" />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-200">
                          {session.routineTitle}
                        </p>
                        <p className="mt-0.5 flex items-center gap-1 text-[10px] text-slate-500">
                          <CalendarDays className="h-3 w-3" />
                          {formatSessionDate(session.date)}
                        </p>
                      </div>
                    </div>

                    <Badge tone="amber" className="shrink-0">
                      {session.minutes} min
                    </Badge>
                  </div>

                  {session.note && (
                    <p className="mt-3 rounded-xl border border-slate-800 bg-slate-950/50 px-3 py-2 text-xs italic leading-relaxed text-slate-400">
                      “{session.note}”
                    </p>
                  )}

                  <div className="mt-3 flex items-center justify-between gap-3">
                    <p className="text-[10px] text-slate-600">
                      {itemsCount > 0
                        ? `${itemsCount} exercício${itemsCount === 1 ? "" : "s"} registrado${itemsCount === 1 ? "" : "s"}`
                        : "Prática livre"}
                    </p>

                    <button
                      type="button"
                      onClick={() => onOpenSession(session)}
                      aria-label={`Ver detalhe da sessão de ${session.routineTitle} em ${formatSessionDate(session.date)}`}
                      className="inline-flex min-h-11 items-center gap-1 rounded-lg px-3 text-xs font-semibold text-amber-300 transition hover:bg-amber-500/10 hover:text-amber-200"
                    >
                      Ver detalhe
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
