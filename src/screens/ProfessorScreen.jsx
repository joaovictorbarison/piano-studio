/**
 * Tela do professor (modelo direto: aluno liga-se ao professor, sem turma).
 */
import { useCallback, useEffect, useState } from "react";
import {
  ArrowLeft,
  Check,
  Copy,
  Plus,
  Users,
  BookOpen,
  MessageSquare,
  FileText,
  Link2,
  Trash2,
  Send,
  LogOut,
  Music,
} from "lucide-react";

import { AudioTrackForm } from "../components/AudioTrackForm.jsx";
import { Badge, Button, Card, PageHeader } from "../components/ui.jsx";
import { PIECE_CATALOG, normalizePieceSearch } from "../data/pieceCatalog.js";
import { listarMinhasCuradorias } from "../lib/curation.js";
import { listarMinhasFaixas, removerFaixaCompartilhada } from "../lib/backingTracksCloud.js";
import {
  atribuirRotinaDireto,
  buscarProgressoAluno,
  criarMaterialDireto,
  enviarFeedbackDireto,
  gerarConviteProfessor,
  listarAlunosDoProfessor,
  listarAtribuicoesProfessorDireto,
  listarConvitesProfessor,
  listarFeedbacksProfessorDireto,
  listarMateriaisProfessorDireto,
  removerAlunoDoProfessor,
  removerAtribuicao,
  removerMaterial,
} from "../lib/cloudSync.js";

