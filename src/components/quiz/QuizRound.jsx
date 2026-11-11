/**
 * Rodada do jogo de teoria.
 *
 * Mostra uma pergunta por vez, corrige na hora e explica. O foco vai para o
 * enunciado a cada pergunta para quem usa teclado ou leitor de tela não se
 * perder; o combo aparece a partir de duas respostas certas seguidas.
 */

import { useEffect, useRef } from "react";
import { CheckCircle2, XCircle } from "lucide-react";

import { Button, Card } from "../ui.jsx";
import { classNames } from "../../lib/classNames.js";

export function QuizRound({
  title,
  questions,
  index,
  answers,
  selected,
  onChoose,
  onAdvance,
}) {
  const promptRef = useRef(null);

  useEffect(() => {
    promptRef.current?.focus();
  }, [index]);

  const question = questions[index];
  if (!question) return null;

  const total = questions.length;
  const correct = selected === question.answerIndex;

  let acertosSeguidos = 0;
  if (correct) {
    let cursor = index;
    while (
      cursor >= 0 &&
      answers[cursor] === questions[cursor]?.answerIndex
    ) {
      acertosSeguidos += 1;
      cursor -= 1;
    }
  }

  return (
    <Card>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-amber-400/80">
          {title}
        </p>
        <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
          Nível {question.level} · Pergunta {index + 1} de {total}
        </p>
      </div>

      <div
        role="progressbar"
        aria-valuemin={1}
        aria-valuemax={total}
        aria-valuenow={index + 1}
        aria-valuetext={`Pergunta ${index + 1} de ${total}`}
        className="mb-3 h-1.5 overflow-hidden rounded-full bg-slate-800"
      >
        <div
          className="h-full rounded-full bg-amber-500"
          style={{ width: `${((index + 1) / total) * 100}%` }}
        />
      </div>

      <fieldset>
        <legend className="text-sm font-bold text-slate-200">
          Pergunta {index + 1} de {total}
        </legend>
        <p
          ref={promptRef}
          tabIndex={-1}
          className="mt-2 rounded text-base leading-relaxed text-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
        >
          {question.prompt}
        </p>

        <div className="mt-4 space-y-2">
          {question.options.map((option, optionIndex) => {
            const checked = selected === optionIndex;

            return (
              <label
                key={`${option}-${optionIndex}`}
                className={classNames(
                  "flex min-h-11 cursor-pointer items-center gap-3 rounded-xl border px-3 py-2 text-sm transition",
                  checked
                    ? "border-amber-400 bg-amber-500/10 text-slate-100"
                    : "border-slate-800 bg-slate-950/40 text-slate-300 hover:border-slate-600",
                  selected !== null && !checked && "opacity-70",
                )}
              >
                <input
                  type="radio"
                  name={`q-${index}`}
                  checked={checked}
                  onChange={() => onChoose(optionIndex)}
                  className="h-4 w-4 shrink-0 accent-amber-500"
                />
                <span>{option}</span>
              </label>
            );
          })}
        </div>
      </fieldset>

      {/*
        A região viva existe desde a primeira pergunta: se ela só fosse criada
        depois da resposta, leitores de tela poderiam não anunciar o feedback.
      */}
      <div
        role="status"
        aria-live="polite"
        className={classNames(
          selected === null ? "sr-only" : "mt-4 rounded-xl border p-3",
          selected !== null &&
            (correct
              ? "border-emerald-500/30 bg-emerald-500/10"
              : "border-red-500/30 bg-red-500/10"),
        )}
      >
        {selected !== null && (
          <>
            <div className="flex items-center gap-2">
              {correct ? (
                <CheckCircle2
                  aria-hidden="true"
                  className="h-4 w-4 text-emerald-300"
                />
              ) : (
                <XCircle aria-hidden="true" className="h-4 w-4 text-red-300" />
              )}
              <p
                className={classNames(
                  "text-sm font-bold",
                  correct ? "text-emerald-300" : "text-red-300",
                )}
              >
                {correct ? "Correto" : "Ainda não"}
                {acertosSeguidos >= 2 && ` · ${acertosSeguidos} seguidas`}
              </p>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-slate-300">
              {question.explanation}
            </p>
          </>
        )}
      </div>

      {selected !== null && (
        <Button className="mt-4 w-full sm:w-auto" onClick={onAdvance}>
          {index === total - 1 ? "Ver resultado" : "Próxima"}
        </Button>
      )}
    </Card>
  );
}
