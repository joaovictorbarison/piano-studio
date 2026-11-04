/**
 * Tela "Progresso": números e histórico das sessões salvas.
 */

import {
  Award,
  CalendarDays,
  CheckCircle2,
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
import {
  calculateBestStreak,
  calculateStreak,
  formatMinutes,
  getTotalMinutes,
  getWeekData,
} from "../lib/stats.js";

function formatSessionDate(dateKey) {
  const [year, month, day] = String(dateKey).split("-").map(Number);
  const date = new Date(year, month - 1, day, 12);

  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

export function ProgressScreen({ sessions, onNavigate }) {
  const sortedSessions = [...sessions].sort((a, b) => {
    const byDate = String(b.date ?? "").localeCompare(String(a.date ?? ""));
    if (byDate !== 0) return byDate;
    return String(b.createdAt ?? "").localeCompare(String(a.createdAt ?? ""));
  });

  const weekData = getWeekData(sessions);
  const totalMinutes = getTotalMinutes(sessions);
  const streak = calculateStreak(sessions);
  const bestStreak = calculateBestStreak(sessions);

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
            <h2 className="text-sm font-bold text-slate-100">
              Semana atual
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Minutos praticados por dia
            </p>
          </div>
          <Badge tone="slate">Seg — Dom</Badge>
        </div>
        <WeeklyChart data={weekData} />
      </Card>

      <div className="mt-4">
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 className="text-sm font-bold text-slate-100">Histórico</h2>
          {sessions.length > 0 && (
            <span className="text-[11px] text-slate-500">
              {sessions.length} registro{sessions.length === 1 ? "" : "s"}
            </span>
          )}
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
        ) : (
          <div className="space-y-2">
            {sortedSessions.map((session) => (
              <Card key={session.id} padding="p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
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

                {session.completedItems?.length > 0 && (
                  <p className="mt-2 text-[10px] text-slate-600">
                    {session.completedItems.length} exercício
                    {session.completedItems.length === 1 ? "" : "s"}{" "}
                    concluído
                    {session.completedItems.length === 1 ? "" : "s"}
                  </p>
                )}
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
