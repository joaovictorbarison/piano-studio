/**
 * Tela "Hoje" (dashboard).
 *
 * Responde à pergunta "o que eu faço agora?" com dados reais das sessões.
 * Nada aqui é número fixo: tudo é calculado a partir do estado salvo.
 */

import {
  CheckCircle2,
  ChevronRight,
  Clock,
  Cloud,
  Flame,
  Music,
  Play,
  Timer,
} from "lucide-react";

import {
  Badge,
  Button,
  Card,
  PageHeader,
  WeeklyChart,
} from "../components/ui.jsx";
import { QuizIdentity } from "../components/quiz/QuizIdentity.jsx";
import {
  calculateStreak,
  formatMinutes,
  getLastSession,
  getTotalMinutes,
  getWeekData,
} from "../lib/stats.js";
import { DAILY_QUESTIONS, totalStars } from "../lib/quizProgress.js";
import { destinoAtalhoNuvem } from "../lib/onboardingNuvem.js";
import { calculateRoutineMinutes, toDateKey } from "../domain.js";

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Bom dia";
  if (hour < 18) return "Boa tarde";
  return "Boa noite";
}

function getTodayLabel() {
  const label = new Intl.DateTimeFormat("pt-BR", {
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(new Date());

  return label.charAt(0).toUpperCase() + label.slice(1);
}

function formatSessionDate(dateKey) {
  const [year, month, day] = String(dateKey).split("-").map(Number);
  const date = new Date(year, month - 1, day, 12);

  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
  }).format(date);
}

