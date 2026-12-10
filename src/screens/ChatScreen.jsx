/**
 * Tela de chat privado entre professor e aluno vinculado.
 *
 * - Aluno: conversa diretamente com seu professor.
 * - Professor: escolhe um de seus alunos vinculados e conversa com ele.
 * O histórico fica gravado no banco e ambos podem ler a qualquer momento.
 *
 * Melhorias de UX:
 * - Janela de chat com altura limitada e barras de rolagem (a tela não cresce
 *   indefinidamente com muitas mensagens).
 * - Carrega até 50 mensagens de histórico ao abrir; um botão "Ver mais"
 *   carrega as próximas 50, e assim por diante.
 * - Tecla Enter envia a mensagem.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, MessageCircle, Send, User } from "lucide-react";

import { Badge, Button, Card, PageHeader } from "../components/ui.jsx";
import { supabaseClient } from "../lib/supabase.js";
import {
  cloudUserId,
  enviarChatMessage,
  listarAlunosDoProfessor,
  listarChatMessages,
  meuProfessorId,
} from "../lib/cloudSync.js";

const MENSAGENS_POR_PAGINA = 50;

export function ChatScreen({ cloud, onBack }) {
  const [tipo, setTipo] = useState(cloud?.type ?? null);
  const [userId, setUserId] = useState(null);
  const [professorId, setProfessorId] = useState(null);
  const [studentId, setStudentId] = useState(null);
  const [alunos, setAlunos] = useState([]);
  const [erro, setErro] = useState("");
  const [carregando, setCarregando] = useState(true);
  const [selecionandoAluno, setSelecionandoAluno] = useState(false);
  const [mensagens, setMensagens] = useState([]);
  const [texto, setTexto] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [mensagensPagina, setMensagensPagina] = useState(MENSAGENS_POR_PAGINA);
  const [carregandoMais, setCarregandoMais] = useState(false);
  const [totalMensagens, setTotalMensagens] = useState(0);

  const mensagensContainerRef = useRef(null);
  const mensagensEndRef = useRef(null);

  // Descobre quem é o usuário logado e define os IDs da conversa.
  useEffect(() => {
    let ativo = true;

    const definirConversa = async () => {
      if (!ativo) return;
      const uid = await cloudUserId();
      setUserId(uid);

      if (tipo === "aluno") {
        // Aluno: professor já é conhecido pelo vínculo.
        const r = await meuProfessorId();
        if (r.ok) {
          setProfessorId(r.professorId ?? null);
          setStudentId(uid ?? null);
          setSelecionandoAluno(false);
          setMensagensPagina(MENSAGENS_POR_PAGINA);
        }
      } else if (tipo === "professor") {
        // Professor: precisa escolher o aluno.
        const r = await listarAlunosDoProfessor();
        if (r.ok) setAlunos(r.members ?? []);
        setSelecionandoAluno(true);
      }
      setCarregando(false);
    };

    definirConversa();
    return () => {
      ativo = false;
    };
  }, [tipo]);

  const carregarMensagens = useCallback(async () => {
    if (!professorId || !studentId) return;
    // Sempre lê as MENSAGENS_POR_PAGINA mais recentes (offset 0).
    const r = await listarChatMessages(professorId, studentId, MENSAGENS_POR_PAGINA, 0);
    if (r.ok) {
      // O servidor retorna do mais novo para o mais velho; inverte para exibir
      // do mais antigo para o mais novo (topo para baixo).
      setMensagens([...r.messages].reverse());
      setTotalMensagens(r.total ?? 0);
    } else {
      setErro(r.error);
    }
  }, [professorId, studentId]);

  const carregarMaisMensagens = useCallback(async () => {
    if (!professorId || !studentId) return;
    setCarregandoMais(true);
    // Busca as próximas MENSAGENS_POR_PAGINA a partir do deslocamento atual
    // (as mensagens já carregadas ficam no topo; estas são mais antigas).
    const r = await listarChatMessages(
      professorId,
      studentId,
      MENSAGENS_POR_PAGINA,
      mensagensPagina,
    );
    if (r.ok) {
      const maisAntigas = [...r.messages].reverse(); // do mais antigo para o mais novo
      setMensagens((prev) => [...maisAntigas, ...prev]); // prepend no topo
      setMensagensPagina((p) => p + MENSAGENS_POR_PAGINA);
      setTotalMensagens(r.total ?? 0);
    } else {
      setErro(r.error);
    }
    setCarregandoMais(false);
  }, [professorId, studentId, mensagensPagina]);

  // Carrega o histórico inicial (sempre as mais recentes) quando a conversa muda.
  useEffect(() => {
    if (professorId && studentId) carregarMensagens();
  }, [professorId, studentId, carregarMensagens]);

  // Recebe novas mensagens em tempo real (Supabase Realtime).
  const canalRef = useRef(null);

  // Fallback: polling periódico caso o Realtime não esteja configurado no banco.
  const pollingRef = useRef(null);

  useEffect(() => {
    if (!professorId || !studentId) return undefined;

    // Cancela a inscrição anterior, se houver.
    if (canalRef.current) {
      supabaseClient().removeChannel(canalRef.current);
      canalRef.current = null;
    }

    const canal = supabaseClient()
      .channel(`chat:${professorId}:${studentId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "chat_messages",
          filter: `professor_id=eq.${professorId},student_id=eq.${studentId}`,
        },
        (payload) => {
          const nova = payload.new;
          if (!nova) return;
          setMensagens((prev) => {
            const jaExiste = prev.some((m) => m.id === nova.id);
            if (jaExiste) return prev;
            // Adiciona no final (mensagem mais recente aparece por último).
            return [...prev, nova];
          });
        },
      )
      .subscribe();

    canalRef.current = canal;

    // Polling de segurança: recarrega as mais recentes e faz merge (não apaga
    // mensagens que chegaram pelo Realtime). Busca sempre as MENSAGENS_POR_PAGINA
    // mais recentes (offset 0), independente da página de "Ver mais".
    pollingRef.current = setInterval(async () => {
      const r = await listarChatMessages(professorId, studentId, MENSAGENS_POR_PAGINA, 0);
      if (!r.ok) return;
      const novas = [...r.messages].reverse(); // mais antigo -> mais novo
      setMensagens((prev) => {
        const ids = new Set(prev.map((m) => m.id));
        const apenasNovas = novas.filter((m) => !ids.has(m.id));
        if (apenasNovas.length === 0) return prev;
        return [...prev, ...apenasNovas];
      });
      setTotalMensagens(r.total ?? 0);
    }, 5000);

    return () => {
      if (canalRef.current) {
        supabaseClient().removeChannel(canalRef.current);
        canalRef.current = null;
      }
      if (pollingRef.current) {
        clearInterval(pollingRef.current);
        pollingRef.current = null;
      }
    };
  }, [professorId, studentId, mensagensPagina]);

  // Scroll para o final quando as mensagens mudam.
  useEffect(() => {
    const el = mensagensEndRef.current;
    if (el) el.scrollIntoView({ behavior: "smooth" });
  }, [mensagens]);

  const handleSelecionarAluno = async (id) => {
    const uid = await cloudUserId();
    setProfessorId(uid ?? null);
    setStudentId(id);
    setSelecionandoAluno(false);
    setErro("");
    setMensagensPagina(MENSAGENS_POR_PAGINA);
  };

  const handleEnviar = async () => {
    if (!texto.trim() || !professorId || !studentId) return;
    setEnviando(true);
    setErro("");
    const r = await enviarChatMessage(professorId, studentId, texto);
    if (r.ok) {
      setTexto("");
      // Não reseta o histórico: mantém as mensagens carregadas via "Ver mais".
      // A mensagem enviada aparece pelo Realtime ou no próximo polling.
    } else {
      setErro(r.error);
    }
    setEnviando(false);
  };

  const handleKeyPress = (e) => {
    if (e.key === "Enter") {
      handleEnviar();
    }
  };

  const nomeAluno = (id) =>
    alunos.find((a) => a.student_id === id || a.user_id === id)?.display_name ||
    id?.slice(0, 8) ||
    "Aluno";

  if (carregando) {
    return (
      <div>
        <PageHeader
          eyebrow="Chat"
          title="Conversa"
          action={
            <Button variant="ghost" onClick={onBack} className="shrink-0">
              <ArrowLeft className="h-4 w-4" />
              Voltar
            </Button>
          }
        />
        <p className="text-xs text-slate-500">Carregando…</p>
      </div>
    );
  }

  // Professor ainda não escolheu o aluno.
  if (tipo === "professor" && selecionandoAluno && !studentId) {
    return (
      <div>
        <PageHeader
          eyebrow="Chat"
          title="Escolher aluno"
          action={
            <Button variant="ghost" onClick={onBack} className="shrink-0">
              <ArrowLeft className="h-4 w-4" />
              Voltar
            </Button>
          }
        />
        {alunos.length === 0 ? (
          <Card className="mt-6 text-center">
            <p className="text-sm text-slate-400">
              Nenhum aluno vinculado ainda. Gere um convite na tela do
              professor.
            </p>
          </Card>
        ) : (
          <div className="mt-4 space-y-2">
            <h2 className="text-sm font-bold text-slate-100">Seus alunos</h2>
            {alunos.map((a) => (
              <Card
                key={a.student_id || a.user_id}
                className="flex items-center justify-between gap-2 px-3 py-2"
              >
                <div className="flex items-center gap-2 min-w-0 flex-1">
                  <User className="h-4 w-4 shrink-0 text-slate-400" />
                  <p className="text-sm font-medium text-slate-200 truncate">
                    {nomeAluno(a.student_id || a.user_id)}
                  </p>
                </div>
                <Button
                  onClick={() => handleSelecionarAluno(a.student_id || a.user_id)}
                  className="shrink-0"
                >
                  <MessageCircle className="h-4 w-4" />
                  Conversar
                </Button>
              </Card>
            ))}
          </div>
        )}
      </div>
    );
  }

  // Aluno sem professor vinculado.
  if (tipo === "aluno" && !professorId) {
    return (
      <div>
        <PageHeader
          eyebrow="Chat"
          title="Conversa"
          action={
            <Button variant="ghost" onClick={onBack} className="shrink-0">
              <ArrowLeft className="h-4 w-4" />
              Voltar
            </Button>
          }
        />
        <Card className="mt-6 text-center">
          <p className="text-sm text-slate-400">
            Você ainda não está vinculado a um professor. Use o código de
            convite na tela "Entrar em turma".
          </p>
        </Card>
      </div>
    );
  }

  // Chat aberto.
  const outroNome =
    tipo === "aluno"
      ? "Professor"
      : alunos.find((a) => a.student_id === studentId || a.user_id === studentId)
          ?.display_name || "Aluno";

  const temMaisMensagens = totalMensagens > mensagensPagina;

  return (
    <div>
      <PageHeader
        eyebrow="Chat"
        title={`Conversa com ${outroNome}`}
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

      {/* Janela de chat com altura limitada e barras de rolagem */}
      <div
        ref={mensagensContainerRef}
        className="max-h-[60vh] overflow-y-auto py-2 space-y-2 px-3 border-t border-b border-slate-800 bg-slate-950/50"
      >
        {mensagens.length === 0 ? (
          <p className="text-center text-xs text-slate-500">
            Nenhuma mensagem ainda. Inicie a conversa.
          </p>
        ) : (
          <>
            {mensagens.map((m) => {
              const meu = m.sender_id === userId;
              return (
                <div
                  key={m.id}
                  className={`flex ${meu ? "justify-end" : "justify-start"} mb-2`}
                >
                  <div
                    className={`max-w-[80%] rounded-xl px-3 py-2 text-sm ${
                      meu
                        ? "bg-amber-500 text-amber-900"
                        : "bg-slate-800 text-slate-200"
                    }`}
                  >
                    <p className="whitespace-pre-wrap">{m.content}</p>
                    <p className="mt-0.5 text-[10px] text-opacity-60">
                      {meu ? "Você" : outroNome} ·
                      {new Date(m.created_at).toLocaleTimeString("pt-BR", {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </p>
                  </div>
                </div>
              );
            })}
            {temMaisMensagens && (
              <div className="flex justify-center my-2">
                <Button
                  variant="ghost"
                  onClick={carregarMaisMensagens}
                  disabled={carregandoMais}
                  className="text-xs text-amber-300 hover:text-amber-200"
                >
                  {carregandoMais
                    ? "Carregando…"
                    : `Ver mais mensagens (${MENSAGENS_POR_PAGINA} mais)`}
                </Button>
              </div>
            )}
            <div ref={mensagensEndRef} />
          </>
        )}
      </div>

      <div className="border-t border-slate-800 bg-slate-950 p-3">
        <div className="flex gap-2">
          <input
            type="text"
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            onKeyDown={handleKeyPress}
            placeholder="Escreva uma mensagem…"
            disabled={enviando || !professorId || !studentId}
            className="flex-1 min-h-11 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-100 outline-none focus:border-amber-500"
          />
          <Button
            onClick={handleEnviar}
            disabled={enviando || !texto.trim() || !professorId || !studentId}
            className="shrink-0"
          >
            {enviando ? "Enviando…" : <Send className="h-4 w-4" />}
          </Button>
        </div>
      </div>
    </div>
  );
}
