/**
 * Tela de prática de uma levada (F2-07).
 *
 * Mostra o padrão em texto (mão esquerda, mão direita e ritmo), deixa o aluno
 * ajustar o metrônomo e o número de repetições, e abre a sessão de prática
 * já com a levada como exercício.
 */

import { useCallback, useRef, useState } from "react";
import { ArrowLeft, FileText, Minus, Plus } from "lucide-react";

import { Metronome } from "../components/Metronome.jsx";
import { Badge, Button, Card, PageHeader } from "../components/ui.jsx";
import { LEVELS } from "../domain.js";
import { suggestGrooveForLevada } from "../lib/groove.js";
import { ReferenceVideos } from "../components/ReferenceVideos.jsx";
import { videoRefsForLevada } from "../data/videoRefs.js";

const LEVEL_LABELS = Object.fromEntries(
  LEVELS.map((level) => [level.id, level.label]),
);

const MIN_REPETITIONS = 1;
const MAX_REPETITIONS = 8;

export function LevadaPracticeScreen({
  levada,
  audioTracks = [],
  onBack,
  onStartPractice,
  onOpenPattern,
}) {
  const [repetitions, setRepetitions] = useState(4);
  const suggestedGrooveId = suggestGrooveForLevada(levada);
  const videoRefs = videoRefsForLevada(levada);

  /**
   * O metrônomo avisa a cada ajuste. Guardamos o valor em uma `ref` porque
   * ele só é necessário ao iniciar a prática — não precisa redesenhar a tela.
   */
  const metronomeRef = useRef({
    bpm: levada.bpmMin,
    signature: levada.timeSignature,
    volume: 0.6,
    grooveId: suggestedGrooveId,
    drumVolume: 0.7,
    countInBars: suggestedGrooveId ? 1 : 0,
  });

  const handleMetronomeChange = useCallback((settings) => {
    metronomeRef.current = settings;
  }, []);

  const changeRepetitions = (delta) => {
    setRepetitions((previous) =>
      Math.min(
        MAX_REPETITIONS,
        Math.max(MIN_REPETITIONS, previous + delta),
      ),
    );
  };

  return (
    <div>
      <Button variant="ghost" onClick={onBack} className="mb-4">
        <ArrowLeft className="h-4 w-4" />
        Levadas
      </Button>

      <PageHeader
        eyebrow={levada.style}
        title={levada.name}
        subtitle={levada.description}
      />

      <div className="mb-4 flex flex-wrap gap-1.5">
        <Badge tone="amber">{LEVEL_LABELS[levada.level] ?? levada.level}</Badge>
        <Badge tone="blue">{levada.key}</Badge>
        <Badge>{levada.timeSignature}</Badge>
        <Badge>
          {levada.bpmMin}–{levada.bpmMax} BPM
        </Badge>
      </div>

      <div className="space-y-2.5">
        <Card>
          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-500">
            Mão esquerda
          </p>
          <p className="mt-1 text-sm leading-relaxed text-slate-200">
            {levada.leftHand}
          </p>
        </Card>

        <Card>
          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-500">
            Mão direita
          </p>
          <p className="mt-1 text-sm leading-relaxed text-slate-200">
            {levada.rightHand}
          </p>
        </Card>

        <Card>
          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-500">
            Padrão rítmico
          </p>
          <p className="mt-1 text-sm leading-relaxed text-slate-200">
            {levada.rhythmPattern}
          </p>
        </Card>
      </div>

      {/* O botão só existe quando a levada tem partitura no catálogo: sem
          `patternId` não há o que abrir, e a tela não ficaria com um botão
          morto. */}
      {levada.patternId && (
        <Button
          variant="secondary"
          className="mt-4 w-full"
          onClick={() => onOpenPattern?.(levada.patternId)}
        >
          <FileText className="h-4 w-4" />
          Ver partitura tocável
        </Button>
      )}

      {videoRefs.length > 0 ? <ReferenceVideos videos={videoRefs} /> : null}

      <Card className="mt-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-slate-200">Repetições</p>
            <p className="mt-0.5 text-xs text-slate-500">
              Toque a levada {repetitions}x seguidas antes de parar.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => changeRepetitions(-1)}
              disabled={repetitions <= MIN_REPETITIONS}
              aria-label="Diminuir repetições"
              className="grid h-11 w-11 place-items-center rounded-xl border border-slate-700 bg-slate-800 text-slate-100 transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Minus className="h-4 w-4" />
            </button>
            <span
              className="w-8 text-center text-lg font-bold text-slate-100"
              aria-live="polite"
            >
              {repetitions}
            </span>
            <button
              type="button"
              onClick={() => changeRepetitions(1)}
              disabled={repetitions >= MAX_REPETITIONS}
              aria-label="Aumentar repetições"
              className="grid h-11 w-11 place-items-center rounded-xl border border-slate-700 bg-slate-800 text-slate-100 transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
        </div>
      </Card>

      <div className="mt-4">
        <Metronome
          audioTracks={audioTracks}
          initial={{
            bpm: levada.bpmMin,
            signature: levada.timeSignature,
            volume: 0.6,
            grooveId: suggestedGrooveId,
            drumVolume: 0.7,
            countInBars: suggestedGrooveId ? 1 : 0,
          }}
          onChange={handleMetronomeChange}
        />
      </div>

      <Button
        className="mt-4 w-full"
        onClick={() => onStartPractice(levada, { ...metronomeRef.current, repetitions })}
      >
        Começar prática
      </Button>

      <p className="mt-3 text-center text-[11px] leading-relaxed text-slate-600">
        A prática entra no histórico como um exercício de técnica ligado a esta
        levada. Você pode pausar e anotar durante a sessão.
      </p>
    </div>
  );
}
