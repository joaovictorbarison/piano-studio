/**
 * Tela "Teoria" (F3).
 *
 * Reúne o ciclo das quintas, os campos harmônicos e o quiz. As três abas ficam
 * montadas e são escondidas com `hidden`: assim o quiz em andamento não perde
 * respostas ao visitar o ciclo ou os campos.
 *
 * A tonalidade escolhida na roda vale para os campos: o aluno seleciona a
 * posição uma vez e estuda as duas faces dela (maior e menor).
 *
 * `initialTab` permite abrir a tela já no Quiz, sem perder o estado das abas
 * que ficam montadas.
 */

import { useRef, useState } from "react";
import { ArrowLeft } from "lucide-react";

import { CircleOfFifths } from "../components/CircleOfFifths.jsx";
import { HarmonicField } from "../components/HarmonicField.jsx";
import { TheoryKeyboard } from "../components/TheoryKeyboard.jsx";
import { TheoryQuiz } from "../components/TheoryQuiz.jsx";
import { Button, Card, PageHeader } from "../components/ui.jsx";
import {
  CIRCLE_OF_FIFTHS,
  buildHarmonicField,
  getAccidentalLabel,
  getPositionNames,
} from "../data/theory.js";

const TABS = [
  { id: "ciclo", label: "Ciclo" },
  { id: "campos", label: "Campos" },
  { id: "teclado", label: "Teclado" },
  { id: "quiz", label: "Quiz" },
];

/**
 * Descobre se os acidentes da posição são sustenidos ou bemóis.
 *
 * A posição F#/Gb é a única enarmônica: a grafia escolhida decide se o
 * rótulo fala em sustenidos ou bemóis.
 */
function accidentalTypeFor(position, spelling) {
  if (position.accidentals === 0) return "natural";
  if (position.type === "flat") return "flat";
  if (position.type === "sharp") return "sharp";
  return spelling === "flat" ? "flat" : "sharp";
}

