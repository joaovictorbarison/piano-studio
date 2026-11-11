/**
 * Lobby do jogo de teoria.
 *
 * Mostra a identidade do jogador e a trilha de assuntos. Um assunto bloqueado
 * continua focável e anuncia o requisito, mas não inicia rodada; um assunto
 * aberto nunca fecha, mesmo que as estrelas caiam.
 */

import {
  ArrowLeftRight,
  Circle,
  Layers,
  Lock,
  Music,
  Sparkles,
} from "lucide-react";

import { Badge, Button, Card } from "../ui.jsx";
import { classNames } from "../../lib/classNames.js";
import { QUIZ_THEMES } from "../../lib/quiz.js";
import {
  DAILY_QUESTIONS,
  difficultyForStars,
  starsForTopic,
} from "../../lib/quizProgress.js";
import { QuizIdentity } from "./QuizIdentity.jsx";
import { QuizStars } from "./QuizStars.jsx";

const TOPIC_ICONS = {
  armaduras: Music,
  relativas: ArrowLeftRight,
  quintas: Circle,
  campos: Layers,
  qualidades: Sparkles,
};

const DIFFICULTY_LABELS = ["Iniciante", "Intermediário", "Avançado"];

const REQUIREMENTS = {
  campos:
    "Abra com 10 respostas e 2 estrelas em Armações, Relativas e Quintas.",
  qualidades: "Abra com 10 respostas e 2 estrelas em Campos.",
};

export function QuizLobby({
  quiz,
  todayKey,
  onStartDaily,
  onStartReview,
  onStartTopic,
}) {
  const dailyDone =
    quiz?.daily?.date === todayKey && quiz?.daily?.score !== null;
  const reviewCount = quiz?.review?.length ?? 0;
  const reviewLabel = `${reviewCount} ${
    reviewCount === 1 ? "pergunta" : "perguntas"
  } na fila`;

  return (
    <div className="space-y-3">
      <Card>
        <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-amber-400/80">
          Seu progresso
        </p>
        <h2 className="mt-1 text-base font-bold text-slate-100">
          Sua trilha de domínio
        </h2>
        <QuizIdentity quiz={quiz} todayKey={todayKey} className="mt-3" />
      </Card>

      <Card>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-amber-400/80">
              Desafio do dia
            </p>
            <h2 className="mt-1 text-base font-bold text-slate-100">
              Dez perguntas para hoje
            </h2>
          </div>
          {dailyDone && (
            <Badge tone="green">
              {quiz.daily.score} de {DAILY_QUESTIONS}
            </Badge>
          )}
        </div>
        <p className="mt-1 text-xs leading-relaxed text-slate-400">
          Dez perguntas misturando os assuntos abertos. Usa a data de hoje como
          semente.
        </p>
        <Button className="mt-3 w-full sm:w-auto" onClick={onStartDaily}>
          {dailyDone ? "Refazer desafio do dia" : "Começar desafio do dia"}
        </Button>
      </Card>

      <Card padding="p-4">
        {reviewCount > 0 ? (
          <>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-amber-400/80">
                  Revisar erros
                </p>
                <h2 className="mt-1 text-sm font-bold text-slate-100">
                  {reviewLabel}
                </h2>
              </div>
              <Badge tone="amber">{reviewCount}</Badge>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-slate-400">
              As perguntas que você errou voltam aqui até você acertar.
            </p>
            <Button
              variant="secondary"
              className="mt-3 w-full sm:w-auto"
              onClick={onStartReview}
            >
              Revisar erros
            </Button>
          </>
        ) : (
          <>
            <h2 className="text-sm font-bold text-slate-300">
              Nenhum erro na fila
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-500">
              As perguntas que você errar aparecem aqui.
            </p>
          </>
        )}
      </Card>

      <div role="group" aria-label="Trilha de assuntos" className="space-y-2">
        {QUIZ_THEMES.map((theme) => {
          const stars = starsForTopic(quiz, theme.id);
          const difficulty = difficultyForStars(stars);
          const difficultyLabel = DIFFICULTY_LABELS[difficulty - 1];
          const open = quiz?.unlocked?.includes(theme.id);
          const requirement = REQUIREMENTS[theme.id];
          const Icon = TOPIC_ICONS[theme.id] ?? Music;

          return (
            <button
              key={theme.id}
              type="button"
              aria-disabled={!open}
              aria-label={`${theme.label}: ${stars} de 5 estrelas, ${difficultyLabel}${
                open ? "" : `, bloqueado. ${requirement}`
              }`}
              onClick={open ? () => onStartTopic(theme.id) : undefined}
              className={classNames(
                "flex min-h-14 w-full items-center gap-3 rounded-2xl border p-3 text-left transition focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400",
                open
                  ? "border-slate-800 bg-slate-900/70 hover:border-slate-600"
                  : "cursor-not-allowed border-slate-800/70 bg-slate-900/40",
              )}
            >
              <span
                aria-hidden="true"
                className={classNames(
                  "grid h-10 w-10 shrink-0 place-items-center rounded-xl",
                  open
                    ? "bg-amber-500/15 text-amber-300"
                    : "bg-slate-800 text-slate-500",
                )}
              >
                <Icon className="h-5 w-5" />
              </span>

              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-1.5">
                  <span
                    className={classNames(
                      "text-sm font-bold",
                      open ? "text-slate-100" : "text-slate-400",
                    )}
                  >
                    {theme.label}
                  </span>
                  {!open && (
                    <Lock aria-hidden="true" className="h-3.5 w-3.5 text-slate-500" />
                  )}
                </span>

                <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
                  <QuizStars stars={stars} />
                  <span className="text-[11px] tabular-nums text-slate-400">
                    {stars} de 5
                  </span>
                  <span className="text-[11px] font-semibold text-slate-500">
                    {difficultyLabel}
                  </span>
                </span>

                {!open && (
                  <span className="mt-1 block text-[11px] leading-relaxed text-slate-500">
                    {requirement}
                  </span>
                )}
              </span>
            </button>
          );
        })}
      </div>

      <p className="px-1 text-[11px] leading-relaxed text-slate-500">
        As perguntas ficam mais difíceis conforme você acerta. O que você erra
        volta na revisão.
      </p>
    </div>
  );
}