export function ProfessorScreen({
  cloud,
  state,
  onBack,
  onOpenCuration,
  sharedTracks = [],
  onAddSharedTrack,
  onRemoveSharedTrack,
}) {
  const [alunos, setAlunos] = useState([]);
  const [convites, setConvites] = useState([]);
  const [atribuicoes, setAtribuicoes] = useState([]);
  const [feedbacks, setFeedbacks] = useState([]);
  const [materiais, setMateriais] = useState([]);
  const [curadorias, setCuradorias] = useState([]);
  const [buscaCuradoria, setBuscaCuradoria] = useState("");
  const [showFaixaForm, setShowFaixaForm] = useState(false);
  const [sharedFaixas, setSharedFaixas] = useState([]);
  const [progressoPorAluno, setProgressoPorAluno] = useState({});

  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");
  const [aba, setAba] = useState("alunos");
  const [codigoCopiado, setCodigoCopiado] = useState(null);

  // Atribuir
  const [rotinaSelecionadaId, setRotinaSelecionadaId] = useState("");
  const [alunoSelecionadoId, setAlunoSelecionadoId] = useState("");
  const [atribuindo, setAtribuindo] = useState(false);

  // Feedback
  const [feedbackAlunoId, setFeedbackAlunoId] = useState("");
  const [feedbackSessaoId, setFeedbackSessaoId] = useState("");
  const [feedbackTexto, setFeedbackTexto] = useState("");
  const [enviandoFeedback, setEnviandoFeedback] = useState(false);

  // Material
  const [materialTitulo, setMaterialTitulo] = useState("");
  const [materialDesc, setMaterialDesc] = useState("");
  const [materialUrl, setMaterialUrl] = useState("");
  const [materialAlunoId, setMaterialAlunoId] = useState("");
  const [criandoMaterial, setCriandoMaterial] = useState(false);

  const rotinas = state?.routines ?? [];

  const carregar = useCallback(async () => {
    setCarregando(true);
    setErro("");
    const [ra, rc, rattr, rfb, rmat, rcur, rfx] = await Promise.all([
      listarAlunosDoProfessor(),
      listarConvitesProfessor(),
      listarAtribuicoesProfessorDireto(),
      listarFeedbacksProfessorDireto(),
      listarMateriaisProfessorDireto(),
      listarMinhasCuradorias(),
      listarMinhasFaixas(),
    ]);
    if (ra.ok) setAlunos(ra.members ?? []);
    if (rc.ok) setConvites(rc.invites ?? []);
    if (rattr.ok) setAtribuicoes(rattr.assignments ?? []);
    if (rfb.ok) setFeedbacks(rfb.feedbacks ?? []);
    if (rmat.ok) setMateriais(rmat.materials ?? []);
    if (rcur.ok) setCuradorias(rcur.curations ?? []);
    if (rfx.ok) setSharedFaixas(rfx.tracks ?? []);
    setCarregando(false);
  }, []);

  useEffect(() => {
    carregar();
  }, [carregar]);

  const handleGerarConvite = useCallback(async () => {
    setErro("");
    const result = await gerarConviteProfessor();
    if (!result.ok) {
      setErro(result.error);
      return;
    }
    const r = await listarConvitesProfessor();
    if (r.ok) setConvites(r.invites ?? []);
  }, []);

  const handleRemoverAluno = useCallback(async (studentId) => {
    setErro("");
    const result = await removerAlunoDoProfessor(studentId);
    if (!result.ok) {
      setErro(result.error);
      return;
    }
    await carregar();
  }, [carregar]);

  const handleVerProgresso = useCallback(async (userId) => {
    const result = await buscarProgressoAluno(userId);
    if (!result.ok) {
      setErro(result.error);
      return;
    }
    setProgressoPorAluno((prev) => ({ ...prev, [userId]: result.data }));
  }, []);

  const handleCopiarCodigo = useCallback((code) => {
    navigator.clipboard?.writeText(code).catch(() => {});
    setCodigoCopiado(code);
    setTimeout(() => setCodigoCopiado(null), 1500);
  }, []);

  const handleAtribuir = useCallback(async () => {
    if (!rotinaSelecionadaId || !alunoSelecionadoId) return;
    const rotina = rotinas.find((r) => r.id === rotinaSelecionadaId);
    if (!rotina) return;
    setAtribuindo(true);
    setErro("");
    const result = await atribuirRotinaDireto(alunoSelecionadoId, rotina);
    if (!result.ok) {
      setErro(result.error);
      setAtribuindo(false);
      return;
    }
    setRotinaSelecionadaId("");
    setAlunoSelecionadoId("");
    await carregar();
    setAtribuindo(false);
  }, [rotinaSelecionadaId, alunoSelecionadoId, rotinas, carregar]);

  const handleEnviarFeedback = useCallback(async () => {
    if (!feedbackAlunoId || !feedbackTexto.trim()) return;
    setEnviandoFeedback(true);
    setErro("");
    const result = await enviarFeedbackDireto(feedbackAlunoId, feedbackSessaoId, feedbackTexto);
    if (!result.ok) {
      setErro(result.error);
      setEnviandoFeedback(false);
      return;
    }
    setFeedbackTexto("");
    setFeedbackSessaoId("");
    await carregar();
    setEnviandoFeedback(false);
  }, [feedbackAlunoId, feedbackSessaoId, feedbackTexto, carregar]);

  const handleCriarMaterial = useCallback(async () => {
    if (!materialTitulo.trim()) return;
    setCriandoMaterial(true);
    setErro("");
    const result = await criarMaterialDireto(
      materialAlunoId || null,
      materialTitulo,
      materialDesc || null,
      materialUrl || null,
      null,
    );
    if (!result.ok) {
      setErro(result.error);
      setCriandoMaterial(false);
      return;
    }
    setMaterialTitulo("");
    setMaterialDesc("");
    setMaterialUrl("");
    setMaterialAlunoId("");
    await carregar();
    setCriandoMaterial(false);
  }, [materialTitulo, materialDesc, materialUrl, materialAlunoId, carregar]);

  const handleRemoverMaterial = useCallback(async (id) => {
    setErro("");
    const result = await removerMaterial(id);
    if (!result.ok) {
      setErro(result.error);
      return;
    }
    await carregar();
  }, [carregar]);

  const handleRemoverAtribuicao = useCallback(async (id) => {
    setErro("");
    const result = await removerAtribuicao(id);
    if (!result.ok) {
      setErro(result.error);
      return;
    }
    await carregar();
  }, [carregar]);

  const nomeAluno = (id) => alunos.find((a) => a.user_id === id)?.display_name || id?.slice(0, 8) || "Aluno";

  return (
    <div>
      <PageHeader
        eyebrow="Professor"
        title="Meus alunos"
        subtitle="Gerencie alunos, tarefas, feedback e materiais."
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

      {/* Abas */}
      <div className="mb-4 flex flex-wrap gap-1 rounded-xl border border-slate-800 bg-slate-900/50 p-1">
        {[
          { id: "alunos", label: "Alunos", icon: Users },
          { id: "convites", label: "Convites", icon: Plus },
          { id: "atribuicoes", label: "Tarefas", icon: BookOpen },
          { id: "feedback", label: "Feedback", icon: MessageSquare },
          { id: "materiais", label: "Materiais", icon: FileText },
          { id: "curadoria", label: "Curadoria", icon: Music },
          { id: "faixas", label: "Faixas", icon: Music },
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
          {aba === "alunos" && (
            <Card>
              <h2 className="text-sm font-bold text-slate-100">Alunos vinculados ({alunos.length})</h2>
              {alunos.length === 0 ? (
                <p className="mt-2 text-xs text-slate-500">Nenhum aluno ainda. Gere um convite na aba "Convites".</p>
              ) : (
                <ul className="mt-3 space-y-2">
                  {alunos.map((aluno) => {
                    const progresso = progressoPorAluno[aluno.user_id];
                    return (
                      <li key={aluno.user_id} className="rounded-xl border border-slate-800 bg-slate-950/40 px-3 py-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-medium text-slate-200">
                            {aluno.display_name || "Aluno"}
                          </span>
                          <div className="flex gap-1">
                            <Button variant="ghost" onClick={() => handleVerProgresso(aluno.user_id)} className="shrink-0">
                              {progresso ? "Atualizar" : "Ver progresso"}
                            </Button>
                            <Button variant="ghost" onClick={() => handleRemoverAluno(aluno.user_id)} className="shrink-0 text-red-300">
                              <LogOut className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                        <p className="mt-0.5 text-[11px] text-slate-500">
                          Vinculado em {new Date(aluno.joined_at).toLocaleDateString("pt-BR")}
                        </p>
                        {progresso && (
                          <p className="mt-1 text-[11px] text-slate-400">
                            Rotinas: {progresso.routines?.length ?? 0} · Sessões: {progresso.sessions?.length ?? 0} · XP: {progresso.quiz?.xp ?? 0}
                          </p>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </Card>
          )}

          {aba === "convites" && (
            <Card>
              <h2 className="text-sm font-bold text-slate-100">Convites</h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Gere um código e compartilhe com o aluno. Ele digita o código no app para se vincular a você.
              </p>
              <div className="mt-3">
                <Button variant="secondary" onClick={handleGerarConvite} className="shrink-0">
                  <Plus className="h-4 w-4" />
                  Novo convite
                </Button>
              </div>
              {convites.length > 0 && (
                <div className="mt-3 space-y-1">
                  {convites.map((inv) => (
                    <div key={inv.code} className="flex items-center justify-between gap-2 rounded-lg border border-slate-800 bg-slate-950/40 px-3 py-2">
                      <code className="text-sm font-bold tracking-widest text-amber-300">{inv.code}</code>
                      <span className="text-[11px] text-slate-500">{inv.uses ?? 0} uso(s)</span>
                      <Button variant="ghost" onClick={() => handleCopiarCodigo(inv.code)} className="shrink-0">
                        {codigoCopiado === inv.code ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          )}

          {aba === "atribuicoes" && (
            <div className="space-y-3">
              <Card>
                <h2 className="text-sm font-bold text-slate-100">Atribuir rotina</h2>
                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  <select
                    value={rotinaSelecionadaId}
                    onChange={(e) => setRotinaSelecionadaId(e.target.value)}
                    aria-label="Rotina"
                    className="min-h-11 rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 outline-none"
                  >
                    <option value="">Selecione a rotina</option>
                    {rotinas.map((r) => (
                      <option key={r.id} value={r.id}>{r.title || "Rotina"}</option>
                    ))}
                  </select>
                  <select
                    value={alunoSelecionadoId}
                    onChange={(e) => setAlunoSelecionadoId(e.target.value)}
                    aria-label="Aluno"
                    className="min-h-11 rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 outline-none"
                  >
                    <option value="">Selecione o aluno</option>
                    {alunos.map((a) => (
                      <option key={a.user_id} value={a.user_id}>{a.display_name || "Aluno"}</option>
                    ))}
                  </select>
                </div>
                <Button
                  onClick={handleAtribuir}
                  disabled={atribuindo || !rotinaSelecionadaId || !alunoSelecionadoId}
                  className="mt-3 shrink-0"
                >
                  <Send className="h-4 w-4" />
                  {atribuindo ? "Enviando…" : "Atribuir"}
                </Button>
              </Card>

              <Card>
                <h2 className="text-sm font-bold text-slate-100">Tarefas atribuídas ({atribuicoes.length})</h2>
                {atribuicoes.length === 0 ? (
                  <p className="mt-2 text-xs text-slate-500">Nenhuma tarefa atribuída ainda.</p>
                ) : (
                  <ul className="mt-3 space-y-2">
                    {atribuicoes.map((a) => (
                      <li key={a.id} className="flex items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-950/40 px-3 py-2">
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium text-slate-200">{a.title}</p>
                          <p className="text-[11px] text-slate-500">
                            Aluno: {nomeAluno(a.student_id)} · {a.completed_at ? "Concluída" : "Pendente"}
                          </p>
                        </div>
                        <Button variant="ghost" onClick={() => handleRemoverAtribuicao(a.id)} className="shrink-0 text-red-300">
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </li>
                    ))}
                  </ul>
                )}
              </Card>
            </div>
          )}

          {aba === "feedback" && (
            <div className="space-y-3">
              <Card>
                <h2 className="text-sm font-bold text-slate-100">Enviar feedback</h2>
                <div className="mt-3 grid gap-2">
                  <select
                    value={feedbackAlunoId}
                    onChange={(e) => setFeedbackAlunoId(e.target.value)}
                    aria-label="Aluno"
                    className="min-h-11 rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 outline-none"
                  >
                    <option value="">Selecione o aluno</option>
                    {alunos.map((a) => (
                      <option key={a.user_id} value={a.user_id}>{a.display_name || "Aluno"}</option>
                    ))}
                  </select>
                  <input
                    type="text"
                    value={feedbackSessaoId}
                    onChange={(e) => setFeedbackSessaoId(e.target.value)}
                    placeholder="ID da sessão (opcional)"
                    aria-label="ID da sessão"
                    className="min-h-11 rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 outline-none"
                  />
                  <textarea
                    value={feedbackTexto}
                    onChange={(e) => setFeedbackTexto(e.target.value)}
                    placeholder="Comentário para o aluno…"
                    aria-label="Comentário"
                    rows={3}
                    className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 outline-none"
                  />
                  <Button
                    onClick={handleEnviarFeedback}
                    disabled={enviandoFeedback || !feedbackAlunoId || !feedbackTexto.trim()}
                    className="shrink-0"
                  >
                    <Send className="h-4 w-4" />
                    {enviandoFeedback ? "Enviando…" : "Enviar"}
                  </Button>
                </div>
              </Card>

              <Card>
                <h2 className="text-sm font-bold text-slate-100">Feedbacks enviados ({feedbacks.length})</h2>
                {feedbacks.length === 0 ? (
                  <p className="mt-2 text-xs text-slate-500">Nenhum feedback enviado ainda.</p>
                ) : (
                  <ul className="mt-3 space-y-2">
                    {feedbacks.map((f) => (
                      <li key={f.id} className="rounded-xl border border-slate-800 bg-slate-950/40 px-3 py-2">
                        <p className="text-sm text-slate-200">{f.comment}</p>
                        <p className="mt-0.5 text-[11px] text-slate-500">
                          Aluno: {nomeAluno(f.student_id)} · {new Date(f.created_at).toLocaleDateString("pt-BR")}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </Card>
            </div>
          )}

          {aba === "materiais" && (
            <div className="space-y-3">
              <Card>
                <h2 className="text-sm font-bold text-slate-100">Adicionar material</h2>
                <div className="mt-3 grid gap-2">
                  <input
                    type="text"
                    value={materialTitulo}
                    onChange={(e) => setMaterialTitulo(e.target.value)}
                    placeholder="Título"
                    aria-label="Título do material"
                    className="min-h-11 rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 outline-none"
                  />
                  <textarea
                    value={materialDesc}
                    onChange={(e) => setMaterialDesc(e.target.value)}
                    placeholder="Descrição (opcional)"
                    aria-label="Descrição"
                    rows={2}
                    className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 outline-none"
                  />
                  <input
                    type="url"
                    value={materialUrl}
                    onChange={(e) => setMaterialUrl(e.target.value)}
                    placeholder="Link (opcional)"
                    aria-label="Link"
                    className="min-h-11 rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 outline-none"
                  />
                  <select
                    value={materialAlunoId}
                    onChange={(e) => setMaterialAlunoId(e.target.value)}
                    aria-label="Destinatário"
                    className="min-h-11 rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 outline-none"
                  >
                    <option value="">Todos os alunos</option>
                    {alunos.map((a) => (
                      <option key={a.user_id} value={a.user_id}>{a.display_name || "Aluno"}</option>
                    ))}
                  </select>
                  <Button
                    onClick={handleCriarMaterial}
                    disabled={criandoMaterial || !materialTitulo.trim()}
                    className="shrink-0"
                  >
                    <Plus className="h-4 w-4" />
                    {criandoMaterial ? "Criando…" : "Adicionar"}
                  </Button>
                </div>
              </Card>

              <Card>
                <h2 className="text-sm font-bold text-slate-100">Materiais ({materiais.length})</h2>
                {materiais.length === 0 ? (
                  <p className="mt-2 text-xs text-slate-500">Nenhum material ainda.</p>
                ) : (
                  <ul className="mt-3 space-y-2">
                    {materiais.map((m) => (
                      <li key={m.id} className="flex items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-950/40 px-3 py-2">
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium text-slate-200">{m.title}</p>
                          {m.description && <p className="text-[11px] text-slate-400">{m.description}</p>}
                          {m.url && (
                            <a href={m.url} target="_blank" rel="noopener noreferrer" className="mt-1 inline-flex items-center gap-1 text-[11px] text-amber-300 hover:underline">
                              <Link2 className="h-3 w-3" /> Abrir link
                            </a>
                          )}
                          <p className="mt-0.5 text-[10px] text-slate-600">
                            {m.student_id ? `Para: ${nomeAluno(m.student_id)}` : "Para todos"}
                          </p>
                        </div>
                        <Button variant="ghost" onClick={() => handleRemoverMaterial(m.id)} className="shrink-0 text-red-300">
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </li>
                    ))}
                  </ul>
                )}
              </Card>
            </div>
          )}

          {aba === "curadoria" && (
            <div className="space-y-3">
              <Card>
                <h2 className="text-sm font-bold text-slate-100">
                  Curadoria das peças ({curadorias.length} com alterações)
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Edite o texto, os vídeos e as partituras que os alunos veem em
                  cada peça do catálogo.
                </p>
                <input
                  type="search"
                  value={buscaCuradoria}
                  onChange={(e) => setBuscaCuradoria(e.target.value)}
                  placeholder="Buscar peça…"
                  aria-label="Buscar peça"
                  className="mt-3 min-h-11 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 outline-none"
                />
              </Card>

              <Card>
                {PIECE_CATALOG.filter((piece) =>
                  normalizePieceSearch(
                    `${piece.title ?? ""} ${piece.composer ?? ""}`,
                  ).includes(normalizePieceSearch(buscaCuradoria)),
                ).length === 0 ? (
                  <p className="text-xs text-slate-500">Nenhuma peça encontrada.</p>
                ) : (
                  <ul className="space-y-2">
                    {PIECE_CATALOG.filter((piece) =>
                      normalizePieceSearch(
                        `${piece.title ?? ""} ${piece.composer ?? ""}`,
                      ).includes(normalizePieceSearch(buscaCuradoria)),
                    ).map((piece) => {
                      const temCuradoria = curadorias.some(
                        (c) => c.catalogId === piece.id,
                      );
                      return (
                        <li
                          key={piece.id}
                          className="flex items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-950/40 px-3 py-2"
                        >
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-medium text-slate-200">
                              {piece.title}
                            </p>
                            <p className="text-[11px] text-slate-500">
                              {piece.composer}
                            </p>
                          </div>
                          {temCuradoria ? (
                            <Badge tone="blue">Com curadoria</Badge>
                          ) : null}
                          <Button
                            variant="secondary"
                            onClick={() => onOpenCuration?.(piece)}
                            className="shrink-0"
                          >
                            Editar
                          </Button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </Card>
            </div>
          )}

          {aba === "faixas" && (
            <div className="space-y-3">
              <Card>
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-sm font-bold text-slate-100">
                    Faixas compartilhadas ({sharedFaixas.length})
                  </h2>
                  <Button onClick={() => setShowFaixaForm((v) => !v)}>
                    <Plus className="h-4 w-4" />
                    Faixa
                  </Button>
                </div>
                <p className="mt-0.5 text-xs text-slate-500">
                  Faixas de áudio enviadas para a escola. Os alunos as veem em
                  "Minhas faixas".
                </p>
              </Card>

              {showFaixaForm && (
                <AudioTrackForm
                  onSubmit={async (payload) => {
                    const result = await onAddSharedTrack?.(payload);
                    if (result?.ok) {
                      setShowFaixaForm(false);
                      const refreshed = await listarMinhasFaixas();
                      if (refreshed.ok) setSharedFaixas(refreshed.tracks ?? []);
                    }
                    return result;
                  }}
                  onCancel={() => setShowFaixaForm(false)}
                  shareEnabled={true}
                  defaultShare={true}
                />
              )}

              <Card>
                {sharedFaixas.length === 0 ? (
                  <p className="text-xs text-slate-500">Nenhuma faixa compartilhada ainda.</p>
                ) : (
                  <ul className="space-y-2">
                    {sharedFaixas.map((track) => (
                      <li
                        key={track.id}
                        className="flex items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-950/40 px-3 py-2"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium text-slate-200">{track.name}</p>
                          <p className="text-[11px] text-slate-500">
                            {track.originalBpm} BPM · {track.timeSignature}
                          </p>
                        </div>
                        <Button
                          variant="ghost"
                          onClick={async () => {
                            const result = await onRemoveSharedTrack?.(track.id);
                            if (result.ok) {
                              setSharedFaixas((prev) => prev.filter((t) => t.id !== track.id));
                            } else {
                              setErro(result.error);
                            }
                          }}
                          className="shrink-0 text-red-300"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </li>
                    ))}
                  </ul>
                )}
              </Card>
            </div>
          )}

        </>
      )}
    </div>
  );
}