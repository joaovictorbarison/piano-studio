/**
 * Tela "Sobre": identidade, versão e princípios do app.
 */

import {
  ArrowLeft,
  Heart,
  Music,
  Shield,
  Sparkles,
} from "lucide-react";

import {
  Badge,
  Button,
  Card,
  PageHeader,
} from "../components/ui.jsx";

export function AboutScreen({ onNavigate }) {
  return (
    <div>
      <PageHeader
        eyebrow="Sobre"
        title="12 Notas"
        subtitle="Piano Studio — um caderno de estudo que virou app."
        action={
          <Button
            variant="ghost"
            onClick={() => onNavigate("mais")}
            className="shrink-0"
          >
            <ArrowLeft className="h-4 w-4" />
            Voltar
          </Button>
        }
      />

      <Card className="flex flex-col items-center px-6 py-8 text-center">
        <div className="grid h-16 w-16 place-items-center rounded-2xl border border-amber-500/25 bg-amber-500/10 text-amber-300">
          <Music className="h-8 w-8" />
        </div>
        <h2 className="mt-4 text-xl font-bold text-slate-50">
          Seu estudo, com clareza
        </h2>
        <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-400">
          O 12 Notas nasceu para organizar a prática de piano: escolher uma
          rotina, treinar com foco e enxergar a evolução ao longo das semanas.
        </p>
        <Badge tone="amber" className="mt-4">
          versão 0.1.0 · Fase 7
        </Badge>
      </Card>

      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <Card>
          <Shield className="h-5 w-5 text-emerald-300" />
          <h3 className="mt-2 text-sm font-bold text-slate-100">
            Privado por padrão
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-slate-400">
            Sem anúncios e sem venda de dados. O que você pratica fica no
            aparelho; a nuvem e a comunidade são opcionais e fechadas ao seu
            professor. Veja Privacidade para entender cada dado.
          </p>
        </Card>

        <Card>
          <Sparkles className="h-5 w-5 text-amber-300" />
          <h3 className="mt-2 text-sm font-bold text-slate-100">
            Feito em fases
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-slate-400">
            O núcleo pessoal vem primeiro. Partituras, áudio, MIDI, nuvem e
            comunidade entram depois, com licenças e privacidade resolvidas.
          </p>
        </Card>
      </div>

      <Card className="mt-3 border-dashed">
        <h3 className="text-sm font-bold text-slate-100">O que já funciona</h3>
        <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-slate-400">
          <li>• Rotinas, prática com cronômetro e histórico de sessões.</li>
          <li>• Partituras, exercícios, teoria e backing tracks.</li>
          <li>• Nuvem com backup, vínculo com professor e comunidade fechada.</li>
        </ul>
        <button
          type="button"
          onClick={() => onNavigate("privacidade")}
          className="mt-4 flex min-h-11 w-full items-center justify-between rounded-xl border border-slate-800 bg-slate-900/60 px-3 py-2 text-left text-xs text-slate-300 transition hover:border-slate-700"
        >
          Ler a política de privacidade
          <span className="text-slate-600">›</span>
        </button>
      </Card>

      <p className="mt-6 flex items-center justify-center gap-1.5 text-center text-[10px] text-slate-600">
        Feito para estudar piano
        <Heart className="h-3 w-3 text-amber-500/70" />
      </p>
    </div>
  );
}
