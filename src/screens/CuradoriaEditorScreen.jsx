/**
 * Editor de curadoria de uma peça pelo professor.
 *
 * Permite substituir o texto, os vídeos e anexar partituras/fotos à peça do
 * catálogo. As alterações são publicadas na nuvem e aparecem para os alunos
 * vinculados a este professor.
 */
import { useCallback, useEffect, useState } from "react";
import {
  ArrowLeft,
  Plus,
  Save,
  Trash2,
  Upload,
  Video,
  X,
} from "lucide-react";

import { Badge, Button, Card, PageHeader } from "../components/ui.jsx";
import { getCatalogPiece } from "../data/pieceCatalog.js";
import { videoRefsForPiece } from "../data/videoRefs.js";
import {
  buscarCuradoria,
  deleteCurationFile,
  orderVideosWithMain,
  removerCuradoria,
  salvarCuradoria,
  uploadCurationFile,
  videoFromUrl,
} from "../lib/curation.js";
import { validateAttachmentFile } from "../lib/attachments.js";

export function CuradoriaEditorScreen({ catalogId, onBack, requestConfirm }) {
  const catalogPiece = getCatalogPiece(catalogId);
  const catalogueVideos = videoRefsForPiece({ catalogId });

  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState("");
  const [salvo, setSalvo] = useState("");
  const [busy, setBusy] = useState(false);

  const [description, setDescription] = useState("");
  const [videosOverride, setVideosOverride] = useState(false);
  const [videos, setVideos] = useState([]);
  const [mainVideoId, setMainVideoId] = useState(null);
  const [attachments, setAttachments] = useState([]);
  const [newFiles, setNewFiles] = useState([]);

  const [original, setOriginal] = useState({
    description: "",
    videos: null,
    attachments: [],
  });

  // Adição de vídeo
  const [videoUrl, setVideoUrl] = useState("");
  const [videoTitle, setVideoTitle] = useState("");
  const [videoCredit, setVideoCredit] = useState("");
  const [videoErro, setVideoErro] = useState("");

  useEffect(() => {
    let ativo = true;
    (async () => {
      setLoading(true);
      setErro("");
      const result = await buscarCuradoria(catalogId);
      if (!ativo) return;
      if (!result.ok) {
        setErro(result.error);
        setLoading(false);
        return;
      }
      const curation = result.curation;
      const override = Array.isArray(curation?.videos);
      setDescription(curation?.description ?? "");
      setVideosOverride(override);
      setVideos(
        override
          ? curation.videos
          : catalogueVideos,
      );
      setMainVideoId(
        override && Array.isArray(curation.videos) && curation.videos.length > 0
          ? curation.videos[0].id
          : (catalogueVideos[0]?.id ?? null),
      );
      setAttachments(curation?.attachments ?? []);
      setOriginal({
        description: curation?.description ?? "",
        videos: override ? curation.videos : null,
        attachments: curation?.attachments ?? [],
      });
      setLoading(false);
    })();
    return () => {
      ativo = false;
    };
  }, [catalogId]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleToggleOverride = (value) => {
    setVideosOverride(value);
    if (value && videos.length === 0) {
      setVideos(catalogueVideos);
      setMainVideoId(catalogueVideos[0]?.id ?? null);
    }
    if (!value) {
      setVideos(catalogueVideos);
    }
  };

  const handleAddVideo = async () => {
    setVideoErro("");
    const trimmedUrl = videoUrl.trim();
    const trimmedTitle = videoTitle.trim();
    let title = trimmedTitle;
    let credit = videoCredit.trim();

    // Tenta preencher título/canal via oEmbed (melhor esforço).
    if (trimmedUrl && (!title || !credit)) {
      try {
        const oembedUrl = `https://www.youtube.com/oembed?url=${encodeURIComponent(
          trimmedUrl,
        )}&format=json`;
        const response = await fetch(oembedUrl);
        if (response.ok) {
          const data = await response.json();
          if (!title && data?.title) title = String(data.title).trim();
          if (!credit && data?.author_name) credit = String(data.author_name).trim();
        }
      } catch {
        // sem rede: o professor digita
      }
    }

    const result = videoFromUrl(trimmedUrl, { title, credit });
    if (!result.ok) {
      setVideoErro(result.error);
      return;
    }

    setVideos((prev) => [...prev, result.video]);
    if (mainVideoId === null) setMainVideoId(result.video.id);
    setVideoUrl("");
    setVideoTitle("");
    setVideoCredit("");
  };

  const handleRemoveVideo = (id) => {
    setVideos((prev) => prev.filter((v) => v.id !== id));
    if (mainVideoId === id) {
      setMainVideoId(null);
    }
  };

  const handleFileChange = (event) => {
    const input = event.target;
    const files = Array.from(input.files ?? []);
    input.value = "";
    if (files.length === 0) return;
    setErro("");
    const accepted = [];
    for (const file of files) {
      const validation = validateAttachmentFile(file);
      if (!validation.ok) {
        setErro(validation.error);
        continue;
      }
      accepted.push(file);
    }
    setNewFiles((prev) => [...prev, ...accepted]);
  };

  const handleRemoveNewFile = (index) => {
    setNewFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const handleRemoveAttachment = (id) => {
    setAttachments((prev) => prev.filter((a) => a.id !== id));
  };

  const handleSalvar = async () => {
    setBusy(true);
    setErro("");
    setSalvo("");

    // 1. Sobe os arquivos novos.
    const uploaded = [];
    for (const file of newFiles) {
      const result = await uploadCurationFile(catalogId, file);
      if (!result.ok) {
        // Desfaz os já enviados nesta tentativa.
        await Promise.allSettled(uploaded.map((a) => deleteCurationFile(a.path)));
        setBusy(false);
        setErro(result.error);
        return;
      }
      uploaded.push(result.attachment);
    }

    // 2. Decide a lista final de vídeos.
    const finalVideos = videosOverride
      ? orderVideosWithMain(videos, mainVideoId)
      : null;

    const finalAttachments = [...attachments, ...uploaded];

    // 3. Salva.
    const result = await salvarCuradoria(catalogId, {
      description,
      videos: finalVideos,
      attachments: finalAttachments,
    });

    if (!result.ok) {
      await Promise.allSettled(uploaded.map((a) => deleteCurationFile(a.path)));
      setBusy(false);
      setErro(result.error);
      return;
    }

    // 4. Apaga os arquivos removidos (diff com o original).
    const removedPaths = original.attachments
      .filter((a) => !finalAttachments.some((f) => f.id === a.id))
      .map((a) => a.path)
      .filter(Boolean);
    await Promise.allSettled(removedPaths.map((p) => deleteCurationFile(p)));

    setAttachments(finalAttachments);
    setNewFiles([]);
    setOriginal({
      description: description.trim() ? description.trim() : "",
      videos: finalVideos,
      attachments: finalAttachments,
    });
    setBusy(false);
    if (result.curation === null) {
      setSalvo("A peça voltou ao padrão do catálogo.");
    } else {
      setSalvo("Salvo — os alunos veem na próxima sincronização.");
    }
  };

  const handleVoltarPadrao = async () => {
    const confirmed = await requestConfirm({
      title: "Voltar ao padrão do catálogo?",
      description:
        "Texto, vídeos e partituras do professor são removidos. A peça volta ao que o catálogo oferece.",
      confirmLabel: "Voltar ao padrão",
      cancelLabel: "Cancelar",
      tone: "danger",
    });
    if (!confirmed) return;

    setBusy(true);
    setErro("");
    const result = await removerCuradoria(catalogId, original.attachments);
    setBusy(false);
    if (!result.ok) {
      setErro(result.error);
      return;
    }
    onBack();
  };

  if (loading) {
    return (
      <div>
        <Button variant="ghost" onClick={onBack} className="mb-4">
          <ArrowLeft className="h-4 w-4" />
          Voltar
        </Button>
        <p className="text-xs text-slate-500">Carregando…</p>
      </div>
    );
  }

  return (
    <div>
      <Button variant="ghost" onClick={onBack} className="mb-4">
        <ArrowLeft className="h-4 w-4" />
        Voltar
      </Button>

      <PageHeader
        eyebrow="Curadoria"
        title={catalogPiece?.title ?? "Peça"}
        subtitle={catalogPiece?.composer || "Compositor não informado"}
      />

      {erro && (
        <p className="mb-4 rounded-xl border border-red-500/20 bg-red-500/10 px-3 py-2 text-xs font-medium text-red-200" role="alert">
          {erro}
        </p>
      )}
      {salvo && (
        <p className="mb-4 rounded-xl border border-emerald-500/20 bg-emerald-500/10 px-3 py-2 text-xs font-medium text-emerald-200">
          {salvo}
        </p>
      )}

      <Card className="mb-4">
        <label className="block">
          <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-500">
            Texto do catálogo (referência)
          </span>
          <p className="mt-1 text-xs leading-relaxed text-slate-400">
            {catalogPiece?.description || "—"}
          </p>
        </label>

        <label className="mt-3 block">
          <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-500">
            Texto para a escola
          </span>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={4}
            maxLength={600}
            placeholder="Deixe vazio para usar o texto do catálogo."
            className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-950/60 px-3 py-2.5 text-sm leading-relaxed text-slate-100 outline-none placeholder:text-slate-600"
          />
        </label>
      </Card>

      <Card className="mb-4">
        <div className="flex items-center justify-between gap-2">
          <p className="text-sm font-semibold text-slate-300">
            Vídeos
          </p>
          <label className="flex items-center gap-2 text-xs text-slate-400">
            <input
              type="checkbox"
              checked={videosOverride}
              onChange={(e) => handleToggleOverride(e.target.checked)}
            />
            Substituir os vídeos do catálogo
          </label>
        </div>

        {videosOverride ? (
          <>
            <ul className="mt-3 space-y-2">
              {videos.map((video) => (
                <li
                  key={video.id}
                  className="flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-950/60 px-3 py-2"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-slate-200">
                      {video.title}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {video.credit || "—"}
                    </p>
                  </div>
                  <label className="flex items-center gap-1 text-xs text-slate-400">
                    <input
                      type="radio"
                      name="mainVideo"
                      checked={mainVideoId === video.id}
                      onChange={() => setMainVideoId(video.id)}
                    />
                    abre no player
                  </label>
                  <Button
                    variant="danger"
                    className="min-h-9 px-2"
                    onClick={() => handleRemoveVideo(video.id)}
                    aria-label={`Remover ${video.title}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </li>
              ))}
            </ul>

            <div className="mt-3 grid gap-2 sm:grid-cols-3">
              <input
                type="url"
                value={videoUrl}
                onChange={(e) => setVideoUrl(e.target.value)}
                placeholder="URL do YouTube"
                aria-label="URL do vídeo"
                className="min-h-11 rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 outline-none sm:col-span-3"
              />
              <input
                type="text"
                value={videoTitle}
                onChange={(e) => setVideoTitle(e.target.value)}
                placeholder="Título"
                aria-label="Título do vídeo"
                className="min-h-11 rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 outline-none"
              />
              <input
                type="text"
                value={videoCredit}
                onChange={(e) => setVideoCredit(e.target.value)}
                placeholder="Canal"
                aria-label="Canal do vídeo"
                className="min-h-11 rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 outline-none"
              />
              <Button variant="secondary" onClick={handleAddVideo} className="shrink-0">
                <Plus className="h-4 w-4" />
                Adicionar
              </Button>
            </div>
            {videoErro && (
              <p className="mt-2 text-xs text-red-300">{videoErro}</p>
            )}
          </>
        ) : (
          <p className="mt-2 text-xs text-slate-500">
            Usando os vídeos do catálogo. Ligue o interruptor para substituir.
          </p>
        )}
      </Card>

      <Card className="mb-4">
        <p className="text-sm font-semibold text-slate-300">
          Partituras e fotos
        </p>
        <p className="mt-1 text-xs leading-relaxed text-slate-500">
          PDF, imagem ou MIDI, até 10 MB cada. Limite na nuvem: 25 MB por
          arquivo.
        </p>

        {attachments.length > 0 && (
          <ul className="mt-3 space-y-2">
            {attachments.map((attachment) => (
              <li
                key={attachment.id}
                className="flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-950/60 px-3 py-2"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-slate-200">
                    {attachment.name}
                  </p>
                </div>
                <Button
                  variant="danger"
                  className="min-h-9 px-2"
                  onClick={() => handleRemoveAttachment(attachment.id)}
                  aria-label={`Remover ${attachment.name}`}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </li>
            ))}
          </ul>
        )}

        {newFiles.length > 0 && (
          <ul className="mt-3 space-y-2">
            {newFiles.map((file, index) => (
              <li
                key={`${file.name}-${index}`}
                className="flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-950/60 px-3 py-2"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-slate-200">
                    {file.name}
                  </p>
                </div>
                <Button
                  variant="danger"
                  className="min-h-9 px-2"
                  onClick={() => handleRemoveNewFile(index)}
                  aria-label={`Remover ${file.name}`}
                >
                  <X className="h-4 w-4" />
                </Button>
              </li>
            ))}
          </ul>
        )}

        <div className="mt-3">
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-700 bg-slate-950/60 px-3 py-2 text-sm text-slate-200">
            <Upload className="h-4 w-4" />
            Adicionar arquivos
            <input
              type="file"
              multiple
              accept="application/pdf,image/*,.mid,.midi"
              className="sr-only"
              onChange={handleFileChange}
            />
          </label>
        </div>
      </Card>

      <div className="flex flex-wrap gap-2">
        <Button onClick={handleSalvar} disabled={busy}>
          <Save className="h-4 w-4" />
          {busy ? "Salvando…" : "Salvar curadoria"}
        </Button>
        <Button variant="danger" onClick={handleVoltarPadrao} disabled={busy}>
          <Trash2 className="h-4 w-4" />
          Voltar ao padrão do catálogo
        </Button>
      </div>
    </div>
  );
}