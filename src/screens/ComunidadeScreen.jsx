/**
 * Comunidade fechada por professor: feed, comentários, curtidas e notificações.
 *
 * Só o professor e os alunos vinculados a ele enxergam os posts. A moderação
 * (remover post/comentário) é permitida ao autor e ao professor da comunidade.
 */
import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, Heart, MessageCircle, Send, ShieldCheck, Trash2 } from "lucide-react";

import { InstagramPlayer } from "../components/InstagramPlayer.jsx";
import { Button, Card, PageHeader } from "../components/ui.jsx";
import { VideoComposer } from "../components/VideoComposer.jsx";
import { YouTubePlayer } from "../components/YouTubePlayer.jsx";
import { normalizarLinkVideo, providerDoVideo } from "../lib/videoLinks.js";
import {
  cloudUserId,
  criarComentario,
  criarPost,
  curtirPost,
  descurtirPost,
  listarComentarios,
  listarMeusLikes,
  listarNotificacoes,
  listarPosts,
  marcarNotificacaoLida,
  marcarTodasNotificacoesLidas,
  meuProfessorId,
  removerComentario,
  removerPost,
} from "../lib/cloudSync.js";

/** Rótulo curto do autor: evita uma consulta extra ao perfil por post. */
function nomeDoAutor(post, meuId, professorId) {
  if (post.author_id === meuId) return "Você";
  if (post.author_id === professorId) return "Professor";
  return "Aluno";
}

