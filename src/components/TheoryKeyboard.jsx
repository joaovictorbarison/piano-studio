/**
 * Escalas e acordes no teclado visual (F3-07).
 *
 * Uma aba que traduz a teoria do app em teclas acesas: escolha a posição
 * no ciclo, o modo (maior/menor natural) e veja a escala ou cada acorde
 * do campo harmônico no teclado. As teclas tocam de verdade (som via
 * `playPianoNote`), então dá para ouvir o que se vê.
 */

import { useMemo, useState } from "react";
import { Volume2 } from "lucide-react";

import { PianoKeyboard } from "./PianoKeyboard.jsx";
import { Button, Card } from "./ui.jsx";
import {
  CIRCLE_OF_FIFTHS,
  buildHarmonicField,
  getPositionNames,
} from "../data/theory.js";
import {
  chordOfDegree,
  highlightChordMidis,
  highlightScaleMidis,
  scaleNoteNames,
} from "../lib/scaleChords.js";
import { playPianoNote } from "../lib/pianoPlayer.js";

const VIEWS = [
  { id: "escala", label: "Escala" },
  { id: "acorde", label: "Acorde" },
];

const MODES = [
  { id: "major", label: "Maior" },
  { id: "minor", label: "Menor natural" },
];

export function TheoryKeyboard() {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [spelling, setSpelling] = useState("sharp");
  const [mode, setMode] = useState("major");
  const [view, setView] = useState("escala");
  const [degree, setDegree] = useState(1);

  const position = CIRCLE_OF_FIFTHS[selectedIndex];
  const isEnharmonic = position.id === "F#/Gb";
  const names = getPositionNames(position, spelling);
  const tonic = mode === "major" ? names.major : names.minor;
  const modeLabel = mode === "major" ? "maior" : "menor natural";

  const field = useMemo(() => buildHarmonicField(tonic, mode), [tonic, mode]);
  const chord = useMemo(
    () => (view === "acorde" ? chordOfDegree(tonic, mode, degree) : null),
    [view, tonic, mode, degree],
  );

  const highlighted = useMemo(
    () =>
      view === "escala"
        ? highlightScaleMidis(tonic, mode, 60, 2)
        : highlightChordMidis(tonic, mode, degree, 60, 2),
    [view, tonic, mode, degree],
  );

  const notes =
    view === "escala" ? scaleNoteNames(tonic, mode) : (chord?.notes ?? []);

  function playCurrent() {
    const step = view === "escala" ? 0.32 : 0.4;
    highlighted.forEach((midi, index) => {
      playPianoNote(midi, { when: index * step, velocity: 0.7 });
    });
  }

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
        <p className="text-sm font-semibold text-slate-200">
          {tonic} {modeLabel}
        </p>
        <p className="text-xs text-slate-500">
          {view === "escala" ? "Teclas da escala acesas" : `Acorde de grau ${chord?.roman ?? ""}`}
        </p>
      </div>

      <Card className="mb-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <label className="block">
            <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-500">
              Tonalidade
            </span>
            <select
              value={selectedIndex}
              onChange={(event) => setSelectedIndex(Number(event.target.value))}
              aria-label="Tonalidade"
              className="mt-1.5 min-h-11 w-full rounded-xl border border-slate-700 bg-slate-950/60 px-3 text-sm text-slate-100 outline-none"
            >
              {CIRCLE_OF_FIFTHS.map((entry, index) => {
                const entryNames = getPositionNames(entry, spelling);
                return (
                  <option key={entry.id} value={index}>
                    {entryNames.major} / {entryNames.minor}
                  </option>
                );
              })}
            </select>
          </label>

          <div>
            <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-500">
              Modo
            </span>
            <div className="mt-1.5 grid grid-cols-2 gap-1 rounded-xl border border-slate-800 bg-slate-950/60 p-1">
              {MODES.map((entry) => {
                const active = mode === entry.id;
                return (
                  <button
                    key={entry.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setMode(entry.id)}
                    className={`min-h-11 rounded-lg text-sm font-semibold transition ${
                      active
                        ? "bg-amber-500 text-slate-950"
                        : "text-slate-400 hover:text-slate-200"
                    }`}
                  >
                    {entry.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-500">
              Exibir
            </span>
            <div className="mt-1.5 grid grid-cols-2 gap-1 rounded-xl border border-slate-800 bg-slate-950/60 p-1">
              {VIEWS.map((entry) => {
                const active = view === entry.id;
                return (
                  <button
                    key={entry.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setView(entry.id)}
                    className={`min-h-11 rounded-lg text-sm font-semibold transition ${
                      active
                        ? "bg-amber-500 text-slate-950"
                        : "text-slate-400 hover:text-slate-200"
                    }`}
                  >
                    {entry.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {isEnharmonic && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-950/60 p-2">
            <p className="text-xs text-slate-400">F# e Gb soam igual; escolha a grafia.</p>
            <div
              role="group"
              aria-label="Grafia da tonalidade"
              className="flex gap-1"
            >
              {["sharp", "flat"].map((option) => {
                const active = spelling === option;
                return (
                  <button
                    key={option}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setSpelling(option)}
                    className={`min-h-9 rounded-lg px-3 text-xs font-semibold transition ${
                      active
                        ? "bg-amber-500 text-slate-950"
                        : "text-slate-400 hover:text-slate-200"
                    }`}
                  >
                    {option === "sharp" ? "F#" : "Gb"}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {view === "acorde" && (
          <label className="mt-3 block">
            <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-500">
              Grau do campo
            </span>
            <select
              value={degree}
              onChange={(event) => setDegree(Number(event.target.value))}
              aria-label="Grau do campo harmônico"
              className="mt-1.5 min-h-11 w-full rounded-xl border border-slate-700 bg-slate-950/60 px-3 text-sm text-slate-100 outline-none"
            >
              {field.map((entry) => (
                <option key={entry.degree} value={entry.degree}>
                  {entry.roman} · {entry.symbol} ({entry.quality})
                </option>
              ))}
            </select>
          </label>
        )}
      </Card>

      <Card padding="p-4">
        <PianoKeyboard startMidi={60} whiteCount={14} highlight={highlighted} />

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-1.5">
              {notes.map((note, index) => (
                <span
                  key={`${note}-${index}`}
                  className="rounded-lg border border-slate-800 bg-slate-950/60 px-2.5 py-1 text-sm font-bold text-slate-100"
                >
                  {note}
                </span>
              ))}
            </div>
            <p className="mt-2 text-[11px] font-medium uppercase tracking-[0.14em] text-slate-500">
              {highlighted.length} {highlighted.length === 1 ? "tecla" : "teclas"} acesas
            </p>
          </div>

          <Button variant="secondary" onClick={playCurrent}>
            <Volume2 className="h-4 w-4" />
            Ouvir
          </Button>
        </div>
      </Card>
    </div>
  );
}
