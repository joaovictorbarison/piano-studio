/**
 * Partitura inline do exercício/levada (Piloto — partituras tocáveis).
 *
 * Mostra a partitura curta do item (VexFlow) e um botão "Ouvir exemplo" /
 * "Parar" ao lado. O aluno não navega para outra tela: o exemplo está no
 * próprio card, onde o exercício vive.
 *
 * Quem cria o transporte é este componente: `mode: "play"` (nunca
 * "esperar"), um `setInterval` de 25 ms chama `tick()`, e o transporte é
 * descartado ao desmontar — sai da tela, o som para.
 *
 * @param {Object} props
 * @param {string} props.patternId Id do padrão em PATTERN_CATALOG.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Play, Square } from "lucide-react";

import { getPattern } from "../data/patterns/index.js";
import { patternToStaff } from "../lib/patternViews.js";
import { createPatternTransport } from "../lib/patternPlayer.js";
import { ScoreView } from "./ScoreView.jsx";
import { Button } from "./ui.jsx";

/** O timer do transporte: um `tick` a cada 25 ms. */
const TICK_MS = 25;

export function ExerciseScore({ patternId }) {
  const pattern = useMemo(() => getPattern(patternId), [patternId]);
  const staff = useMemo(
    () => (pattern ? patternToStaff(pattern) : null),
    [pattern],
  );

  const transportRef = useRef(null);
  const timerRef = useRef(null);
  const [tocando, setTocando] = useState(false);

  const parar = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }

    transportRef.current?.dispose();
    transportRef.current = null;
    setTocando(false);
  }, []);

  const ouvir = useCallback(() => {
    if (!pattern) return;

    // Se já havia um transporte em aberto (tocando ou não), descarta antes
    // de começar de novo — o botão vira "recomeçar".
    parar();

    const transporte = createPatternTransport({
      pattern,
      bpm: pattern.bpm,
      mode: "play",
      onState: (estado) => {
        if (estado.status === "finished") parar();
      },
    });

    transportRef.current = transporte;
    transporte.start();
    setTocando(true);

    timerRef.current = setInterval(() => {
      transportRef.current?.tick();
    }, TICK_MS);
  }, [pattern, parar]);

  // Desmonta → para tudo. Nada de som fantasma depois de sair da tela.
  useEffect(() => parar, [parar]);

  if (!pattern || !staff) return null;

  return (
    <div className="mt-2 rounded-xl border border-slate-800 bg-slate-900/40 p-2">
      <ScoreView pattern={pattern} staff={staff} />
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
        <p className="min-w-0 flex-1 text-[11px] leading-relaxed text-slate-500">
          {pattern.description}
        </p>
        <Button
          variant="secondary"
          onClick={tocando ? parar : ouvir}
          className="shrink-0"
        >
          {tocando ? (
            <>
              <Square className="h-4 w-4 shrink-0" />
              Parar
            </>
          ) : (
            <>
              <Play className="h-4 w-4 shrink-0" />
              Ouvir exemplo
            </>
          )}
        </Button>
      </div>
    </div>
  );
}
