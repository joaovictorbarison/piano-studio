/**
 * Tela "Mais": áreas futuras, configurações e informações do app.
 */

import {
  ChevronRight,
  GraduationCap,
  Info,
  Keyboard,
  Settings,
  Shield,
  Users,
} from "lucide-react";

import { Badge, Card, PageHeader } from "../components/ui.jsx";

const MORE_ITEMS = [
  {
    id: "midi",
    title: "MIDI",
    description: "Player visual estilo Synthesia",
    icon: Keyboard,
    soon: true,
  },
  {
    id: "comunidade",
    title: "Comunidade",
    description: "Feed da turma do professor",
    icon: Users,
    soon: false,
  },
  {
    id: "professor",
    title: "Professor",
    description: "Alunos, rotinas e feedback",
    icon: GraduationCap,
    soon: false,
  },
  {
    id: "entrar-turma",
    title: "Entrar em turma",
    description: "Use o código de convite do seu professor",
    icon: Users,
    soon: false,
  },
  {
    id: "config",
    title: "Configurações",
    description: "Seu perfil e os dados do app",
    icon: Settings,
    soon: false,
  },
  {
    id: "sobre",
    title: "Sobre",
    description: "Versão e propósito do 12 Notas",
    icon: Info,
    soon: false,
  },
  {
    id: "privacidade",
    title: "Privacidade",
    description: "Quais dados são guardados e como excluí-los",
    icon: Shield,
    soon: false,
  },
];

export function MoreScreen({ onNavigate, userName, notificationCount = 0 }) {
  return (
    <div>
      <PageHeader
        eyebrow="Mais"
        title="Áreas e ajustes"
        subtitle="O que ainda está por vir e o que você pode configurar agora."
      />

      <div className="space-y-2">
        {MORE_ITEMS.map(({ id, title, description, icon: Icon, soon }) => (
          <button
            key={id}
            type="button"
            onClick={() => onNavigate(id)}
            aria-label={
              id === "comunidade" && notificationCount > 0
                ? `Comunidade, ${notificationCount} notificações não lidas`
                : title
            }
            className="group flex w-full items-center gap-3 rounded-2xl border border-slate-800 bg-slate-900/70 p-4 text-left transition hover:border-slate-700 hover:bg-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500/60"
          >
            <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-slate-700 bg-slate-800/70 text-slate-300 group-hover:text-amber-300">
              <Icon className="h-4 w-4" />
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-sm font-bold text-slate-100">{title}</h2>
                {soon && <Badge tone="amber">em breve</Badge>}
                {id === "comunidade" && notificationCount > 0 ? (
                  <span className="rounded-full bg-red-500 px-1.5 py-0.5 text-[10px] font-bold text-white">
                    {notificationCount}
                  </span>
                ) : null}
              </div>
              <p className="mt-0.5 text-xs text-slate-500">{description}</p>
            </div>

            <ChevronRight className="h-4 w-4 shrink-0 text-slate-600 group-hover:text-slate-300" />
          </button>
        ))}
      </div>

      <Card className="mt-4 border-emerald-500/15 bg-emerald-500/5">
        <div className="flex items-start gap-3">
          <div className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-emerald-500/20 bg-emerald-500/10 text-emerald-300">
            <Shield className="h-4 w-4" />
          </div>
          <div>
            <p className="text-sm font-semibold text-slate-200">
              Seus dados, suas escolhas
            </p>
            <p className="mt-0.5 text-xs leading-relaxed text-slate-400">
              {userName ? `${userName}, ` : ""}suas rotinas ficam neste aparelho.
              Com uma conta na nuvem, elas são sincronizadas e o feed da
              comunidade fica visível só para o seu professor e colegas
              vinculados. Veja em Privacidade como pedir a exclusão dos dados.
            </p>
          </div>
        </div>
      </Card>
    </div>
  );
}
