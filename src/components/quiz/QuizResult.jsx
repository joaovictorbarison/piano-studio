/**
 * Resultado de uma rodada do jogo de teoria.
 *
 * Mostra o placar, o XP ganho, a subida de nível, as estrelas que mudaram e as
 * perguntas erradas com a explicação. O foco vai para o título, para o fim da
 * rodada ser anunciado sem o usuário procurar onde está.
 */

import { useEffect, useMemo, useRef } from "react";
import { ArrowLeft, Music } from "lucide-react";

import { Button, Card } from "../ui.jsx";
import { QUIZ_THEMES } from "../../lib/quiz.js";
import { practiceSuggestionsForWrongQuestions } from "../../lib/quizPractice.js";
import { QuizStars } from "./QuizStars.jsx";
import { XpBar } from "./XpBar.jsx";

function themeLabel(themeId) {
  return QUIZ_THEMES.find((entry) => entry.id === themeId)?.label ?? "Misto";
}

export function QuizResult({
  quiz,
  summary,
  onReplay,
  onBack,
  onReview,
  onPracticeSuggested,
}) {
  const titleRef = useRef(null);

  useEffect(() => {
    titleRef.current?.focus();
  }, []);

  const suggestions = useMemo(
    () => practiceSuggestionsForWrongQuestions(summary.wrong),
    [summary.wrong],
  );

  return (
    <Card>
      <Button variant="ghost" onClick={onBack} className="mb-4">
        <ArrowLeft className="h-4 w-4 shrink-0 mr-2" />
        Voltar à trilha
      </Button>

      <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-amber-400/80">
        Resultado
      </p>
      <h2
        ref={titleRef}
        tabIndex={-1}
        className="mt-1 rounded text-2xl font-bold text-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
      >
        {summary.score} de {summary.total}
      </h2>
      <p className="mt-1 text-sm leading-relaxed text-slate-400">
        {summary.score === summary.total
          ? "Todas certas. Tente o desafio de amanhã ou outro assunto."
          : "As erradas ficam listadas abaixo com a explicação de cada uma."}
      </p>

      <div className="mt-4 rounded-xl border border-slate-800 bg-slate-950/40 p-3">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <p className="text-sm font-bold text-amber-300">
            +{summary.totalXp} XP
          </p>
          {summary.bonusXp > 0 && (
            <p className="text-[11px] font-semibold text-emerald-300">
              +{summary.bonusXp} de bônus do dia
            </p>
          )}
        </div>
        <XpBar xp={quiz.xp} className="mt-2" />
      </div>

      {summary.levelAfter > summary.levelBefore && (
        <p className="quiz-rise mt-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-sm font-bold text-amber-200">
          Subiu para o nível {summary.levelAfter}!
        </p>
      )}

      {summary.starChanges.length > 0 && (
        <div className="mt-4">
          <h3 className="text-sm font-bold text-slate-200">Estrelas</h3>
          <ul className="mt-2 space-y-2">
            {summary.starChanges.map(({ theme, before, after, changed }) => (
              <li
                key={theme}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-950/40 p-3"
              >
                <span className="text-xs font-semibold text-slate-200">
                  {themeLabel(theme)}
                </span>
                <span className="flex items-center gap-2">
                  <QuizStars stars={after} />
                  <span className="text-[11px] tabular-nums text-slate-400">
                    {after} de 5
                  </span>
                  {changed && (
                    <span className="star-pop text-[11px] font-semibold text-amber-300">
                      {before} → {after}
                    </span>
                  )}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {summary.wrong.length > 0 && (
        <div className="mt-4">
          <h3 className="text-sm font-bold text-slate-200">Para revisar</h3>
          <ul className="mt-2 space-y-2">
            {summary.wrong.map(({ question, chosen }) => (
              <li
                key={question.id}
                className="rounded-xl border border-slate-800 bg-slate-950/40 p-3"
              >
                <p className="text-xs font-semibold leading-relaxed text-slate-200">
                  {question.prompt}
                </p>
                <p className="mt-1 text-[11px] text-red-300">
                  Sua resposta:{" "}
                  {chosen === null || chosen === undefined
                    ? "sem resposta"
                    : question.options[chosen]}
                </p>
                <p className="text-[11px] text-emerald-300">
                  Correta: {question.options[question.answerIndex]}
                </p>
                <p className="mt-1 text-[11px] leading-relaxed text-slate-400">
                  {question.explanation}
                </p>
              </li>
            ))}
          </ul>
        </div>
      )}

      {suggestions.length > 0 && (
        <div className="mt-4">
          <h3 className="text-sm font-bold text-slate-200">Para praticar</h3>
          <p className="mt-0.5 text-[11px] text-slate-500">
            Sugestões determinísticas a partir dos erros — você monta a rotina
            como quiser.
          </p>
          <ul className="mt-2 space-y-2">
            {suggestions.map((suggestion) => (
              <li
                key={suggestion.theme}
                className="rounded-xl border border-sky-500/20 bg-sky-500/5 p-3"
              >
                <p className="text-xs font-semibold text-slate-100">
                  {suggestion.name}
                  <span className="ml-2 text-[10px] font-bold uppercase tracking-wide text-sky-300/90">
                    {suggestion.minutes} min
                  </span>
                </p>
                <p className="mt-1 text-[11px] leading-relaxed text-slate-400">
                  {suggestion.reason}
                </p>
                <p className="mt-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-slate-500">
                  Por causa de: {suggestion.themeLabel}
                </p>
              </li>
            ))}
          </ul>
          {onPracticeSuggested && (
            <Button
              variant="secondary"
              className="mt-2 w-full"
              onClick={() => onPracticeSuggested(suggestions)}
            >
              <Music className="h-4 w-4" />
              Montar rotina com isso
            </Button>
          )}
        </div>
      )}

      <div className="mt-4 flex flex-wrap gap-2">
        <Button onClick={onReplay}>Jogar de novo</Button>
        {onReview && (
          <Button variant="secondary" onClick={onReview}>
            Revisar erros
          </Button>
        )}
      </div>
    </Card>
  );
}
