/**
 * Aviso de versão nova do app.
 *
 * Não recarrega sozinho: quem decide é o aluno, para não interromper um
 * exercício no meio. "Atualizar" aplica o service worker novo e recarrega;
 * "Depois" só fecha o aviso.
 */

import { RefreshCw, X } from "lucide-react";

import { Button } from "./ui.jsx";

export function UpdatePrompt({ open, onUpdate, onLater }) {
  if (!open) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed bottom-24 left-1/2 z-50 w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 md:bottom-8"
    >
      <div className="pointer-events-auto flex items-start gap-3 rounded-2xl border border-amber-500/30 bg-slate-900/95 px-4 py-3 shadow-2xl backdrop-blur motion-safe:animate-[toast-in_180ms_ease-out]">
        <RefreshCw className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />

        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold leading-snug">
            Nova versão disponível
          </p>
          <p className="mt-0.5 text-xs leading-relaxed text-slate-400">
            Atualize quando quiser — nada recarrega sozinho.
          </p>
          <div className="mt-2 flex items-center gap-2">
            <Button onClick={onUpdate} className="min-h-9 px-3 py-1.5 text-xs">
              <RefreshCw className="h-3.5 w-3.5" />
              Atualizar
            </Button>
            <Button
              variant="ghost"
              onClick={onLater}
              className="min-h-9 px-3 py-1.5 text-xs"
            >
              Depois
            </Button>
          </div>
        </div>

        <button
          type="button"
          onClick={onLater}
          aria-label="Fechar aviso"
          className="-my-2 -mr-2 grid h-11 w-11 shrink-0 place-items-center rounded-lg text-slate-400 transition hover:bg-white/10"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
