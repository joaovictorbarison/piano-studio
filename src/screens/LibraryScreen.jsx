/**
 * Tela "Biblioteca": porta de entrada para catálogo de peças, repertório,
 * levadas, backing tracks, teoria e aulas.
 */

import {
  BookOpen,
  ChevronRight,
  Disc3,
  FileText,
  ListMusic,
  Music,
  Video,
} from "lucide-react";

import { Badge, Card, PageHeader } from "../components/ui.jsx";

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

export function LibraryScreen({ onNavigate }) {
  return (
    <div>
      <PageHeader
        eyebrow="Biblioteca"
        title="Tudo do seu estudo"
        subtitle="Repertório, levadas, partituras, áudio, teoria e aulas em um só lugar."
      />

      <div className="space-y-2.5">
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
