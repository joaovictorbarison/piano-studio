/**
 * Visualizador de partitura anexada (PDF ou foto).
 *
 * O PDF é desenhado pelo próprio app com a biblioteca pdf.js — nada de
 * depender do plugin de PDF do navegador, que pode não existir (o arquivo
 * fica só neste aparelho, e a leitura da partitura precisa funcionar em
 * qualquer lugar). A biblioteca só é baixada quando o aluno abre um PDF
 * anexado (import dinâmico); o restante do app não paga esse peso.
 *
 * Em **tela cheia**, o mesmo conteúdo abre num overlay que cobre a tela
 * inteira — útil na hora de praticar.
 */

import { useEffect, useRef, useState } from "react";
import {
  ExternalLink,
  FileWarning,
  Maximize2,
  Minimize2,
} from "lucide-react";

import { loadAttachment, isMidiAttachmentName } from "../lib/attachments.js";

// pdf.js sob demanda — o bundle principal não engorda.
let pdfjsPromise = null;
function loadPdfjs() {
  if (!pdfjsPromise) {
    pdfjsPromise = Promise.all([
      import("pdfjs-dist/build/pdf.mjs"),
      import("pdfjs-dist/build/pdf.worker.min.mjs?url"),
    ]).then(([pdfjs, worker]) => {
      pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
      return pdfjs;
    });
  }
  return pdfjsPromise;
}

/** Desenha uma página do PDF num canvas, nítida em telas retina. */
function PdfPage({ doc, pageNumber, widthRef }) {
  const canvasRef = useRef(null);
  const cancelledRef = useRef(false);

  useEffect(() => {
    if (!doc) return undefined;

    cancelledRef.current = false;

    (async () => {
      const page = await doc.getPage(pageNumber);
      if (cancelledRef.current || !canvasRef.current) return;

      const unscaled = page.getViewport({ scale: 1 });
      const cssWidth = Math.min(widthRef.current?.clientWidth || 800, 1100);
      const dpr = window.devicePixelRatio || 1;
      const scale = (cssWidth / unscaled.width) * dpr;
      const viewport = page.getViewport({ scale });

      const canvas = canvasRef.current;
      canvas.width = Math.floor(viewport.width);
      canvas.height = Math.floor(viewport.height);
      await page.render({
        canvasContext: canvas.getContext("2d"),
        viewport,
      }).promise;
    })().catch(() => {
      // Erros de desenho já aconteceram no carregamento do documento — aqui
      // deixamos a página em branco em vez de derrubar a tela.
    });

    return () => {
      cancelledRef.current = true;
    };
  }, [doc, pageNumber, widthRef]);

  return (
    <canvas
      ref={canvasRef}
      className="block w-full rounded-lg bg-white"
      role="img"
      aria-label={`Página ${pageNumber} da partitura`}
    />
  );
}

/**
 * @param {{ id: string, name?: string, type?: string, size?: number }|null|undefined} attachment
 * @param {string} [title] Nome exibido no cabeçalho (ex.: título da peça).
 * @param {string} [heightClassName] Altura do visualizador inline.
 */
