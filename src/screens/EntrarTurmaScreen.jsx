/**
 * Tela do aluno: vincular ao professor, ver tarefas, feedback e materiais.
 */
import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, Check, Users, BookOpen, MessageSquare, FileText, Link2, LogOut } from "lucide-react";

import { Badge, Button, Card, PageHeader } from "../components/ui.jsx";
import {
  desvincularProfessor,
  listarAtribuicoesAluno,
  listarFeedbacksAluno,
  listarMateriaisAlunoDireto,
  marcarAtribuicaoConcluida,
  meuProfessor,
  vincularAoProfessor,
} from "../lib/cloudSync.js";

export function EntrarTurmaScreen({ cloud, userName, onBack }) {
  const [codigo, setCodigo] = useState("");
  const [entrando, setEntrando] = useState(false);
  const [erro, setErro] = useState("");
  const [sucesso, setSucesso] = useState("");
  const [professorId, setProfessorId] = useState(null);
  const [carregando, setCarregando] = useState(true);
  const [aba, setAba] = useState("vinculo");

  const [atribuicoes, setAtribuicoes] = useState([]);
  const [feedbacks, setFeedbacks] = useState([]);
  const [materiais, setMateriais] = useState([]);
  const [carregandoDados, setCarregandoDados] = useState(false);

  const carregarVinculo = useCallback(async () => {
    setCarregando(true);
    const r = await meuProfessor();
    if (r.ok) setProfessorId(r.professorId);
    setCarregando(false);
  }, []);

  const carregarDados = useCallback(async () => {
    setCarregandoDados(true);
    const [ra, rf, rm] = await Promise.all([
      listarAtribuicoesAluno(),
      listarFeedbacksAluno(),
      listarMateriaisAlunoDireto(),
    ]);
    if (ra.ok) setAtribuicoes(ra.assignments ?? []);
    if (rf.ok) setFeedbacks(rf.feedbacks ?? []);
    if (rm.ok) setMateriais(rm.materials ?? []);
    setCarregandoDados(false);
  }, []);

  useEffect(() => {
    carregarVinculo();
  }, [carregarVinculo]);

  useEffect(() => {
    if (professorId && (aba === "tarefas" || aba === "feedback" || aba === "materiais")) {
      carregarDados();
    }
  }, [professorId, aba, carregarDados]);

  const handleVincular = useCallback(async () => {
    setErro("");
    setSucesso("");
    setEntrando(true);
    const result = await vincularAoProfessor(codigo);
    if (!result.ok) {
      setErro(result.error);
      setEntrando(false);
      return;
    }
    setSucesso("Vinculado ao professor com sucesso.");
    setCodigo("");
    await carregarVinculo();
    setEntrando(false);
  }, [codigo, carregarVinculo]);

  const handleDesvincular = useCallback(async () => {
    setErro("");
    const result = await desvincularProfessor();
    if (!result.ok) {
      setErro(result.error);
      return;
    }
    setProfessorId(null);
    setAtribuicoes([]);
    setFeedbacks([]);
    setMateriais([]);
  }, []);

  const handleMarcarConcluida = useCallback(async (assignmentId) => {
    setErro("");
    const result = await marcarAtribuicaoConcluida(assignmentId);
    if (!result.ok) {
      setErro(result.error);
      return;
    }
    await carregarDados();
  }, [carregarDados]);

  return (
    <div>
      <PageHeader
        eyebrow="Professor"
        title="Meu professor"
        subtitle="Vincule-se a um professor com o código recebido."
        action={
          <Button variant="ghost" onClick={onBack} className="shrink-0">
            <ArrowLeft className="h-4 w-4" />
            Voltar
          </Button>
        }
      />

      {erro && (
        <p className="mb-4 rounded-xl border border-red-500/20 bg-red-500/10 px-3 py-2 text-xs font-medium text-red-200" role="alert">
          {erro}
        </p>
      )}
      {sucesso && (
        <p className="mb-4 rounded-xl border border-emerald-500/20 bg-emerald-500/10 px-3 py-2 text-xs font-medium text-emerald-200">
          {sucesso}
        </p>
      )}

      {/* Abas */}
      <div className="mb-4 flex flex-wrap gap-1 rounded-xl border border-slate-800 bg-slate-900/50 p-1">
        {[
          { id: "vinculo", label: "Vínculo", icon: Users },
          { id: "tarefas", label: "Tarefas", icon: BookOpen },
          { id: "feedback", label: "Feedback", icon: MessageSquare },
          { id: "materiais", label: "Materiais", icon: FileText },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setAba(tab.id)}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium transition ${
              aba === tab.id ? "bg-amber-500/20 text-amber-300" : "text-slate-400 hover:text-slate-200"
            }`}
          >
            <tab.icon className="h-3.5 w-3.5" />
            {tab.label}
          </button>
        ))}
      </div>

      {carregando ? (
        <p className="text-xs text-slate-500">Carregando…</p>
      ) : (
        <>
          {aba === "vinculo" && (
            <>
              {!professorId ? (
                <Card className="mb-4">
                  <h2 className="text-sm font-bold text-slate-100">Vincular ao professor</h2>
                  <p className="mt-0.5 text-xs text-slate-500">Digite o código recebido do seu professor.</p>
                  <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                    <input
                      type="text"
                      value={codigo}
                      onChange={(e) => setCodigo(e.target.value.toUpperCase())}
                      placeholder="Ex.: ABC123"
                      aria-label="Código de convite"
                      maxLength={6}
                      className="min-h-11 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 outline-none transition focus:border-amber-500"
                    />
                    <Button onClick={handleVincular} disabled={entrando || !codigo.trim()} className="shrink-0">
                      <Check className="h-4 w-4" />
                      {entrando ? "Vinculando…" : "Vincular"}
                    </Button>
                  </div>
                </Card>
              ) : (
                <Card className="mb-4">
                  <p className="text-sm text-slate-200">Você está vinculado a um professor.</p>
                  <Button variant="ghost" onClick={handleDesvincular} className="mt-3 shrink-0 text-red-300">
                    <LogOut className="h-4 w-4" />
                    Desvincular
                  </Button>
                </Card>
              )}
            </>
          )}

          {aba === "tarefas" && (
            <div className="space-y-3">
              {!professorId ? (
                <Card className="text-center">
                  <p className="text-sm text-slate-400">Vincule-se a um professor para ver tarefas.</p>
                </Card>
              ) : carregandoDados ? (
                <p className="text-xs text-slate-500">Carregando…</p>
              ) : atribuicoes.length === 0 ? (
                <Card className="text-center">
                  <p className="text-sm text-slate-400">Nenhuma tarefa atribuída ainda.</p>
                </Card>
              ) : (
                atribuicoes.map((a) => (
                  <Card key={a.id}>
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <h3 className="text-sm font-bold text-slate-100">{a.title}</h3>
                        <p className="mt-0.5 text-xs text-slate-500">
                          {a.completed_at ? "Concluída" : "Pendente"}
                        </p>
                      </div>
                      {!a.completed_at && (
                        <Button variant="secondary" onClick={() => handleMarcarConcluida(a.id)} className="shrink-0">
                          <Check className="h-4 w-4" />
                          Marcar concluída
                        </Button>
                      )}
                    </div>
                    {a.routine_snapshot && (
                      <details className="mt-3">
                        <summary className="cursor-pointer text-xs text-amber-300">Ver rotina</summary>
                        <ul className="mt-2 space-y-1 text-xs text-slate-300">
                          {(a.routine_snapshot?.items ?? []).map((it, i) => (
                            <li key={i}>• {it.name || it.exerciseId || "Item"} {it.minutes ? `(${it.minutes} min)` : ""}</li>
                          ))}
                        </ul>
                      </details>
                    )}
                  </Card>
                ))
              )}
            </div>
          )}

          {aba === "feedback" && (
            <div className="space-y-3">
              {!professorId ? (
                <Card className="text-center">
                  <p className="text-sm text-slate-400">Vincule-se a um professor para ver feedback.</p>
                </Card>
              ) : carregandoDados ? (
                <p className="text-xs text-slate-500">Carregando…</p>
              ) : feedbacks.length === 0 ? (
                <Card className="text-center">
                  <p className="text-sm text-slate-400">Nenhum feedback do professor ainda.</p>
                </Card>
              ) : (
                feedbacks.map((f) => (
                  <Card key={f.id}>
                    <p className="text-sm text-slate-200">{f.comment}</p>
                    <p className="mt-1 text-[11px] text-slate-500">
                      {new Date(f.created_at).toLocaleDateString("pt-BR")}
                    </p>
                  </Card>
                ))
              )}
            </div>
          )}

          {aba === "materiais" && (
            <div className="space-y-3">
              {!professorId ? (
                <Card className="text-center">
                  <p className="text-sm text-slate-400">Vincule-se a um professor para ver materiais.</p>
                </Card>
              ) : carregandoDados ? (
                <p className="text-xs text-slate-500">Carregando…</p>
              ) : materiais.length === 0 ? (
                <Card className="text-center">
                  <p className="text-sm text-slate-400">Nenhum material ainda.</p>
                </Card>
              ) : (
                materiais.map((m) => (
                  <Card key={m.id}>
                    <p className="text-sm font-medium text-slate-200">{m.title}</p>
                    {m.description && <p className="mt-0.5 text-xs text-slate-400">{m.description}</p>}
                    {m.url && (
                      <a href={m.url} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex items-center gap-1 text-xs text-amber-300 hover:underline">
                        <Link2 className="h-3.5 w-3.5" /> Abrir link
                      </a>
                    )}
                  </Card>
                ))
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}