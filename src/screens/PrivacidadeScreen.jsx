/**
 * Privacidade e LGPD em linguagem simples.
 *
 * Explica o que fica no aparelho, o que vai para a nuvem, quem vê o feed da
 * comunidade e como o usuário pede a exclusão da conta.
 */
import { useState } from "react";
import { ArrowLeft, Database, Eye, FileText, Shield, Trash2 } from "lucide-react";

import { Button, Card, PageHeader } from "../components/ui.jsx";

export function PrivacidadeScreen({ onNavigate, onExcluirConta }) {
  const [excluindo, setExcluindo] = useState(false);
  const [erro, setErro] = useState("");

  const handleExcluir = async () => {
    setErro("");
    if (!onExcluirConta) {
      setErro("A exclusão não está disponível neste aparelho.");
      return;
    }
    setExcluindo(true);
    const resultado = await onExcluirConta();
    setExcluindo(false);
    if (!resultado?.ok) {
      setErro(resultado?.error ?? "Não foi possível apagar a conta.");
    }
  };

  return (
    <div>
      <PageHeader
        eyebrow="Privacidade"
        title="Seus dados"
        subtitle="O que o 12 Notas guarda e o que você pode fazer com isso."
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
          <Database className="mt-0.5 h-5 w-5 shrink-0 text-amber-300" />
          <div>
            <h2 className="text-sm font-bold text-slate-100">O que é guardado</h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-400">
              Rotinas, sessões de prática, peças e configurações ficam neste
              aparelho. Se você entrar com uma conta, esse mesmo conteúdo é
              enviado para a nuvem (Supabase) para backup e sincronização entre
              aparelhos.
            </p>
            <p className="mt-2 text-xs leading-relaxed text-slate-400">
              Na comunidade, são guardados o texto que você publica, seus
              comentários, curtidas e as notificações que você recebe. Anexos de
              arquivos enviados ficam no armazenamento do Supabase.
            </p>
            <p className="mt-2 text-xs leading-relaxed text-slate-400">
              Ao publicar um vídeo, o app guarda apenas o link; o arquivo
              continua no YouTube ou Instagram do aluno. Ao assistir, essas
              plataformas recebem a visitação e podem usar cookies próprios. O
              app não recebe nem guarda o conteúdo retornado pelo Instagram.
            </p>
          </div>
        </div>
      </Card>

      <Card className="mt-3">
        <div className="flex items-start gap-3">
          <Eye className="mt-0.5 h-5 w-5 shrink-0 text-emerald-300" />
          <div>
            <h2 className="text-sm font-bold text-slate-100">Quem pode ver</h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-400">
              A comunidade é fechada: só o professor vinculado e os alunos
              vinculados a ele veem as publicações. O professor pode remover
              posts e comentários dessa comunidade. Seus dados de prática não
              são usados para anúncios, ranking público ou venda a terceiros.
            </p>
          </div>
        </div>
      </Card>

      <Card className="mt-3">
        <div className="flex items-start gap-3">
          <FileText className="mt-0.5 h-5 w-5 shrink-0 text-violet-300" />
          <div>
            <h2 className="text-sm font-bold text-slate-100">Por quanto tempo</h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-400">
              Seus dados permanecem enquanto você usar o app. Ao apagar a conta,
              perfil, backup, vínculos, publicações, comentários, curtidas e
              notificações são removidos da nuvem. Dados guardados somente neste
              aparelho continuam até você usar “Apagar dados deste aparelho” em
              Configurações.
            </p>
          </div>
        </div>
      </Card>

      <Card className="mt-3">
        <div className="flex items-start gap-3">
          <Shield className="mt-0.5 h-5 w-5 shrink-0 text-sky-300" />
          <div>
            <h2 className="text-sm font-bold text-slate-100">Seus direitos</h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-400">
              Você pode pedir uma cópia dos seus dados, corrigir informações e
              solicitar a exclusão. Para dúvidas, fale com o seu professor ou
              com a pessoa responsável pelo app. Menores de idade precisam de
              autorização de um responsável antes de usar a nuvem.
            </p>
          </div>
        </div>
      </Card>

      <Card className="mt-3 border-red-500/20 bg-red-500/5">
        <div className="flex items-start gap-3">
          <Trash2 className="mt-0.5 h-5 w-5 shrink-0 text-red-300" />
          <div className="min-w-0 flex-1">
            <h2 className="text-sm font-bold text-slate-100">Apagar minha conta</h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-400">
              Remove os dados da sua conta na nuvem e encerra a sessão. Esta
              ação não pode ser desfeita. Para apagar apenas o que está neste
              aparelho, use Configurações.
            </p>
            <Button
              variant="danger"
              onClick={handleExcluir}
              disabled={excluindo}
              className="mt-3 shrink-0"
            >
              <Trash2 className="h-4 w-4" />
              {excluindo ? "Apagando…" : "Apagar minha conta"}
            </Button>
            {erro ? (
              <p
                className="mt-2 rounded-lg border border-red-500/20 bg-red-500/10 px-3 py-2 text-xs font-medium text-red-200"
                role="alert"
              >
                {erro}
              </p>
            ) : null}
          </div>
        </div>
      </Card>
    </div>
  );
}
