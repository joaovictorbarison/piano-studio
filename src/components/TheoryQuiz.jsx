/**
 * Jogo de teoria.
 *
 * Orquestra três telas com estado local de rodada: lobby (trilha), pergunta e
 * resultado. O progresso persistente vive em `state.quiz`, no App; aqui só
 * guardamos a rodada em andamento e o resumo exibido no fim.
 *
 * A correção é imediata e a explicação cita a tonalidade, o grau e as notas
 * envolvidas. Ao terminar, o resultado é aplicado uma única vez.
 */

import { useRef, useState } from "react";

import { toDateKey } from "../domain.js";
import { QUIZ_THEMES, createAdaptiveQuiz, createQuiz } from "../lib/quiz.js";
import {
  applyQuizResult,
  difficultyForStars,
  ensureDailyPlan,
  starsForTopic,
} from "../lib/quizProgress.js";
import { QuizLobby } from "./quiz/QuizLobby.jsx";
import { QuizResult } from "./quiz/QuizResult.jsx";
import { QuizRound } from "./quiz/QuizRound.jsx";

const TOTAL_QUESTIONS = 10;

function themeLabel(themeId) {
  return QUIZ_THEMES.find((entry) => entry.id === themeId)?.label ?? "Misto";
}

export function TheoryQuiz({ quiz, onQuizChange, onPracticeSuggested, todayKey = toDateKey() }) {
  const [run, setRun] = useState(null);
  const [result, setResult] = useState(null);
  const finishingRef = useRef(false);

  function startTopic(themeId) {
    const level = difficultyForStars(starsForTopic(quiz, themeId));
    const seed = `${todayKey}-${themeId}-${Date.now()}`;
    const questions = createQuiz({
      theme: themeId,
      level,
      count: TOTAL_QUESTIONS,
      seed,
    });

    if (questions.length === 0) return;

    finishingRef.current = false;
    setResult(null);
    setRun({
      mode: "free",
      title: themeLabel(themeId),
      theme: themeId,
      level,
      seed,
      questions,
      answers: Array(questions.length).fill(null),
      index: 0,
      selected: null,
    });
  }

  /**
   * Começa (ou recomeça) o desafio do dia.
   *
   * O plano é congelado no primeiro clique do dia; refazer usa o mesmo plano e
   * a mesma semente, então as perguntas voltam iguais.
   */
  function startDaily() {
    const prepared = ensureDailyPlan(quiz, todayKey);
    if (prepared !== quiz) onQuizChange(prepared);

    const questions = createAdaptiveQuiz({
      plan: prepared.daily.plan,
      seed: todayKey,
    });
    if (questions.length === 0) return;

    finishingRef.current = false;
    setResult(null);
    setRun({
      mode: "daily",
      title: "Desafio do dia",
      theme: null,
      level: null,
      seed: todayKey,
      questions,
      answers: Array(questions.length).fill(null),
      index: 0,
      selected: null,
    });
  }

  /**
   * Começa uma rodada de revisão com as perguntas erradas mais antigas.
   *
   * Acertar remove a pergunta da fila; errar mantém. A revisão conta como
   * domínio e XP, mas nunca cria entradas novas.
   */
  function startReview() {
    const questions = quiz.review
      .slice(0, TOTAL_QUESTIONS)
      .map((question) => ({ ...question }));
    if (questions.length === 0) return;

    finishingRef.current = false;
    setResult(null);
    setRun({
      mode: "review",
      title: "Revisão de erros",
      theme: null,
      level: null,
      seed: null,
      questions,
      answers: Array(questions.length).fill(null),
      index: 0,
      selected: null,
    });
  }

  function choose(optionIndex) {
    setRun((previous) => {
      if (!previous || previous.selected !== null) return previous;

      const answers = [...previous.answers];
      answers[previous.index] = optionIndex;

      return { ...previous, answers, selected: optionIndex };
    });
  }

  function advance() {
    if (!run) return;

    if (run.index === run.questions.length - 1) {
      finish();
      return;
    }

    setRun((previous) =>
      previous
        ? { ...previous, index: previous.index + 1, selected: null }
        : previous,
    );
  }

  /**
   * Fecha a rodada e aplica o resultado.
   *
   * `finishingRef` segura duplo clique em "Ver resultado": o XP, a revisão e
   * o bônus não podem ser pagos duas vezes.
   */
  function finish() {
    if (!run || finishingRef.current) return;
    finishingRef.current = true;

    const { quiz: nextQuiz, summary } = applyQuizResult(quiz, {
      mode: run.mode,
      questions: run.questions,
      answers: run.answers,
      dateKey: todayKey,
    });

    onQuizChange(nextQuiz);
    setResult({ ...summary, run, quiz: nextQuiz });
    setRun(null);
  }

  function playAgain() {
    const previous = result?.run;
    if (!previous) return;

    if (previous.mode === "daily") {
      startDaily();
      return;
    }

    if (previous.mode === "review") {
      startReview();
      return;
    }

    const questions = createQuiz({
      theme: previous.theme,
      level: previous.level,
      count: previous.questions.length,
      seed: previous.seed,
    });

    finishingRef.current = false;
    setResult(null);
    setRun({
      ...previous,
      questions,
      answers: Array(questions.length).fill(null),
      index: 0,
      selected: null,
    });
  }

  function backToLobby() {
    finishingRef.current = false;
    setRun(null);
    setResult(null);
  }

  if (result) {
    return (
      <QuizResult
        quiz={result.quiz}
        summary={result}
        onReplay={playAgain}
        onBack={backToLobby}
        onReview={
          result.quiz.review.length > 0 ? startReview : undefined
        }
        onPracticeSuggested={onPracticeSuggested}
      />
    );
  }

  if (run) {
    return (
      <QuizRound
        title={run.title}
        questions={run.questions}
        index={run.index}
        answers={run.answers}
        selected={run.selected}
        onChoose={choose}
        onAdvance={advance}
      />
    );
  }

  return (
    <QuizLobby
      quiz={quiz}
      todayKey={todayKey}
      onStartDaily={startDaily}
      onStartReview={startReview}
      onStartTopic={startTopic}
    />
  );
}
