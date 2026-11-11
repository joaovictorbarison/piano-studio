/**
 * Identidade do jogador: nível, XP, estrelas totais e sequência.
 *
 * Fica num componente só para o lobby e o cartão do Hoje mostrarem exatamente
 * os mesmos números, sem duplicar cálculos.
 */

import { Flame } from "lucide-react";

import { quizStreak, totalStars } from "../../lib/quizProgress.js";
import { classNames } from "../../lib/classNames.js";
import { XpBar } from "./XpBar.jsx";

export function QuizIdentity({
  quiz,
  todayKey,
  compact = false,
  showStars = true,
  className = "",
}) {
  const stars = totalStars(quiz);
  const streak = quizStreak(quiz?.days, todayKey);

  return (
    <div
      className={classNames(
        "min-w-0",
        compact ? "space-y-1.5" : "space-y-2.5",
        className,
      )}
    >
      <XpBar xp={quiz?.xp ?? 0} />

      <div
        className={classNames(
          "flex flex-wrap items-center gap-x-3 gap-y-1 text-slate-400",
          compact ? "text-[11px]" : "text-xs",
        )}
      >
        {showStars && (
          <span className="tabular-nums">{stars} de 25 estrelas</span>
        )}
        <span className="inline-flex items-center gap-1">
          <Flame aria-hidden="true" className="h-3.5 w-3.5 text-amber-400" />
          {streak.current > 0
            ? `${streak.current} ${streak.current === 1 ? "dia" : "dias"} de quiz ${
                streak.current === 1 ? "seguido" : "seguidos"
              }`
            : "Sem sequência de quiz"}
        </span>
      </div>
    </div>
  );
}
