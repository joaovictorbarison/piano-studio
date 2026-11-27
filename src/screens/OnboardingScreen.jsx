/**
 * Tela de primeiro uso (F1-04).
 *
 * Duas trilhas: continuar com nome local/offline ou entrar na nuvem para
 * recuperar rotinas, sessões e vínculo com a escola. As duas usam o que já
 * existe no App; aqui só escolhemos o caminho e mostramos o formulário.
 */

import { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Clock,
  Cloud,
  LogIn,
  Music,
  Shield,
  Sparkles,
} from "lucide-react";

import { Button, Card } from "../components/ui.jsx";
import { nomeOnboardingLocal } from "../lib/onboardingNuvem.js";

export function OnboardingScreen({
  initialName = "",
  cloud = { status: "sem_conta", busy: false, error: "" },
  modoInicial = "local",
  onStart,
  onNuvemEntrar,
  onNuvemCriarConta,
  onLimparErroNuvem = () => {},
}) {
  const [modo, setModo] = useState(modoInicial === "nuvem" ? "nuvem" : "local");
  const [nome, setNome] = useState(initialName);
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [tipo, setTipo] = useState("aluno");

  const naNuvem = modo === "nuvem";
  const podeEnviarNuvem = Boolean(email.trim() && senha && !cloud.busy);

  const handleSubmit = (event) => {
    event.preventDefault();
    onStart(nomeOnboardingLocal(nome));
  };

  const abrirNuvem = () => {
    onLimparErroNuvem();
    setModo("nuvem");
  };

  const voltarLocal = () => {
    onLimparErroNuvem();
    setModo("local");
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
          {naNuvem ? (
            <div>
              <h2 className="text-sm font-bold text-slate-100">
                Entrar na nuvem
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-400">
                Use sua conta para trazer rotinas, sessões e sua escola.
              </p>

              <div className="mt-4 grid gap-2">
                <input
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="seu@email.com"
                  aria-label="E-mail para a nuvem"
                  className="min-h-11 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 outline-none transition placeholder:text-slate-600 focus:border-amber-500 focus:ring-4 focus:ring-amber-500/10"
                />
                <input
                  type="password"
                  value={senha}
                  onChange={(event) => setSenha(event.target.value)}
                  placeholder="Senha"
                  aria-label="Senha"
                  className="min-h-11 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 outline-none transition placeholder:text-slate-600 focus:border-amber-500 focus:ring-4 focus:ring-amber-500/10"
                />
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-2">
                <span className="text-xs text-slate-400">Tipo de conta:</span>
                <div className="flex gap-1 rounded-xl border border-slate-800 bg-slate-950/60 p-1">
                  <Button
                    variant={tipo !== "professor" ? "primary" : "ghost"}
                    onClick={() => setTipo("aluno")}
                    className="shrink-0 rounded-lg px-3"
                  >
                    Aluno
                  </Button>
                  <Button
                    variant={tipo === "professor" ? "primary" : "ghost"}
                    onClick={() => setTipo("professor")}
                    className="shrink-0 rounded-lg px-3"
                  >
                    Professor
                  </Button>
                </div>
              </div>

              {cloud.error && (
                <p
                  className="mt-3 text-xs font-medium text-red-300"
                  role="alert"
                >
                  {cloud.error}
                </p>
              )}

              <div className="mt-4 flex flex-wrap gap-2">
                <Button
                  onClick={() => onNuvemEntrar(email.trim(), senha)}
                  disabled={!podeEnviarNuvem}
                  className="flex-1"
                >
                  <LogIn className="h-4 w-4 shrink-0" />
                  Entrar
                </Button>
                <Button
                  variant="secondary"
                  onClick={() => onNuvemCriarConta(email.trim(), senha, tipo)}
                  disabled={!podeEnviarNuvem}
                  className="flex-1"
                >
                  Criar conta
                </Button>
              </div>

              <button
                type="button"
                onClick={voltarLocal}
                className="mt-3 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium text-slate-400 transition hover:bg-slate-800/60 hover:text-slate-200"
              >
                <ArrowLeft className="h-4 w-4" />
                Voltar
              </button>
            </div>
          ) : (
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
                value={nome}
                onChange={(event) => setNome(event.target.value)}
                placeholder="Ex.: João"
                autoComplete="given-name"
                autoFocus
                className="mt-2 w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-base text-slate-100 outline-none transition placeholder:text-slate-600 focus:border-amber-500 focus:ring-4 focus:ring-amber-500/10"
              />

              <Button type="submit" className="mt-4 w-full">
                Continuar sem nuvem
                <ArrowRight className="h-4 w-4" />
              </Button>

              <button
                type="button"
                onClick={abrirNuvem}
                className="mt-3 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium text-slate-300 transition hover:bg-slate-800/60 hover:text-slate-100"
              >
                <Cloud className="h-4 w-4 text-amber-300" />
                Entrar na nuvem
              </button>
            </form>
          )}

          <div className="mt-5 flex items-start gap-2 rounded-xl border border-slate-800 bg-slate-950/60 px-3 py-2.5 text-[11px] leading-relaxed text-slate-500">
            <Shield className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
            <p>
              {naNuvem
                ? "Seus dados são mesclados com a nuvem: o mais recente prevalece."
                : "Seus dados ficam salvos neste aparelho. Você pode entrar na nuvem depois em Configurações."}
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
          {naNuvem
            ? "Seus dados da nuvem vêm para este aparelho."
            : "Uma rotina curta será criada para você começar."}
        </p>
      </div>
    </div>
  );
}
