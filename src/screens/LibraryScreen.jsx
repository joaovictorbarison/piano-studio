/**
 * Tela "Biblioteca": porta de entrada para catálogo de peças, repertório,
 * levadas, backing tracks, teoria e aulas.
 */

import {
  BookOpen,
  ChevronRight,
  Disc3,
  FileMusic,
  FileText,
  ListMusic,
  Music,
  Video,
  X,
} from "lucide-react";

import { useRef, useState } from "react";

import { Badge, Button, Card, PageHeader } from "../components/ui.jsx";
import { parseSmf } from "../lib/midiFile.js";

const LIBRARY_ITEMS = [
  {
    id: "catalogo",
    title: "Catálogo de peças",
    description: "Peças de domínio público e links para fontes legais.",
    icon: FileText,
    phase: "Fase 2",
  },
  {
    id: "repertorio",
    title: "Meu repertório",
    description: "Músicas em estudo, estágio e anotações.",
    icon: Music,
    phase: "Fase 2",
  },
  {
    id: "minhas-partituras",
    title: "Minhas partituras",
    description: "Todas as partituras e fotos anexadas às suas peças, num só lugar.",
    icon: FileText,
    phase: "Fase 2",
  },
  {
    id: "levadas",
    title: "Levadas",
    description: "Padrões rítmicos de pop, blues, bossa e jazz para praticar.",
    icon: ListMusic,
    phase: "Fase 2",
  },
  {
    id: "partituras",
    title: "Partituras",
    description: "Exercícios, levadas e progressões em partitura tocável.",
    icon: FileText,
    phase: "Fase 3.5",
  },
  {
    id: "backing",
    title: "Backing tracks",
    description: "Baterias prontas e suas faixas com BPM.",
    icon: Disc3,
    phase: "Fase 3",
  },
  {
    id: "teoria",
    title: "Teoria",
    description: "Ciclo das quintas, campos harmônicos e quiz.",
    icon: BookOpen,
    phase: "Fase 3",
  },
  {
    id: "aulas",
    title: "Aulas",
    description: "Vídeos do professor e links organizados por tema.",
    icon: Video,
    phase: "Fase 3",
  },
];