export function TheoryScreen({
  quiz,
  onQuizChange,
  onPracticeSuggested,
  initialTab = "ciclo",
  onBack,
}) {
  const [tab, setTab] = useState(() =>
    TABS.some((entry) => entry.id === initialTab) ? initialTab : "ciclo",
  );
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [spelling, setSpelling] = useState("sharp");
  const [mode, setMode] = useState("major");
  const [selectedDegree, setSelectedDegree] = useState(1);
  const tabRefs = useRef([]);

  const position = CIRCLE_OF_FIFTHS[selectedIndex];
  const isEnharmonic = position.id === "F#/Gb";
  const names = getPositionNames(position, spelling);

  const positions = CIRCLE_OF_FIFTHS.map((entry) => {
    const entryNames = getPositionNames(entry, spelling);

    return {
      id: entry.id,
      majorLabel: entryNames.major,
      minorLabel: entryNames.minor,
      accidentalLabel: getAccidentalLabel(
        entry.accidentals,
        accidentalTypeFor(entry, spelling),
      ),
    };
  });

  const tonic = mode === "major" ? names.major : names.minor;
  const field = buildHarmonicField(tonic, mode);
  const modeLabel = mode === "major" ? "maior" : "menor natural";

  function selectTab(index) {
    const next = TABS[index];
    if (!next) return;

    setTab(next.id);
    tabRefs.current[index]?.focus();
  }

  function handleTabKeyDown(event, index) {
    let nextIndex = null;

    if (event.key === "ArrowRight") nextIndex = (index + 1) % TABS.length;
    else if (event.key === "ArrowLeft")
      nextIndex = (index - 1 + TABS.length) % TABS.length;
    else if (event.key === "Home") nextIndex = 0;
    else if (event.key === "End") nextIndex = TABS.length - 1;

    if (nextIndex !== null) {
      event.preventDefault();
      selectTab(nextIndex);
    }
  }

  return (
    <div>
      <Button variant="ghost" onClick={onBack} className="mb-4">
        <ArrowLeft className="h-4 w-4" />
        Voltar
      </Button>

      <PageHeader
        eyebrow="Biblioteca"
        title="Teoria"
        subtitle="O ciclo, os acordes de cada campo, o teclado acendido e o quiz."
      />

      <div
        role="tablist"
        aria-label="Seções de teoria"
        className="grid grid-cols-4 gap-1 rounded-xl border border-slate-800 bg-slate-900/60 p-1"
      >
        {TABS.map((entry, index) => {
          const active = tab === entry.id;

          return (
            <button
              key={entry.id}
              ref={(node) => {
                tabRefs.current[index] = node;
              }}
              id={`teoria-tab-${entry.id}`}
              type="button"
              role="tab"
              aria-selected={active}
              aria-controls={`teoria-panel-${entry.id}`}
              tabIndex={active ? 0 : -1}
              onClick={() => setTab(entry.id)}
              onKeyDown={(event) => handleTabKeyDown(event, index)}
              className={
                active
                  ? "min-h-11 rounded-lg bg-amber-500 px-3 text-sm font-semibold text-slate-950"
                  : "min-h-11 rounded-lg px-3 text-sm font-semibold text-slate-400 transition hover:bg-slate-800 hover:text-slate-200"
              }
            >
              {entry.label}
            </button>
          );
        })}
      </div>

      <div
        role="tabpanel"
        id="teoria-panel-ciclo"
        aria-labelledby="teoria-tab-ciclo"
        className="mt-4"
        hidden={tab !== "ciclo"}
      >
        {isEnharmonic && (
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-900/70 p-3">
            <p className="text-xs leading-relaxed text-slate-400">
              F# e Gb soam igual; escolha a grafia que quer estudar.
            </p>
            <div
              role="group"
              aria-label="Grafia da tonalidade"
              className="flex gap-1 rounded-xl border border-slate-800 bg-slate-950/60 p-1"
            >
              <button
                type="button"
                aria-pressed={spelling === "sharp"}
                onClick={() => setSpelling("sharp")}
                className={
                  spelling === "sharp"
                    ? "min-h-11 rounded-lg bg-amber-500 px-3 text-sm font-semibold text-slate-950"
                    : "min-h-11 rounded-lg px-3 text-sm font-semibold text-slate-400 transition hover:text-slate-200"
                }
              >
                F#
              </button>
              <button
                type="button"
                aria-pressed={spelling === "flat"}
                onClick={() => setSpelling("flat")}
                className={
                  spelling === "flat"
                    ? "min-h-11 rounded-lg bg-amber-500 px-3 text-sm font-semibold text-slate-950"
                    : "min-h-11 rounded-lg px-3 text-sm font-semibold text-slate-400 transition hover:text-slate-200"
                }
              >
                Gb
              </button>
            </div>
          </div>
        )}

        <CircleOfFifths
          positions={positions}
          selectedIndex={selectedIndex}
          onSelect={setSelectedIndex}
        />
      </div>

      <div
        role="tabpanel"
        id="teoria-panel-campos"
        aria-labelledby="teoria-tab-campos"
        className="mt-4"
        hidden={tab !== "campos"}
      >
        <Card padding="p-4">
          <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
            <p className="text-sm font-semibold text-slate-200">
              {tonic} {modeLabel}
            </p>
            <p className="text-xs text-slate-500">
              Campo harmônico da tonalidade escolhida no ciclo
            </p>
          </div>

          <HarmonicField
            field={field}
            mode={mode}
            onModeChange={setMode}
            selectedDegree={selectedDegree}
            onSelectDegree={setSelectedDegree}
          />
        </Card>
      </div>

      <div
        role="tabpanel"
        id="teoria-panel-teclado"
        aria-labelledby="teoria-tab-teclado"
        className="mt-4"
        hidden={tab !== "teclado"}
      >
        <TheoryKeyboard />
      </div>

      <div
        role="tabpanel"
        id="teoria-panel-quiz"
        aria-labelledby="teoria-tab-quiz"
        className="mt-4"
        hidden={tab !== "quiz"}
      >
        <TheoryQuiz
          quiz={quiz}
          onQuizChange={onQuizChange}
          onPracticeSuggested={onPracticeSuggested}
        />
      </div>
    </div>
  );
}
