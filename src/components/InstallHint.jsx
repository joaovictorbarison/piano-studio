/**
 * Dica para instalar o app no celular.
 *
 * Aparece nas Configurações uma vez, some quando o app já está instalado e
 * fica lembrada se o aluno dispensar. No Android o Chrome oferece o botão
 * nativo; no iOS só existe a instrução do Safari.
 */

import { useEffect, useState } from "react";
import { Download, Share, Smartphone, X } from "lucide-react";

import {
  dismissInstallHint,
  installHintMode,
  isIOSSafari,
  isStandaloneDisplay,
  readInstallHintDismissed,
} from "../lib/installHint.js";
import {
  INSTALL_PROMPT_EVENT,
  consumeInstallPrompt,
  getInstallPrompt,
} from "../lib/installPrompt.js";
import { Button, Card } from "./ui.jsx";

export function InstallHint() {
  const [promptEvent, setPromptEvent] = useState(() => getInstallPrompt());
  const [dismissed, setDismissed] = useState(() => readInstallHintDismissed());

  useEffect(() => {
    const onAvailable = () => setPromptEvent(getInstallPrompt());
    const onInstalled = () => setDismissed(true);

    window.addEventListener(INSTALL_PROMPT_EVENT, onAvailable);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener(INSTALL_PROMPT_EVENT, onAvailable);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  const mode = installHintMode({
    standalone: isStandaloneDisplay(),
    dismissed,
    isIOS: isIOSSafari(),
    canPrompt: Boolean(promptEvent),
  });

  if (mode === "hidden") return null;

  const close = () => {
    dismissInstallHint();
    setDismissed(true);
  };

  const install = async () => {
    await promptEvent?.prompt();
    consumeInstallPrompt();
    setPromptEvent(null);
    close();
  };

  return (
    <Card className="mt-3">
      <div className="flex items-start gap-3">
        <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-sky-500/20 bg-sky-500/10 text-sky-300">
          <Smartphone className="h-5 w-5" />
        </div>
        <div className="min-w-0 flex-1">
          <h2 className="text-sm font-bold text-slate-100">Instalar no celular</h2>

          {mode === "ios" ? (
            <p className="mt-0.5 text-xs leading-relaxed text-slate-400">
              No Safari, toque em <Share className="inline h-3.5 w-3.5 align-[-2px]" />{" "}
              Compartilhar e depois em Adicionar à Tela de Início.
            </p>
          ) : (
            <>
              <p className="mt-0.5 text-xs leading-relaxed text-slate-400">
                Abre em tela cheia e funciona sem internet.
              </p>
              <Button onClick={install} className="mt-3">
                <Download className="h-4 w-4" />
                Instalar app
              </Button>
            </>
          )}
        </div>
        <button
          type="button"
          onClick={close}
          aria-label="Dispensar dica de instalação"
          className="-my-2 -mr-2 grid h-11 w-11 shrink-0 place-items-center rounded-lg text-slate-400 transition hover:bg-white/10"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </Card>
  );
}