export function HomeScreen({
  state,
  onStartRoutine,
  onNavigate,
  onOpenSession,
  onOpenQuiz,
  onOpenPiece,
  resumoEscola,
  cloudConectado = false,
}) {
  const name = state.settings.userName || "pianista";
  const routines = state.routines.filter((routine) => !routine.archived);
  const suggested = routines[0] ?? null;
  const pieces = Array.isArray(state.pieces) ? state.pieces : [];
  const lastPiece = pieces.length > 0 ? pieces[pieces.length - 1] : null;
  const sessions = state.sessions;
  const weekData = getWeekData(sessions);
  const weekMinutes = weekData.reduce((sum, day) => sum + day.minutes, 0);
  const totalMinutes = getTotalMinutes(sessions);
  const streak = calculateStreak(sessions);
  const lastSession = getLastSession(sessions);
  const todayKey = toDateKey();
  const dailyDone =
    state.quiz?.daily?.date === todayKey && state.quiz?.daily?.score !== null;

  return (
    <div>
      <PageHeader
        eyebrow="Hoje"
        title={`${getGreeting()}, ${name}`}
        subtitle={getTodayLabel()}
        action={
          <Badge tone={streak > 0 ? "amber" : "slate"}>
            <Flame className="h-3 w-3" />
            {streak > 0 ? `${streak} dia${streak === 1 ? "" : "s"} seguido${streak === 1 ? "" : "s"}` : "Comece hoje"}
          </Badge>
        }
      />

      {/* Card da Escola: resumo da turma quando a nuvem responde; versão
          discreta quando não há `resumoEscola` (offline, sem turma, falha). */}
      <div className="mb-4">
        {resumoEscola ? (
          <>
            <button
              type="button"
              onClick={() => onNavigate("escola")}
              className="w-full min-h-11 rounded-2xl border border-slate-800 bg-slate-900/70 p-5 text-left transition hover:border-slate-700 hover:bg-slate-900"
            >
              <span className="flex items-start justify-between gap-3">
                <span className="block min-w-0 text-sm font-semibold text-slate-100">
                  {`Minha turma · ${resumoEscola.tituloTurma}`}
                </span>
                <Badge tone="blue">{`${resumoEscola.novidades} novidades`}</Badge>
              </span>
              {resumoEscola.ultimaPublicacao && (
                <span className="mt-2 block">
                  <span className="block text-[10px] font-bold uppercase tracking-[0.16em] text-amber-400/80">
                    Seu professor publicou
                  </span>
                  <span className="mt-0.5 block truncate text-xs text-slate-300">
                    {resumoEscola.ultimaPublicacao.titulo}
                  </span>
                </span>
              )}
              <span className="mt-2 block text-xs text-slate-400">
                {`${resumoEscola.entregasPendentes} entrega${resumoEscola.entregasPendentes === 1 ? "" : "s"} pendente${resumoEscola.entregasPendentes === 1 ? "" : "s"}`}
              </span>
            </button>
            {resumoEscola.ultimaPublicacao && (
              <div className="mt-1 flex justify-end">
                <button
                  type="button"
                  onClick={() => onNavigate("comunidade")}
                  className="inline-flex min-h-11 items-center gap-1 rounded-lg px-3 text-xs font-semibold text-amber-300 transition hover:bg-slate-800 hover:text-amber-200"
                >
                  Ver na Comunidade
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </>
        ) : (
          <div className="flex min-h-11 flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
            <span className="text-sm text-slate-400">
              Escola disponível na nuvem
            </span>
            <Button variant="secondary" onClick={() => onNavigate("escola")}>
              Abrir Escola
            </Button>
          </div>
        )}
      </div>

      {/* Quem começou sem conta tem um atalho sempre visível para recuperar
          dados e escola. Configurações já tem o formulário de nuvem. */}
      {!cloudConectado && (
        <button
          type="button"
          onClick={() => onNavigate(destinoAtalhoNuvem())}
          className="mb-4 flex min-h-11 w-full flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-500/25 bg-amber-500/5 p-5 text-left transition hover:border-amber-500/40 hover:bg-amber-500/10"
        >
          <span className="flex min-w-0 items-center gap-3">
            <Cloud className="h-4 w-4 shrink-0 text-amber-300" />
            <span className="text-sm font-medium text-slate-200">
              Recupere seus dados e sua escola na nuvem
            </span>
          </span>
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-300">
            Entrar na nuvem
            <ChevronRight className="h-3.5 w-3.5" />
          </span>
        </button>
      )}

      <div className="grid grid-cols-3 gap-2.5">
        <Card padding="p-3" className="flex flex-col gap-2">
          <Flame className="h-4 w-4 text-amber-300" />
          <div>
            <p className="text-xl font-bold tracking-tight">{streak}</p>
            <p className="text-[10px] leading-tight text-slate-500">
              dias seguidos
            </p>
          </div>
        </Card>

        <Card padding="p-3" className="flex flex-col gap-2">
          <Clock className="h-4 w-4 text-sky-300" />
          <div>
            <p className="text-xl font-bold tracking-tight">
              {formatMinutes(weekMinutes)}
            </p>
            <p className="text-[10px] leading-tight text-slate-500">
              nesta semana
            </p>
          </div>
        </Card>

        <Card padding="p-3" className="flex flex-col gap-2">
          <CheckCircle2 className="h-4 w-4 text-emerald-300" />
          <div>
            <p className="text-xl font-bold tracking-tight">
              {sessions.length}
            </p>
            <p className="text-[10px] leading-tight text-slate-500">
              sessões salvas
            </p>
          </div>
        </Card>
      </div>

      <Card className="mt-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-amber-400/80">
              Jogo de teoria
            </p>
            <h2 className="mt-1 text-base font-bold text-slate-100">
              Continue sua trilha
            </h2>
          </div>
          <Badge tone="amber">
            {totalStars(state.quiz)} de 25 estrelas
          </Badge>
        </div>

        <QuizIdentity
          quiz={state.quiz}
          todayKey={todayKey}
          compact
          showStars={false}
          className="mt-3"
        />

        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs leading-relaxed text-slate-400">
            {dailyDone
              ? `Desafio do dia: ${state.quiz.daily.score} de ${DAILY_QUESTIONS}`
              : "Desafio do dia disponível"}
          </p>
          <Button className="shrink-0" onClick={onOpenQuiz}>
            Jogar
          </Button>
        </div>
      </Card>

      <Card className="mt-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-amber-400/80">
              Repertório
            </p>
            <h2 className="mt-1 text-base font-bold text-slate-100">
              {lastPiece ? lastPiece.title : "Peças e partituras"}
            </h2>
            <p className="mt-0.5 text-xs leading-relaxed text-slate-400">
              {lastPiece
                ? "Continue de onde parou ou explore novas peças no catálogo."
                : "Escolha uma música para tocar no pentagrama ou ver a partitura."}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {lastPiece && onOpenPiece ? (
              <Button
                variant="primary"
                onClick={() => onOpenPiece(lastPiece)}
                className="shrink-0"
              >
                <Music className="h-4 w-4" />
                Continuar peça
              </Button>
            ) : null}
            <Button
              variant={lastPiece && onOpenPiece ? "secondary" : "primary"}
              onClick={() => onNavigate("catalogo")}
              className="shrink-0"
            >
              Catálogo de peças
            </Button>
          </div>
        </div>
      </Card>

      <Card className="mt-4">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold text-slate-100">
              Dedicação semanal
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              {weekMinutes > 0
                ? `${formatMinutes(weekMinutes)} registrados nesta semana`
                : "Seu primeiro treino aparece aqui"}
            </p>
          </div>
          <Badge tone="slate">Seg — Dom</Badge>
        </div>
        <WeeklyChart data={weekData} />
      </Card>

      <div className="mt-4">
        {suggested ? (
          <Card className="border-amber-500/20 bg-gradient-to-br from-amber-500/10 via-slate-900/80 to-slate-900/80">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <Badge tone="amber">
                  <Timer className="h-3 w-3" />
                  Rotina sugerida
                </Badge>
                <h2 className="mt-3 text-lg font-bold text-slate-50">
                  {suggested.title}
                </h2>
                <p className="mt-1 text-xs text-slate-400">
                  {suggested.items.length} exercício
                  {suggested.items.length === 1 ? "" : "s"} ·{" "}
                  {calculateRoutineMinutes(suggested)} min
                </p>
              </div>

              <Button
                onClick={() => onStartRoutine(suggested)}
                className="shrink-0"
              >
                <Play className="h-4 w-4 fill-current" />
                Iniciar treino
              </Button>
            </div>

            <div className="mt-4 space-y-1.5 border-t border-amber-500/10 pt-3">
              {suggested.items.slice(0, 3).map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 text-xs"
                >
                  <span className="truncate text-slate-300">{item.name}</span>
                  <span className="shrink-0 text-slate-500">
                    {item.minutes} min
                  </span>
                </div>
              ))}
            </div>
          </Card>
        ) : (
          <Card className="flex flex-col items-center px-6 py-8 text-center">
            <div className="grid h-12 w-12 place-items-center rounded-2xl border border-slate-700 bg-slate-800/70 text-slate-400">
              <Timer className="h-5 w-5" />
            </div>
            <h2 className="mt-3 text-base font-bold">Nenhuma rotina ainda</h2>
            <p className="mt-1 max-w-sm text-sm text-slate-400">
              Monte uma rotina com exercícios do catálogo — leva menos de um
              minuto e já deixa o treino pronto.
            </p>
            <Button
              variant="secondary"
              className="mt-4"
              onClick={() => onNavigate("praticar")}
            >
              Criar minha rotina
            </Button>
          </Card>
        )}
      </div>

      <Card className="mt-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-sm font-bold text-slate-100">Último treino</h2>
          <button
            type="button"
            onClick={() => onNavigate("progresso")}
            className="inline-flex min-h-11 items-center gap-1 rounded-lg px-3 text-xs font-semibold text-slate-400 transition hover:bg-slate-800 hover:text-slate-200"
          >
            Ver progresso
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>

        {lastSession ? (
          <div className="mt-3 rounded-xl border border-slate-800 bg-slate-950/50 p-3">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-slate-200">
                  {lastSession.routineTitle}
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  {formatSessionDate(lastSession.date)} · {lastSession.minutes}{" "}
                  min
                </p>
              </div>
              <Badge tone="green">
                <CheckCircle2 className="h-3 w-3" />
                salvo
              </Badge>
            </div>
            {lastSession.note && (
              <p className="mt-2 line-clamp-2 text-xs italic leading-relaxed text-slate-400">
                “{lastSession.note}”
              </p>
            )}
            <button
              type="button"
              onClick={() => onOpenSession(lastSession)}
              className="mt-2 inline-flex min-h-11 items-center gap-1 text-[11px] font-semibold text-amber-300 transition hover:text-amber-200"
            >
              Ver o que foi feito
              <ChevronRight className="h-3 w-3" />
            </button>
          </div>
        ) : (
          <p className="mt-3 text-sm leading-relaxed text-slate-500">
            Você ainda não concluiu nenhuma sessão. O primeiro registro vai
            aparecer aqui — e os números acima deixam de ser zero.
          </p>
        )}
      </Card>

      <p className="mt-6 text-center text-[10px] text-slate-600">
        {formatMinutes(totalMinutes)} praticados no total · dados salvos neste
        aparelho
      </p>
    </div>
  );
}
