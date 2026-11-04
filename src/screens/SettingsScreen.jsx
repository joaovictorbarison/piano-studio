/**
 * Tela de configurações e dados.
 *
 * Nesta fase: editar o nome e apagar os dados locais. Exportar/importar
 * backup entra nas tarefas F1-19 e F1-20.
 */

import { useState } from "react";
import {
  ArrowLeft,
  Check,
  Download,
  Info,
  Shield,
  Trash2,
  Upload,
  User,
} from "lucide-react";

import {
  Badge,
  Button,
  Card,
  PageHeader,
} from "../components/ui.jsx";

export function SettingsScreen({
  settings,
  onSaveName,
  onResetData,
  onNavigate,
}) {
  const [name, setName] = useState(settings.userName);
  const [error, setError] = useState("");

  const handleSave = () => {
    const trimmed = name.trim();

    if (!trimmed) {
      setError("O nome não pode ficar vazio.");
      return;
    }

    setError("");
    onSaveName(trimmed);
  };

  return (
    <div>
      <PageHeader
        eyebrow="Configurações"
        title="Seu perfil e seus dados"
        subtitle="Ajustes simples, sem conta e sem nuvem."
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

      <Card>
        <div className="flex items-start gap-3">
          <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-amber-500/20 bg-amber-500/10 text-amber-300">
            <User className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="text-sm font-bold text-slate-100">Seu nome</h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Aparece na saudação da tela Hoje.
            </p>

            <div className="mt-3 flex flex-col gap-2 sm:flex-row">
              <input
                type="text"
                value={name}
                onChange={(event) => {
                  setName(event.target.value);
                  if (error) setError("");
                }}
                aria-label="Seu nome"
                className="min-h-11 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 outline-none transition focus:border-amber-500 focus:ring-4 focus:ring-amber-500/10"
              />
              <Button onClick={handleSave} className="shrink-0">
                <Check className="h-4 w-4" />
                Salvar
              </Button>
            </div>
            {error && (
              <p className="mt-2 text-xs font-medium text-red-300" role="alert">
                {error}
              </p>
            )}
          </div>
        </div>
      </Card>

      <Card className="mt-3">
        <div className="flex items-start gap-3">
          <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-emerald-500/20 bg-emerald-500/10 text-emerald-300">
            <Shield className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="text-sm font-bold text-slate-100">
              Armazenamento local
            </h2>
            <p className="mt-0.5 text-xs leading-relaxed text-slate-400">
              Rotinas e sessões ficam no seu navegador. Se você limpar os dados
              do navegador, eles se perdem — por isso o backup é importante.
            </p>

            <div className="mt-3 grid grid-cols-2 gap-2">
              <Button variant="secondary" disabled title="Em breve (F1-19)">
                <Download className="h-4 w-4" />
                Exportar
              </Button>
              <Button variant="secondary" disabled title="Em breve (F1-20)">
                <Upload className="h-4 w-4" />
                Importar
              </Button>
            </div>
            <div className="mt-2 flex items-center gap-2">
              <Badge tone="amber">em breve</Badge>
              <span className="text-[10px] text-slate-600">
                Backup manual na Fase 1
              </span>
            </div>
          </div>
        </div>
      </Card>

      <Card className="mt-3 border-slate-800">
        <div className="flex items-start gap-3">
          <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-slate-700 bg-slate-800/70 text-slate-400">
            <Info className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="text-sm font-bold text-slate-100">Tema</h2>
            <p className="mt-0.5 text-xs text-slate-500">
              O tema escuro é o padrão desta versão. Claro e “seguir o sistema”
              entram depois.
            </p>
          </div>
          <Badge tone="slate">escuro</Badge>
        </div>
      </Card>

      <Card className="mt-3 border-red-500/20 bg-red-500/5">
        <div className="flex items-start gap-3">
          <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-red-500/20 bg-red-500/10 text-red-300">
            <Trash2 className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="text-sm font-bold text-slate-100">
              Apagar dados deste aparelho
            </h2>
            <p className="mt-0.5 text-xs leading-relaxed text-slate-400">
              Remove rotinas, sessões e seu nome. Essa ação não pode ser
              desfeita.
            </p>
            <Button variant="danger" onClick={onResetData} className="mt-3">
              <Trash2 className="h-4 w-4" />
              Apagar tudo
            </Button>
          </div>
        </div>
      </Card>

      <button
        type="button"
        onClick={() => onNavigate("sobre")}
        className="mt-4 flex w-full items-center justify-between rounded-2xl border border-slate-800 bg-slate-900/50 px-4 py-3 text-left text-xs text-slate-400 transition hover:border-slate-700 hover:text-slate-200"
      >
        <span>Sobre o 12 Notas</span>
        <span className="text-slate-600">›</span>
      </button>
    </div>
  );
}
