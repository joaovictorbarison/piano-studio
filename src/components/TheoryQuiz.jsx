/**
 * Quiz de teoria (F3).
 *
 * Dois caminhos: o desafio do dia, sempre com a mesma semente da data, e um
 * quiz livre por tema. A correção é imediata e a explicação cita a tonalidade,
 * o grau e as notas envolvidas.
 *
 * O resultado não é salvo nesta fase: refazer é a forma de praticar de novo.
 */

import { useRef, useState } from "react";
import { CheckCircle2, XCircle } from "lucide-react";

import { Button, Card } from "./ui.jsx";
import { classNames } from "../lib/classNames.js";
import { toDateKey } from "../domain.js";
import {
  QUIZ_THEMES,
  createQuiz,
  getAvailableThemes,
  levelFromSettings,
} from "../lib/quiz.js";

const TOTAL_QUESTIONS = 10;

function themeLabel(themeId) {
  return QUIZ_THEMES.find((entry) => entry.id === themeId)?.label ?? "Misto";
}

/**
 * Semente do quiz livre.
 *
 * Fica fora do componente para o React não tratar o relógio como valor de
 * renderização: ela só é chamada no clique do botão.
 */
function createFreeSeed(todayKey, theme) {
  return `${todayKey}-${theme}-${Date.now()}`;
}

export function TheoryQuiz({ level, todayKey = toDateKey() }) {
  const [quiz, setQuiz] = useState(null);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState([]);
  const [selected, setSelected] = useState(null);
  const [finished, setFinished] = useState(false);
  const [theme, setTheme] = useState(QUIZ_THEMES[0].id);
  const currentConfig = useRef(null);

  const numericLevel = levelFromSettings(level);
  const availableThemes = QUIZ_THEMES.filter((entry) =>
    getAvailableThemes(numericLevel).includes(entry.id),
  );
  const activeTheme = availableThemes.some((entry) => entry.id === theme)
    ? theme
    : availableThemes[0].id;

  function startQuiz(nextTheme, seed) {
    const questions = createQuiz({
      level: numericLevel,
      theme: nextTheme,
      count: TOTAL_QUESTIONS,
      seed,
    });

    currentConfig.current = { theme: nextTheme, seed };
    setQuiz(questions);
    setIndex(0);
    setAnswers(Array(questions.length).fill(null));
    setSelected(null);
    setFinished(false);
  }

  function startDaily() {
    startQuiz("mixed", todayKey);
  }

  function startFree() {
    // A semente é criada uma única vez, no clique, e fica guardada para o
    // "Refazer" reproduzir exatamente as mesmas perguntas.
    startQuiz(activeTheme, createFreeSeed(todayKey, activeTheme));
  }

  function restart() {
    const config = currentConfig.current;
    if (config) startQuiz(config.theme, config.seed);
  }

  function backToStart() {
    setQuiz(null);
    setIndex(0);
    setAnswers([]);
    setSelected(null);
    setFinished(false);
  }

  function choose(optionIndex) {
    if (selected !== null) return;

    setSelected(optionIndex);
    setAnswers((previous) => {
      const next = [...previous];
      next[index] = optionIndex;
      return next;
    });
  }

  function advance() {
    if (index === quiz.length - 1) {
      setFinished(true);
      return;
    }

    setIndex(index + 1);
    setSelected(null);
  }

  if (!quiz) {
    return (
      <div className="space-y-3">
        <Card>
          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-amber-400/80">
            Desafio do dia
          </p>
          <h2 className="mt-1 text-base font-bold text-slate-100">
            Dez perguntas para o seu nível
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-slate-400">
            Mistura todos os temas e usa a data de hoje como semente: o mesmo
            desafio volta se você refizer.
          </p>
          <Button className="mt-4 w-full sm:w-auto" onClick={startDaily}>
            Começar desafio do dia
          </Button>
        </Card>

        <Card>
          <h2 className="text-base font-bold text-slate-100">Quiz livre</h2>
          <p className="mt-1 text-xs leading-relaxed text-slate-400">
            Escolha um tema para treinar só o que quiser.
          </p>

          <div
            role="group"
            aria-label="Tema do quiz livre"
            className="mt-3 flex flex-wrap gap-2"
          >
            {availableThemes.map((entry) => {
              const active = activeTheme === entry.id;

              return (
                <button
                  key={entry.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setTheme(entry.id)}
                  className={classNames(
                    "min-h-11 rounded-xl border px-3 text-sm font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400",
                    active
                      ? "border-amber-400 bg-amber-500 text-slate-950"
                      : "border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-500",
                  )}
                >
                  {entry.label}
                </button>
              );
            })}
          </div>

          {numericLevel === 1 && (
            <p className="mt-2 text-[11px] leading-relaxed text-slate-500">
              No nível iniciante, o quiz livre usa armações, relativas e
              quintas. Campos e qualidades entram nos níveis 2 e 3.
            </p>
          )}

          <Button
            variant="secondary"
            className="mt-4 w-full sm:w-auto"
            onClick={startFree}
          >
            Quiz livre de {themeLabel(activeTheme)}
          </Button>
        </Card>
      </div>
    );
  }

  if (finished) {
    const score = quiz.reduce(
      (total, question, questionIndex) =>
        total + (answers[questionIndex] === question.answerIndex ? 1 : 0),
      0,
    );
    const wrong = quiz
      .map((question, questionIndex) => ({
        question,
        chosen: answers[questionIndex],
      }))
      .filter((entry) => entry.chosen !== entry.question.answerIndex);

    return (
      <Card>
        <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-amber-400/80">
          Resultado
        </p>
        <p className="mt-1 text-2xl font-bold text-slate-50">
          {score} de {quiz.length}
        </p>
        <p className="mt-1 text-sm leading-relaxed text-slate-400">
          {score === quiz.length
            ? "Todas certas. Tente o desafio de amanhã ou um quiz livre."
            : "As erradas ficam listadas abaixo com a explicação de cada uma."}
        </p>

        {wrong.length > 0 && (
          <div className="mt-4">
            <h2 className="text-sm font-bold text-slate-200">Para revisar</h2>
            <ul className="mt-2 space-y-2">
              {wrong.map(({ question, chosen }) => (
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

        <div className="mt-4 flex flex-wrap gap-2">
          <Button onClick={restart}>Refazer</Button>
          <Button variant="secondary" onClick={backToStart}>
            Voltar
          </Button>
        </div>
      </Card>
    );
  }

  const question = quiz[index];
  const correct = selected === question.answerIndex;

  return (
    <Card>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-amber-400/80">
          {themeLabel(question.theme)}
        </p>
        <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
          Nível {numericLevel}
        </p>
      </div>

      <fieldset>
        <legend className="text-sm font-bold text-slate-200">
          Pergunta {index + 1} de {quiz.length}
        </legend>
        <p className="mt-2 text-base leading-relaxed text-slate-100">
          {question.prompt}
        </p>

        <div className="mt-4 space-y-2">
          {question.options.map((option, optionIndex) => {
            const checked = selected === optionIndex;

            return (
              <label
                key={option}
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
                  onChange={() => choose(optionIndex)}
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
          selected === null
            ? "sr-only"
            : "mt-4 rounded-xl border p-3",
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
              </p>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-slate-300">
              {question.explanation}
            </p>
          </>
        )}
      </div>

      {selected !== null && (
        <Button className="mt-4 w-full sm:w-auto" onClick={advance}>
          {index === quiz.length - 1 ? "Ver resultado" : "Próxima"}
        </Button>
      )}
    </Card>
  );
}