export function ScoreViewer({
  attachment,
  title,
  heightClassName = "h-[60vh]",
}) {
  const attachmentId = attachment?.id ?? null;
  const isMidi = isMidiAttachmentName(attachment?.name);
  const isImage = String(attachment?.type ?? "").startsWith("image/");
  const displayName = title || attachment?.name || "Partitura";

  const [imgUrl, setImgUrl] = useState(null);
  const [openUrl, setOpenUrl] = useState(null);
  const [pdfDoc, setPdfDoc] = useState(null);
  const [numPages, setNumPages] = useState(0);
  const [loading, setLoading] = useState(() => Boolean(attachmentId));
  const [error, setError] = useState("");
  const [fullscreen, setFullscreen] = useState(false);

  const scrollRef = useRef(null);
  const cancelledRef = useRef(false);

  useEffect(() => {
    if (!attachmentId) return undefined;

    cancelledRef.current = false;
    const created = { url: null, task: null };

    (async () => {
      const result = await loadAttachment(attachmentId);
      if (cancelledRef.current) return;

      if (!result.ok) {
        setError(result.error || "Não consegui abrir o arquivo deste aparelho.");
        setLoading(false);
        return;
      }

      if (isImage) {
        created.url = URL.createObjectURL(result.blob);
        setImgUrl(created.url);
        setOpenUrl(created.url);
        setLoading(false);
        return;
      }

      // PDF: cria a URL (para "Nova aba") e desenha com pdf.js.
      created.url = URL.createObjectURL(result.blob);
      setOpenUrl(created.url);

      try {
        const data = await result.blob.arrayBuffer();
        const pdfjs = await loadPdfjs();
        const task = pdfjs.getDocument({ data });
        created.task = task;
        const loaded = await task.promise;
        if (cancelledRef.current) {
          task.destroy().catch(() => {});
          return;
        }
        setPdfDoc(loaded);
        setNumPages(loaded.numPages);
        setLoading(false);
      } catch (err) {
        if (cancelledRef.current) return;
        setError(
          err instanceof Error ? err.message : "Não consegui desenhar o PDF.",
        );
        setLoading(false);
      }
    })();

    return () => {
      cancelledRef.current = true;
      if (created.url) URL.revokeObjectURL(created.url);
      if (created.task) created.task.destroy().catch(() => {});
    };
  }, [attachmentId, isImage]);

  // No overlay, o aluno fecha com o botão ou com Escape.
  useEffect(() => {
    if (!fullscreen) return undefined;

    const handleKey = (event) => {
      if (event.key === "Escape") setFullscreen(false);
    };

    window.addEventListener("keydown", handleKey);
    document.body.style.overflow = "hidden";

    return () => {
      window.removeEventListener("keydown", handleKey);
      document.body.style.overflow = "";
    };
  }, [fullscreen]);

  if (!attachment || isMidi) return null;

  const body = error ? (
    <div className="flex h-full flex-col items-center justify-center gap-2 px-6 text-center">
      <FileWarning className="h-6 w-6 text-red-300" aria-hidden="true" />
      <p className="text-sm font-semibold text-red-200">{error}</p>
    </div>
  ) : loading ? (
    <div className="flex h-full items-center justify-center">
      <p className="text-xs text-slate-500">Abrindo partitura…</p>
    </div>
  ) : imgUrl ? (
    <img
      src={imgUrl}
      alt={`Partitura anexada: ${attachment.name || displayName}`}
      className="block h-full w-full bg-slate-950 object-contain"
    />
  ) : pdfDoc ? (
    <div
      ref={scrollRef}
      className="h-full overflow-auto bg-slate-800 p-2"
      aria-label="Páginas da partitura"
    >
      <div className="mx-auto max-w-4xl space-y-2">
        {Array.from({ length: numPages }, (_, index) => (
          <PdfPage
            key={index + 1}
            doc={pdfDoc}
            pageNumber={index + 1}
            widthRef={scrollRef}
          />
        ))}
      </div>
    </div>
  ) : null;

  if (fullscreen) {
    return (
      <div
        className="fixed inset-0 z-[70] flex flex-col bg-slate-950"
        role="dialog"
        aria-modal="true"
        aria-label={`Partitura: ${displayName}`}
      >
        <header className="flex shrink-0 items-center gap-3 border-b border-slate-800 px-4 py-2">
          <p className="min-w-0 flex-1 truncate text-sm font-semibold text-slate-100">
            {displayName}
          </p>
          <button
            type="button"
            onClick={() => setFullscreen(false)}
            autoFocus
            className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-slate-700 bg-slate-800 px-3 text-sm font-semibold text-slate-100 transition hover:bg-slate-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500/60"
          >
            <Minimize2 className="h-4 w-4" aria-hidden="true" />
            Fechar
          </button>
        </header>
        <div className="min-h-0 flex-1">{body}</div>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <p className="min-w-0 truncate text-[10px] font-bold uppercase tracking-[0.16em] text-slate-500">
          {displayName}
        </p>
        <div className="flex shrink-0 items-center gap-2">
          {openUrl ? (
            <a
              href={openUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-slate-800 px-2 text-[11px] font-semibold text-slate-400 transition hover:text-slate-200"
            >
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              Nova aba
            </a>
          ) : null}
          <button
            type="button"
            onClick={() => setFullscreen(true)}
            aria-label="Abrir partitura em tela cheia"
            className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-500/10 px-2 text-[11px] font-semibold text-amber-200 transition hover:bg-amber-500/20"
          >
            <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
            Tela cheia
          </button>
        </div>
      </div>
      <div
        className={`${heightClassName} overflow-hidden rounded-xl border border-slate-800 bg-slate-800`}
      >
        {body}
      </div>
    </div>
  );
}
