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
 * Contenção de erro: a partitura inline **não derruba a tela do exercício**.
 * Qualquer falha no render/desenho da partitura é contida por um boundary e
 * vira silêncio (nada renderizado) + um aviso no console — o resto do card
 * continua funcionando.
 *
 * @param {Object} props
 * @param {string} props.patternId Id do padrão em PATTERN_CATALOG.
 */

import { Component, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Play, Square } from "lucide-react";

import { getPattern } from "../data/patterns/index.js";
import { buildProgressionPattern } from "../data/patterns/progressoes.js";
import { transposePattern } from "../lib/transposePattern.js";
import { patternToStaff } from "../lib/patternViews.js";
import { createPatternTransport } from "../lib/patternPlayer.js";
import { ScoreView } from "./ScoreView.jsx";
import { Button } from "./ui.jsx";

/** O timer do transporte: um `tick` a cada 25 ms. */
const TICK_MS = 25;

/** As tonalidades disponíveis no seletor das progressões. */
const TONIC_OPTIONS = [
  "C", "C#", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B",
];

/** Extrai o id de progressão de uma patternId `prog-<id>`. */
function progressionIdFromPatternId(patternId) {
  return typeof patternId === "string" && /^prog-./.test(patternId)
    ? patternId.slice("prog-".length)
    : null;
}

/**
 * Boundary mínimo para a partitura inline.
 *
 * O app não tem boundary global: sem este, qualquer erro no VexFlow/React
 * do caminho de desenho desmonta a tela inteira do detalhe da rotina.
 */
class ScoreBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { falhou: false };
  }

  static getDerivedStateFromError() {
    return { falhou: true };
  }

  componentDidCatch(error) {
    // eslint-disable-next-line no-console
    console.warn("ExerciseScore: falha ao desenhar a partitura inline", error);
  }

  render() {
    return this.state.falhou ? null : this.props.children;
  }
}

export function ExerciseScore({ patternId }) {
  const basePattern = useMemo(() => getPattern(patternId), [patternId]);
  const defaultTonic = String(basePattern?.tonic ?? "C");

  const [selectedTonic, setSelectedTonic] = useState(defaultTonic);

  // Ao abrir um exercício novo, a tônica começa em cima da do catálogo.
  useEffect(() => {
    setSelectedTonic(defaultTonic);
  }, [defaultTonic]);

  const progressionId = useMemo(
    () => progressionIdFromPatternId(patternId),
    [patternId],
  );

  // Uma falha na montagem do staff também fica contida (a do desenho, na
  // boundary acima): padrão inválido vira "sem partitura", nunca tela branca.
  const staff = useMemo(() => {
    try {
      if (!basePattern) return null;

      const pattern = progressionId
        ? buildProgressionPattern(progressionId, selectedTonic)
        : selectedTonic !== defaultTonic
          ? transposePattern(basePattern, selectedTonic)
          : basePattern;

      if (!pattern) return null;

      return { pattern, staff: patternToStaff(pattern) };
    } catch (error) {
      // eslint-disable-next-line no-console
      console.warn("ExerciseScore: não foi possível montar a partitura", error);
      return null;
    }
  }, [basePattern, defaultTonic, progressionId, selectedTonic]);

  const pattern = staff?.pattern ?? null;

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

    // Começa sempre do silêncio: qualquer transporte em aberto
    // (tocando ou não) é descartado antes de criar o novo.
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

  // Ao escolher outro tom, para o exemplo para não tocar notas velhas.
  useEffect(() => {
    parar();
  }, [selectedTonic, parar]);

  // Desmonta → para tudo. Nada de som fantasma depois de sair da tela.
  useEffect(() => parar, [parar]);

  if (!pattern || !staff) {
    // Padrão sumiu do catálogo (ex.: rotina salva antiga) — silêncio, não erro.
    if (patternId) {
      // eslint-disable-next-line no-console
      console.warn("ExerciseScore: padrão não encontrado no catálogo:", patternId);
    }
    return null;
  }

  return (
    <div className="mt-2 rounded-xl border border-slate-800 bg-slate-900/40 p-2">
      <div className="mb-2 flex flex-wrap items-center gap-1.5">
        <span className="mr-1 text-[10px] uppercase tracking-[0.16em] text-slate-500">
          Tonalidade
        </span>
        {TONIC_OPTIONS.map((opcao) => {
          const ativo = opcao === selectedTonic;
          return (
            <button
              key={opcao}
              type="button"
              onClick={() => setSelectedTonic(opcao)}
              aria-label={`Tocar este exercício em ${opcao}`}
              aria-pressed={ativo}
              className={`grid min-h-8 min-w-9 place-items-center rounded-md border px-1.5 text-[11px] font-semibold transition ${
                ativo
                  ? "border-amber-500/40 bg-amber-500/15 text-amber-300"
                  : "border-slate-800 text-slate-400 hover:border-slate-700 hover:text-slate-200"
              }`}
            >
              {opcao}
            </button>
          );
        })}
      </div>
      <ScoreBoundary>
        <ScoreView pattern={pattern} staff={staff.staff} fluid />
      </ScoreBoundary>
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
