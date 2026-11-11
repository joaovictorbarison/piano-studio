/**
 * Barra de XP do jogo de teoria.
 *
 * O XP é cosmético: não abre assunto nem muda pergunta. Mesmo assim a barra
 * ajuda a sentir a evolução, então ela mostra quanto falta para o próximo
 * nível e se descreve para leitores de tela.
 */

import { xpIntoLevel } from "../../lib/quizProgress.js";
import { classNames } from "../../lib/classNames.js";

export function XpBar({ xp = 0, className = "" }) {
  const { level, into, needed, percent } = xpIntoLevel(xp);

  return (
    <div className={classNames("min-w-0", className)}>
      <div className="flex items-baseline justify-between gap-2">
        <p className="text-xs font-semibold text-slate-200">Nível {level}</p>
        <p className="text-[11px] tabular-nums text-slate-400">
          {into} / {needed} XP
        </p>
      </div>
      <div
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={needed}
        aria-valuenow={into}
        aria-valuetext={`${into} de ${needed} XP para o nível ${level + 1}`}
        className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-800"
      >
        <div
          className="xp-bar-fill h-full rounded-full bg-amber-500"
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}
