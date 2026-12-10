/**
 * Tela "Escola": hub com os atalhos da turma.
 *
 * Componente presentacional: não importa cloudSync nem consulta dados —
 * a fiação (nome da turma, notificações, conexão) fica em App.jsx.
 */

import { BookOpen, GraduationCap, LogIn, LogOut, MessageCircle, Users } from "lucide-react";

import { Badge, Button, Card, PageHeader } from "../components/ui.jsx";

const ESCOLA_ITEMS = [
  {
    id: "aulas",
    title: "Aulas",
    description: "Materiais e links publicados pelo seu professor",
    icon: BookOpen,
  },
  {
    id: "comunidade",
    title: "Comunidade",
    description: "Compartilhamento de mensagens, vídeos e materiais entre a turma da escola.",
    icon: Users,
  },
  {
    id: "chat",
    title: "Chat",
    description: "Conversa privada entre professor e aluno.",
    icon: MessageCircle,
  },
  {
    id: "professor",
    title: "Professor",
    description: "Gestão de sua escola: alunos, tarefas, aulas, curadoria de materiais, backing tracks.",
    icon: GraduationCap,
  },
  {
    id: "entrar-turma",
    title: "Entrar em turma",
    description: "Use o código de convite do seu professor",
    icon: LogIn,
  },
  {
    id: "sair-turma",
    title: "Sair da turma",
    description: "Desvincular do professor",
    icon: LogOut,
  },
];

export function EscolaScreen({
  onNavigate,
  notificationCount = 0,
  turmaNome = null,
  nomeEscola = null,
  conectado = false,
  tipo = null, // "professor" | "aluno" | null
  alunoVinculado = false,
  onDesvincularTurma,
}) {
  return (
    <div>
      <PageHeader
        eyebrow="Escola"
        title={
          tipo === "aluno" && !alunoVinculado
            ? "Vincule-se a um professor"
            : nomeEscola || turmaNome || "Minha escola"
        }
        subtitle="Atalhos da sua turma: aulas, materiais, comunidade e chat."
      />

      <div className="space-y-2">
        {ESCOLA_ITEMS.map(({ id, title, description, icon: Icon }) => {
          // O card "Professor" só é exibido para quem é professor.
          if (id === "professor" && tipo !== "professor") return null;
          // O card "Chat" só é exibido quando há sessão ativa na nuvem.
          if (id === "chat" && !conectado) return null;
          // "Entrar em turma" só para aluno não vinculado.
          if (id === "entrar-turma" && !(tipo === "aluno" && !alunoVinculado))
            return null;
          // "Sair da turma" só para aluno vinculado.
          if (id === "sair-turma" && !(tipo === "aluno" && alunoVinculado))
            return null;
          return (
            <button
              key={id}
              type="button"
              onClick={
                id === "sair-turma" ? onDesvincularTurma : () => onNavigate(id)
              }
              aria-label={
                id === "comunidade" && notificationCount > 0
                  ? `Comunidade, ${notificationCount} notificações não lidas`
                  : title
              }
              className="group flex min-h-11 w-full items-center gap-3 rounded-2xl border border-slate-800 bg-slate-900/70 p-4 text-left transition hover:border-slate-700 hover:bg-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500/60"
            >
              <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-slate-700 bg-slate-800/70 text-slate-300 group-hover:text-amber-300">
                <Icon className="h-4 w-4" />
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-sm font-bold text-slate-100">{title}</h2>
                  {id === "comunidade" && notificationCount > 0 ? (
                    <Badge tone="red">{notificationCount}</Badge>
                  ) : null}
                </div>
                <p className="mt-0.5 text-xs text-slate-500">{description}</p>
              </div>
            </button>
          );
        })}
      </div>

      {!conectado && (
        <Card className="mt-4 border-amber-500/15 bg-amber-500/5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-slate-200">
                Escola na nuvem
              </p>
              <p className="mt-0.5 text-xs leading-relaxed text-slate-400">
                Entre na nuvem para vincular turmas e sincronizar seus dados.
              </p>
            </div>
            <Button
              variant="secondary"
              onClick={() => onNavigate("config")}
              className="w-full sm:w-auto"
            >
              Configurações
            </Button>
          </div>
        </Card>
      )}
    </div>
  );
}