export function LibraryScreen({ onNavigate, onAddMidiPiece }) {
  const fileInputRef = useRef(null);
  const [midiStage, setMidiStage] = useState("list"); // "list" | "confirm" | "error"
  const [midiFile, setMidiFile] = useState(null);
  const [midiNome, setMidiNome] = useState("");
  const [midiError, setMidiError] = useState("");
  const [midiBusy, setMidiBusy] = useState(false);

  /** Abre o seletor de arquivo do dispositivo. */
  function pickMidi() {
    fileInputRef.current?.click();
  }

  /** Valida o arquivo na hora e mostra o cartão de confirmação. */
  async function handleFileChosen(event) {
    const file = event.target.files?.[0];
    event.target.value = "";

    if (!file) return;

    const nomeBase = file.name.replace(/\.(midi?|MIDI?)$/i, "").trim() || "Meu MIDI";

    setMidiBusy(true);
    setMidiError("");
    setMidiFile(file);
    setMidiNome(nomeBase);

    try {
      parseSmf(new Uint8Array(await file.arrayBuffer()));
      setMidiBusy(false);
      setMidiStage("confirm");
    } catch (err) {
      setMidiBusy(false);
      setMidiError(
        err instanceof Error ? err.message : "Arquivo MIDI inválido.",
      );
      setMidiStage("error");
    }
  }

  /** Cria a peça com o anexo e abre a partitura. */
  async function handleSalvar() {
    if (!midiFile) return;

    const nome = midiNome.trim() || "Meu MIDI";

    setMidiBusy(true);
    setMidiError("");

    const result = await onAddMidiPiece(nome, midiFile);

    setMidiBusy(false);

    if (!result?.ok) {
      setMidiError(result?.error ?? "Não consegui salvar o arquivo.");
      setMidiStage("error");
      return;
    }

    setMidiStage("list");
    setMidiFile(null);
    setMidiNome("");
  }

  function resetar() {
    setMidiStage("list");
    setMidiFile(null);
    setMidiNome("");
    setMidiError("");
    setMidiBusy(false);
  }

  if (midiStage !== "list") {
    return (
      <div>
        <PageHeader
          eyebrow="Biblioteca · MIDI"
          title="Abrir MIDI"
          subtitle="O arquivo fica anexado a uma peça pessoal no repertório, neste aparelho."
        />

        <Card>
          {midiStage === "error" ? (
            <>
              <p className="text-sm font-semibold text-red-200">
                Não consegui abrir esse arquivo
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                {midiError}
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <Button variant="secondary" onClick={resetar}>
                  <X className="h-4 w-4" />
                  Voltar à Biblioteca
                </Button>
                <Button variant="ghost" onClick={pickMidi}>
                  Escolher outro arquivo
                </Button>
              </div>
            </>
          ) : (
            <>
              <label className="block">
                <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-500">
                  Nome da peça
                </span>
                <input
                  type="text"
                  value={midiNome}
                  onChange={(event) => setMidiNome(event.target.value)}
                  autoFocus
                  className="mt-1.5 min-h-11 w-full rounded-xl border border-slate-700 bg-slate-950/60 px-3 text-sm text-slate-100 outline-none placeholder:text-slate-600 focus:border-amber-500 focus:ring-4 focus:ring-amber-500/10"
                  placeholder="Ex.: Ode ao Piano"
                />
              </label>

              <p className="mt-3 text-xs leading-relaxed text-slate-500">
                {midiFile?.name ?? ""} · o arquivo vai para o repertório
                (peça pessoal, só neste aparelho).
              </p>

              <div className="mt-4 flex flex-wrap gap-2">
                <Button
                  onClick={handleSalvar}
                  disabled={midiBusy || midiNome.trim().length === 0}
                >
                  {midiBusy ? "Salvando…" : "Salvar e tocar"}
                </Button>
                <Button variant="ghost" onClick={resetar} disabled={midiBusy}>
                  <X className="h-4 w-4" />
                  Cancelar
                </Button>
              </div>
            </>
          )}
        </Card>

        {/* Input oculto do seletor de arquivo */}
        <input
          ref={fileInputRef}
          type="file"
          accept=".mid,.midi"
          className="hidden"
          onChange={handleFileChosen}
        />
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        eyebrow="Biblioteca"
        title="Tudo do seu estudo"
        subtitle="Repertório, levadas, partituras, áudio, teoria e aulas em um só lugar."
      />

      {/* MIDI: o aluno abre um arquivo do aparelho direto no app */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".mid,.midi"
        className="hidden"
        onChange={handleFileChosen}
      />

      <div className="space-y-2.5">
        <button
          type="button"
          onClick={pickMidi}
          className="group block w-full rounded-2xl text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500/60"
        >
          <Card className="flex items-center gap-3 transition group-hover:border-slate-700 group-hover:bg-slate-900">
            <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-amber-500/20 bg-amber-500/10 text-amber-300">
              <FileMusic className="h-5 w-5" />
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-sm font-bold text-slate-100">Abrir MIDI</h2>
                <Badge tone="slate">Fase 6</Badge>
              </div>
              <p className="mt-0.5 text-xs leading-relaxed text-slate-400">
                Abra um MIDI do seu aparelho e toque direto — vira uma peça do seu repertório.
              </p>
            </div>

            <ChevronRight className="h-4 w-4 shrink-0 text-slate-600 transition group-hover:text-slate-300" />
          </Card>
        </button>

        {LIBRARY_ITEMS.map(({ id, title, description, icon: Icon, phase }) => (
          <button
            key={id}
            type="button"
            onClick={() => onNavigate(id)}
            className="group block w-full rounded-2xl text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500/60"
          >
            <Card className="flex items-center gap-3 transition group-hover:border-slate-700 group-hover:bg-slate-900">
              <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-amber-500/20 bg-amber-500/10 text-amber-300">
                <Icon className="h-5 w-5" />
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-sm font-bold text-slate-100">{title}</h2>
                  <Badge tone="slate">{phase}</Badge>
                </div>
                <p className="mt-0.5 text-xs leading-relaxed text-slate-400">
                  {description}
                </p>
              </div>

              <ChevronRight className="h-4 w-4 shrink-0 text-slate-600 transition group-hover:text-slate-300" />
            </Card>
          </button>
        ))}
      </div>

      <Card className="mt-4 border-dashed">
        <p className="text-sm font-semibold text-slate-300">
          Cada área entra em uma fase
        </p>
        <p className="mt-1 text-xs leading-relaxed text-slate-500">
          Repertório, levadas, partituras e backing tracks já estão
          disponíveis. Teoria chega com o ciclo das quintas e os campos
          harmônicos; aulas vêm depois, com licenças e privacidade resolvidas
          antes.
        </p>
      </Card>
    </div>
  );
}