export function ComunidadeScreen({ cloud, requestConfirm, onBack }) {
  const [professorId, setProfessorId] = useState(null);
  const [meuId, setMeuId] = useState(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");
  const [posts, setPosts] = useState([]);
  const [likedIds, setLikedIds] = useState(new Set());
  const [novoPost, setNovoPost] = useState("");
  const [novoVideo, setNovoVideo] = useState("");
  const [erroLink, setErroLink] = useState("");
  const [publicando, setPublicando] = useState(false);
  const [comentariosPorPost, setComentariosPorPost] = useState({});
  const [comentarioTexto, setComentarioTexto] = useState({});
  const [expandido, setExpandido] = useState({});
  const [notificacoes, setNotificacoes] = useState([]);
  const [mostrarNotif, setMostrarNotif] = useState(false);

  const carregar = useCallback(async () => {
    setCarregando(true);
    setErro("");
    if (cloud.status !== "conectado") {
      setProfessorId(null);
      setCarregando(false);
      return;
    }

    const uid = await cloudUserId();
    setMeuId(uid);

    let pid = null;
    if (cloud.type === "professor") {
      pid = uid;
    } else {
      const vinculo = await meuProfessorId();
      if (!vinculo.ok) setErro(vinculo.error);
      if (vinculo.ok) pid = vinculo.professorId;
    }
    setProfessorId(pid);
    if (!pid) {
      setCarregando(false);
      return;
    }

    const [resultadoPosts, resultadoLikes, resultadoNotif] = await Promise.all([
      listarPosts(pid),
      listarMeusLikes(),
      listarNotificacoes(),
    ]);
    if (resultadoPosts.ok) setPosts(resultadoPosts.posts ?? []);
    else setErro(resultadoPosts.error);
    if (resultadoLikes.ok) setLikedIds(new Set(resultadoLikes.ids ?? []));
    if (resultadoNotif.ok) setNotificacoes(resultadoNotif.notifications ?? []);
    setCarregando(false);
  }, [cloud.type, cloud.status]);

  useEffect(() => {
    carregar();
  }, [carregar]);

  const handlePublicar = useCallback(async () => {
    if (!professorId || (!novoPost.trim() && !novoVideo.trim())) return;
    setErro("");
    setErroLink("");

    let videoUrl = null;
    if (novoVideo.trim()) {
      const video = normalizarLinkVideo(novoVideo);
      if (!video.ok) {
        setErroLink(video.error);
        return;
      }
      videoUrl = video.url;
    }

    setPublicando(true);
    const result = await criarPost(professorId, novoPost, null, videoUrl);
    if (!result.ok) {
      setErro(result.error);
      setPublicando(false);
      return;
    }
    setNovoPost("");
    setNovoVideo("");
    setErroLink("");
    await carregar();
    setPublicando(false);
  }, [professorId, novoPost, novoVideo, carregar]);

  const handleCurtir = useCallback(
    async (postId) => {
      const jaCurtiu = likedIds.has(postId);
      const result = jaCurtiu ? await descurtirPost(postId) : await curtirPost(postId);
      if (!result.ok) {
        setErro(result.error);
        return;
      }
      setLikedIds((prev) => {
        const proximo = new Set(prev);
        if (jaCurtiu) proximo.delete(postId);
        else proximo.add(postId);
        return proximo;
      });
      setPosts((prev) =>
        prev.map((post) =>
          post.id === postId
            ? {
                ...post,
                likesCount: Math.max(0, post.likesCount + (jaCurtiu ? -1 : 1)),
              }
            : post,
        ),
      );
    },
    [likedIds],
  );

  const handleToggleComentarios = useCallback(
    async (postId) => {
      if (expandido[postId]) {
        setExpandido((prev) => ({ ...prev, [postId]: false }));
        return;
      }
      const result = await listarComentarios(postId);
      if (!result.ok) {
        setErro(result.error);
        return;
      }
      setComentariosPorPost((prev) => ({ ...prev, [postId]: result.comments ?? [] }));
      setExpandido((prev) => ({ ...prev, [postId]: true }));
    },
    [expandido],
  );

  const handleComentar = useCallback(
    async (postId) => {
      const texto = (comentarioTexto[postId] ?? "").trim();
      if (!texto) return;
      const result = await criarComentario(postId, texto);
      if (!result.ok) {
        setErro(result.error);
        return;
      }
      setComentarioTexto((prev) => ({ ...prev, [postId]: "" }));
      const lista = await listarComentarios(postId);
      if (lista.ok) {
        setComentariosPorPost((prev) => ({ ...prev, [postId]: lista.comments ?? [] }));
      }
      setPosts((prev) =>
        prev.map((post) =>
          post.id === postId ? { ...post, commentsCount: post.commentsCount + 1 } : post,
        ),
      );
    },
    [comentarioTexto],
  );

  const handleRemoverPost = useCallback(
    async (post) => {
      const confirmado = requestConfirm
        ? await requestConfirm({
            title: "Remover esta publicação?",
            description: "A publicação e seus comentários serão apagados da comunidade.",
            confirmLabel: "Remover publicação",
            tone: "danger",
          })
        : true;
      if (!confirmado) return;
      const result = await removerPost(post.id);
      if (!result.ok) {
        setErro(result.error);
        return;
      }
      setPosts((prev) => prev.filter((item) => item.id !== post.id));
    },
    [requestConfirm],
  );

  const handleRemoverComentario = useCallback(
    async (postId, commentId) => {
      const confirmado = requestConfirm
        ? await requestConfirm({
            title: "Remover este comentário?",
            description: "Ele desaparecerá da conversa para todos os membros.",
            confirmLabel: "Remover comentário",
            tone: "danger",
          })
        : true;
      if (!confirmado) return;
      const result = await removerComentario(commentId);
      if (!result.ok) {
        setErro(result.error);
        return;
      }
      setComentariosPorPost((prev) => ({
        ...prev,
        [postId]: (prev[postId] ?? []).filter((comentario) => comentario.id !== commentId),
      }));
      setPosts((prev) =>
        prev.map((post) =>
          post.id === postId
            ? { ...post, commentsCount: Math.max(0, post.commentsCount - 1) }
            : post,
        ),
      );
    },
    [requestConfirm],
  );

  const handleMarcarLida = useCallback(async (id) => {
    const result = await marcarNotificacaoLida(id);
    if (!result.ok) {
      setErro(result.error);
      return;
    }
    setNotificacoes((prev) =>
      prev.map((notificacao) =>
        notificacao.id === id ? { ...notificacao, read: true } : notificacao,
      ),
    );
  }, []);

  const handleMarcarTodas = useCallback(async () => {
    const result = await marcarTodasNotificacoesLidas();
    if (!result.ok) {
      setErro(result.error);
      return;
    }
    setNotificacoes((prev) => prev.map((notificacao) => ({ ...notificacao, read: true })));
  }, []);

  const naoLidas = notificacoes.filter((notificacao) => !notificacao.read).length;
  const souProfessor = cloud.type === "professor";

  return (
    <div>
      <PageHeader
        eyebrow="Comunidade"
        title="Feed"
        subtitle="Compartilhe e acompanhe a turma."
        action={
          <Button variant="ghost" onClick={onBack} className="shrink-0">
            <ArrowLeft className="h-4 w-4" />
            Voltar
          </Button>
        }
      />

      <Card className="mb-4 border-emerald-500/15 bg-emerald-500/5">
        <div className="flex items-start gap-3">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" />
          <p className="text-xs leading-relaxed text-emerald-100/80">
            Comunidade fechada: só o professor e os alunos vinculados a ele veem
            estas publicações. O professor pode remover posts e comentários.
          </p>
        </div>
      </Card>

      {erro && (
        <p
          className="mb-4 rounded-xl border border-red-500/20 bg-red-500/10 px-3 py-2 text-xs font-medium text-red-200"
          role="alert"
        >
          {erro}
        </p>
      )}

      <div className="mb-4">
        <Button variant="secondary" onClick={() => setMostrarNotif((value) => !value)}>
          Notificações
          {naoLidas > 0 ? (
            <span className="ml-1 rounded-full bg-red-500 px-1.5 text-[10px] text-white">
              {naoLidas}
            </span>
          ) : null}
        </Button>
        {mostrarNotif ? (
          <div className="mt-2 space-y-2">
            {notificacoes.length === 0 ? (
              <p className="text-xs text-slate-500">Sem notificações.</p>
            ) : (
              notificacoes.map((notificacao) => (
                <Card key={notificacao.id} className={notificacao.read ? "opacity-60" : ""}>
                  <p className="text-sm font-medium text-slate-200">{notificacao.title}</p>
                  {notificacao.body ? (
                    <p className="text-xs text-slate-400">{notificacao.body}</p>
                  ) : null}
                  <p className="mt-0.5 text-[10px] text-slate-600">
                    {new Date(notificacao.created_at).toLocaleString("pt-BR")}
                  </p>
                  {!notificacao.read ? (
                    <Button
                      variant="ghost"
                      onClick={() => handleMarcarLida(notificacao.id)}
                      className="mt-1 shrink-0 text-xs"
                    >
                      Marcar como lida
                    </Button>
                  ) : null}
                </Card>
              ))
            )}
            {naoLidas > 0 ? (
              <Button variant="ghost" onClick={handleMarcarTodas} className="shrink-0 text-xs">
                Marcar todas como lidas
              </Button>
            ) : null}
          </div>
        ) : null}
      </div>

      {professorId ? (
        <VideoComposer
          texto={novoPost}
          linkVideo={novoVideo}
          erroLink={erroLink}
          publicando={publicando}
          onChangeTexto={setNovoPost}
          onChangeLink={setNovoVideo}
          onPublicar={handlePublicar}
        />
      ) : null}

      {carregando ? (
        <p className="text-xs text-slate-500">Carregando…</p>
      ) : !professorId ? (
        <Card className="text-center">
          <p className="text-sm text-slate-400">
            Entre na nuvem e vincule-se a um professor para ver a comunidade.
          </p>
        </Card>
      ) : posts.length === 0 ? (
        <Card className="text-center">
          <p className="text-sm text-slate-400">Nenhum post ainda. Seja o primeiro!</p>
        </Card>
      ) : (
        <div className="space-y-3">
          {posts.map((post) => {
            const comentarios = comentariosPorPost[post.id] ?? [];
            const curtido = likedIds.has(post.id);
            const provedorVideo = post.video_url ? providerDoVideo(post.video_url) : null;
            return (
              <Card key={post.id}>
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-slate-300">
                    {nomeDoAutor(post, meuId, professorId)}
                  </p>
                  <p className="text-[10px] text-slate-600">
                    {new Date(post.created_at).toLocaleString("pt-BR")}
                  </p>
                </div>
                <p className="mt-2 whitespace-pre-wrap text-sm text-slate-200">{post.content}</p>
                {post.image_url ? (
                  <img src={post.image_url} alt="" className="mt-2 max-h-64 rounded-lg" />
                ) : null}
                {post.video_url ? (
                  <div>
                    {provedorVideo === "youtube" ? (
                      <YouTubePlayer url={post.video_url} />
                    ) : (
                      <InstagramPlayer url={post.video_url} />
                    )}
                    <a
                      href={post.video_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-2 inline-flex min-h-11 items-center text-xs text-amber-300 underline hover:text-amber-200"
                    >
                      {provedorVideo === "youtube" ? "Abrir no YouTube" : "Abrir no Instagram"}
                    </a>
                  </div>
                ) : null}
                <div className="mt-3 flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => handleCurtir(post.id)}
                    aria-label={curtido ? "Descurtir publicação" : "Curtir publicação"}
                    aria-pressed={curtido}
                    className={`flex min-h-11 items-center gap-1 text-xs ${
                      curtido ? "text-red-400" : "text-slate-400 hover:text-red-400"
                    }`}
                  >
                    <Heart className={`h-4 w-4 ${curtido ? "fill-current" : ""}`} />
                    {post.likesCount}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggleComentarios(post.id)}
                    aria-label={expandido[post.id] ? "Ocultar comentários" : "Ver comentários"}
                    aria-expanded={Boolean(expandido[post.id])}
                    className="flex min-h-11 items-center gap-1 text-xs text-slate-400 hover:text-slate-200"
                  >
                    <MessageCircle className="h-4 w-4" />
                    {post.commentsCount}
                  </button>
                  {(souProfessor || post.author_id === meuId) ? (
                    <button
                      type="button"
                      onClick={() => handleRemoverPost(post)}
                      aria-label="Remover publicação"
                      className="ml-auto flex min-h-11 items-center text-red-300 hover:text-red-200"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  ) : null}
                </div>

                {expandido[post.id] ? (
                  <div className="mt-3 space-y-2 border-t border-slate-800 pt-3">
                    {comentarios.length === 0 ? (
                      <p className="text-xs text-slate-500">Sem comentários ainda.</p>
                    ) : (
                      comentarios.map((comentario) => (
                        <div key={comentario.id} className="flex items-start justify-between gap-2">
                          <div className="min-w-0 flex-1">
                            <p className="text-xs text-slate-300">{comentario.content}</p>
                            <p className="text-[10px] text-slate-600">
                              {new Date(comentario.created_at).toLocaleString("pt-BR")}
                            </p>
                          </div>
                          {(souProfessor || comentario.author_id === meuId) ? (
                            <button
                              type="button"
                              onClick={() => handleRemoverComentario(post.id, comentario.id)}
                              aria-label="Remover comentário"
                              className="flex min-h-11 items-center text-red-300 hover:text-red-200"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          ) : null}
                        </div>
                      ))
                    )}
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={comentarioTexto[post.id] ?? ""}
                        onChange={(event) =>
                          setComentarioTexto((prev) => ({
                            ...prev,
                            [post.id]: event.target.value,
                          }))
                        }
                        onKeyDown={(event) => {
                          if (event.key === "Enter") handleComentar(post.id);
                        }}
                        placeholder="Comentário…"
                        aria-label="Comentário"
                        className="min-h-11 flex-1 rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 outline-none focus:border-amber-500"
                      />
                      <Button
                        onClick={() => handleComentar(post.id)}
                        disabled={!(comentarioTexto[post.id] ?? "").trim()}
                        className="shrink-0"
                      >
                        <Send className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                ) : null}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
