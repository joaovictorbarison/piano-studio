/**
 * Tela de primeiro uso (F1-04).
 *
 * Na primeira abertura, pedimos o nome e criamos uma rotina de exemplo.
 * Quem preferir pode pular: o app continua utilizável com um nome genérico.
 */

import { useState } from "react";
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Clock,
  Music,
  Shield,
  Sparkles,
} from "lucide-react";

import { Button, Card } from "../components/ui.jsx";

export function OnboardingScreen({ initialName = "", onStart, onSkip }) {
  const [name, setName] = useState(initialName);
  const [error, setError] = useState("");

  const handleSubmit = (event) => {
    event.preventDefault();
    const trimmed = name.trim();

    if (!trimmed) {
      setError("Digite seu nome para personalizar o app.");
      return;
    }

    setError("");
    onStart(trimmed);
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-slate-950 px-4 py-10 text-slate-100">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-40 left-1/2 h-96 w-96 -translate-x-1/2 rounded-full bg-amber-500/10 blur-3xl"
      />

      <div className="relative w-full max-w-md">
        <div className="mb-7 flex flex-col items-center text-center">
          <div className="grid h-16 w-16 place-items-center rounded-2xl border border-amber-500/25 bg-amber-500/10 text-amber-300 shadow-lg shadow-amber-950/30">
            <Music className="h-8 w-8" />
          </div>
          <p className="mt-4 text-[11px] font-bold uppercase tracking-[0.3em] text-amber-400/80">
            12 Notas
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight">
            Seu estúdio de piano
          </h1>
          <p className="mt-2 max-w-sm text-sm leading-relaxed text-slate-400">
            Um lugar para organizar o estudo, praticar com foco e enxergar a
            evolução — sem conta e sem internet.
          </p>
        </div>

        <Card className="bg-slate-900/85 p-6 shadow-2xl shadow-black/30 backdrop-blur">
          <form onSubmit={handleSubmit} noValidate>
            <label
              htmlFor="onboarding-name"
              className="block text-[11px] font-bold uppercase tracking-wider text-slate-400"
            >
              Como você quer ser chamado?
            </label>
            <input
              id="onboarding-name"
              type="text"
              value={name}
              onChange={(event) => {
                setName(event.target.value);
                if (error) setError("");
              }}
              placeholder="Ex.: João"
              autoComplete="given-name"
              autoFocus
              className="mt-2 w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-base text-slate-100 outline-none transition placeholder:text-slate-600 focus:border-amber-500 focus:ring-4 focus:ring-amber-500/10"
            />
            {error && (
              <p className="mt-2 text-xs font-medium text-red-300" role="alert">
                {error}
              </p>
            )}

            <Button type="submit" className="mt-4 w-full">
              Começar
              <ArrowRight className="h-4 w-4" />
            </Button>
          </form>

          <button
            type="button"
            onClick={onSkip}
            className="mt-3 min-h-11 w-full rounded-xl px-4 py-2.5 text-sm font-medium text-slate-400 transition hover:bg-slate-800/60 hover:text-slate-200"
          >
            Pular por agora
          </button>

          <div className="mt-5 flex items-start gap-2 rounded-xl border border-slate-800 bg-slate-950/60 px-3 py-2.5 text-[11px] leading-relaxed text-slate-500">
            <Shield className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
            <p>
              Seus dados ficam salvos apenas neste aparelho. Você pode exportar
              um backup em Configurações.
            </p>
          </div>
        </Card>

        <div className="mt-6 grid grid-cols-3 gap-2 text-center">
          {[
            { icon: Clock, label: "Pratique com foco" },
            { icon: CheckCircle2, label: "Registre sessões" },
            { icon: BarChart3, label: "Veja o progresso" },
          ].map(({ icon: Icon, label }) => (
            <div
              key={label}
              className="rounded-xl border border-slate-800/80 bg-slate-900/40 px-2 py-3"
            >
              <Icon className="mx-auto h-4 w-4 text-amber-400/80" />
              <p className="mt-1.5 text-[10px] leading-tight text-slate-500">
                {label}
              </p>
            </div>
          ))}
        </div>

        <p className="mt-5 flex items-center justify-center gap-1.5 text-center text-[10px] text-slate-600">
          <Sparkles className="h-3 w-3" />
          Uma rotina curta será criada para você começar.
        </p>
      </div>
    </div>
  );
}
