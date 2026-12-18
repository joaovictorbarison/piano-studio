/**
 * Tela de configurações e dados.
 *
 * Nesta fase: editar o nome, exportar/importar backup (F1-19/F1-20) e apagar
 * os dados locais.
 */

import { useRef, useState } from "react";
import {
  ArrowLeft,
  Check,
  Cloud,
  CloudUpload,
  Download,
  Info,
  LogIn,
  LogOut,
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
import { InstallHint } from "../components/InstallHint.jsx";

export function SettingsScreen({
  settings,
  attachmentCount = 0,
  audioTrackCount = 0,
  onSaveName,
  onResetData,
  onNavigate,
  onExportBackup,
  onImportBackup,
  cloud = { status: "sem_conta", email: "", busy: false, error: "" },
  onNuvemEntrar = async () => ({ ok: false, error: "Sem nuvem." }),
  onNuvemCriarConta = async () => ({ ok: false, error: "Sem nuvem." }),
  onNuvemSair = async () => ({ ok: false }),
  onNuvemSincronizar = async () => ({ ok: false, error: "Sem nuvem." }),
  onNuvemTipo = async () => ({ ok: false, error: "Sem nuvem." }),
  onApagarConta = async () => ({ ok: false, error: "Sem nuvem." }),
}) {
  const [name, setName] = useState(settings.userName);
  const [error, setError] = useState("");
  const [importError, setImportError] = useState("");
  const [importing, setImporting] = useState(false);
  const fileInputRef = useRef(null);
  const [nuvemEmail, setNuvemEmail] = useState("");
  const [nuvemSenha, setNuvemSenha] = useState("");
  const [nuvemTipo, setNuvemTipo] = useState("aluno");
  const [contaErro, setContaErro] = useState("");
  const [apagandoConta, setApagandoConta] = useState(false);

  /**
   * A exclusão devolve o motivo da falha; mostrar aqui evita o clique que
   * "não faz nada" quando a nuvem recusa (por exemplo, sem sessão ativa).
   */
  const handleApagarConta = async () => {
    setContaErro("");
    setApagandoConta(true);
    try {
      const resultado = await onApagarConta();
      if (resultado?.ok === false && !resultado.cancelled) {
        setContaErro(resultado.error ?? "Não foi possível apagar a conta.");
      }
    } finally {
      setApagandoConta(false);
    }
  };

  const handleSave = () => {
    const trimmed = name.trim();

    if (!trimmed) {
      setError("O nome não pode ficar vazio.");
      return;
    }

    setError("");
    onSaveName(trimmed);
  };

  const handleExport = () => {
    setImportError("");
    onExportBackup();
  };

  /**
   * Lê o arquivo escolhido e entrega o texto para o App validar.
   *
   * `file.text()` é uma forma moderna de ler o conteúdo sem `FileReader`.
   * Limpamos o valor do input no fim para permitir escolher o mesmo arquivo
   * duas vezes seguidas.
   */
  const handleFileChange = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setImportError("");
    setImporting(true);

    try {
      const text = await file.text();
      const result = await onImportBackup(text);

      if (result?.cancelled) return;
      if (!result?.ok) {
        setImportError(result?.error ?? "Não foi possível importar o arquivo.");
      }
    } catch {
      setImportError("Não foi possível ler o arquivo. Tente novamente.");
    } finally {
      setImporting(false);
    }
  };

  return (
    <div>
      <PageHeader
        eyebrow="Configurações"
        title="Seu perfil e seus dados"
        subtitle="Seu nome, seus dados e a conta na nuvem."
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

      <InstallHint />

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
              Rotinas, sessões e repertório ficam no seu navegador. Se você
              limpar os dados do navegador, eles se perdem — por isso o backup é
              importante.
            </p>

            <div className="mt-3 grid grid-cols-2 gap-2">
              <Button variant="secondary" onClick={handleExport}>
                <Download className="h-4 w-4" />
                Exportar
              </Button>
              <Button
                variant="secondary"
                onClick={() => fileInputRef.current?.click()}
                disabled={importing}
              >
                <Upload className="h-4 w-4" />
                {importing ? "Importando…" : "Importar"}
              </Button>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              onChange={handleFileChange}
              tabIndex={-1}
              aria-label="Escolher arquivo de backup"
              className="sr-only"
            />

            <p className="mt-2 text-[11px] leading-relaxed text-slate-500">
              O backup é um arquivo <code>.json</code> com suas rotinas, sessões,
              repertório e configurações. Importar substitui os dados deste
              aparelho.
            </p>

            {attachmentCount > 0 && (
              <p className="mt-2 rounded-lg border border-amber-500/20 bg-amber-500/10 px-3 py-2 text-[11px] leading-relaxed text-amber-200">
                {attachmentCount === 1
                  ? "1 arquivo anexado não entra no backup JSON."
                  : `${attachmentCount} arquivos anexados não entram no backup JSON.`}{" "}
                Baixe cada arquivo na peça para não perdê-lo.
              </p>
            )}

            {audioTrackCount > 0 && (
              <p className="mt-2 rounded-lg border border-slate-700 bg-slate-800/50 px-3 py-2 text-[11px] leading-relaxed text-slate-300">
                {audioTrackCount === 1
                  ? "Faixas de áudio: 1."
                  : `Faixas de áudio: ${audioTrackCount}.`}{" "}
                O áudio das faixas não entra no backup JSON; ele fica só neste
                aparelho.
              </p>
            )}

            {importError && (
              <p
                className="mt-2 rounded-lg border border-red-500/20 bg-red-500/10 px-3 py-2 text-xs font-medium text-red-200"
                role="alert"
              >
                {importError}
              </p>
            )}
          </div>
        </div>
      </Card>

      <Card className="mt-3">
        <div className="flex items-start gap-3">
          <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-violet-500/20 bg-violet-500/10 text-violet-300">
            <Cloud className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="text-sm font-bold text-slate-100">Nuvem</h2>
            <p className="mt-0.5 text-xs leading-relaxed text-slate-400">
              {cloud.status === "conectado"
                ? `Conectado como ${cloud.email} (${cloud.type === "professor" ? "professor" : "aluno"})`
                : "Dados ou não — veja abaixo."}
            </p>

            {cloud.status === "conectado" ? (
              <div className="mt-3 space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs text-slate-400">Tipo de conta:</span>
                  <div className="flex gap-1 rounded-xl border border-slate-800 bg-slate-900/50 p-1">
                    <Button
                      variant={cloud.type !== "professor" ? "primary" : "ghost"}
                      onClick={() => onNuvemTipo("aluno")}
                      disabled={cloud.busy}
                      className="shrink-0 rounded-lg px-3"
                    >
                      Aluno
                    </Button>
                    <Button
                      variant={cloud.type === "professor" ? "primary" : "ghost"}
                      onClick={() => onNuvemTipo("professor")}
                      disabled={cloud.busy}
                      className="shrink-0 rounded-lg px-3"
                    >
                      Professor
                    </Button>
                  </div>
                </div>
                {cloud.error && (
                  <p className="text-xs font-medium text-red-300" role="alert">
                    {cloud.error}
                  </p>
                )}
                <div className="flex flex-wrap gap-2">
                  <Button
                    variant="secondary"
                    onClick={() => onNuvemSincronizar()}
                    disabled={cloud.busy}
                  >
                    <CloudUpload className="h-4 w-4" />
                    Sincronizar agora
                  </Button>
                  <Button variant="ghost" onClick={() => onNuvemSair()} disabled={cloud.busy}>
                    <LogOut className="h-4 w-4" />
                    Sair
                  </Button>
                  <Button
                    variant="ghost"
                    onClick={() => onNavigate("privacidade")}
                    className="text-xs"
                  >
                    <Shield className="h-4 w-4" />
                    Privacidade e exclusão
                  </Button>
                  <Button
                    variant="danger"
                    onClick={handleApagarConta}
                    disabled={cloud.busy || apagandoConta}
                    className="text-xs"
                  >
                    <Trash2 className="h-4 w-4" />
                    {apagandoConta ? "Apagando…" : "Apagar minha conta"}
                  </Button>
                </div>
                {contaErro ? (
                  <p
                    className="mt-2 rounded-lg border border-red-500/20 bg-red-500/10 px-3 py-2 text-xs font-medium text-red-200"
                    role="alert"
                  >
                    {contaErro}
                  </p>
                ) : null}
              </div>
            ) : (
              <div className="mt-3 grid gap-2">
                <div className="flex flex-col gap-2 sm:flex-row">
                  <input
                    type="email"
                    value={nuvemEmail}
                    onChange={(event) => setNuvemEmail(event.target.value)}
                    placeholder="seu@email.com"
                    aria-label="E-mail para a nuvem"
                    className="min-h-11 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 outline-none transition focus:border-amber-500"
                  />
                  <input
                    type="password"
                    value={nuvemSenha}
                    onChange={(event) => setNuvemSenha(event.target.value)}
                    placeholder="Senha"
                    aria-label="Senha"
                    className="min-h-11 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 outline-none transition focus:border-amber-500"
                  />
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs text-slate-400">Tipo de conta:</span>
                  <div className="flex gap-1 rounded-xl border border-slate-800 bg-slate-900/50 p-1">
                    <Button
                      variant={nuvemTipo !== "professor" ? "primary" : "ghost"}
                      onClick={() => setNuvemTipo("aluno")}
                      className="shrink-0 rounded-lg px-3"
                    >
                      Aluno
                    </Button>
                    <Button
                      variant={nuvemTipo === "professor" ? "primary" : "ghost"}
                      onClick={() => setNuvemTipo("professor")}
                      className="shrink-0 rounded-lg px-3"
                    >
                      Professor
                    </Button>
                  </div>
                </div>
                <p className="text-[11px] text-slate-500">
                  Se você for professor, selecione "Professor" antes de criar a
                  conta. Depois de entrar, você pode alterar o tipo acima.
                </p>
                <div className="flex flex-wrap gap-2">
                  <Button
                    onClick={() => onNuvemEntrar(nuvemEmail, nuvemSenha)}
                    disabled={cloud.busy || !nuvemEmail || !nuvemSenha}
                  >
                    <LogIn className="h-4 w-4 shrink-0 mr-2" />
                    Entrar
                  </Button>
                  <Button
                    variant="secondary"
                    onClick={() =>
                      onNuvemCriarConta(nuvemEmail, nuvemSenha, nuvemTipo)
                    }
                    disabled={cloud.busy || !nuvemEmail || !nuvemSenha}
                  >
                    Criar conta
                  </Button>
                </div>
              </div>
            )}

            {cloud.error && (
              <p className="mt-2 text-xs font-medium text-red-300" role="alert">
                {cloud.error}
              </p>
            )}

            <p className="mt-2 text-[11px] leading-relaxed text-slate-500">
              Os dados são sincronizados com a nuvem e mesclados com os dados
              deste aparelho: cada item é mantido no mais recente. Sem conta
              na nuvem, seus dados permanecem apenas no aparelho.
            </p>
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
              Remove rotinas, sessões, repertório, arquivos anexados e seu nome.
              Essa ação não pode ser desfeita.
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
        className="mt-4 flex min-h-11 w-full items-center justify-between rounded-2xl border border-slate-800 bg-slate-900/50 px-4 py-3 text-left text-xs text-slate-400 transition hover:border-slate-700 hover:text-slate-200"
      >
        <span>Sobre o 12 Notas</span>
        <span className="text-slate-600">›</span>
      </button>

      <button
        type="button"
        onClick={() => onNavigate("privacidade")}
        className="mt-2 flex min-h-11 w-full items-center justify-between rounded-2xl border border-slate-800 bg-slate-900/50 px-4 py-3 text-left text-xs text-slate-400 transition hover:border-slate-700 hover:text-slate-200"
      >
        <span>Privacidade e exclusão de dados</span>
        <span className="text-slate-600">›</span>
      </button>
    </div>
  );
}
