/**
 * Tela "Minhas partituras": a biblioteca de partituras do repertório.
 *
 * Lista as peças do repertório com arquivo anexado (PDF, imagem ou MIDI),
 * com busca por título/compositor. Abrir uma peça leva ao detalhe dela,
 * onde a partitura pode ser lida em tela cheia.
 *
 * Nada é guardado aqui — a tela só lê `state.pieces`.
 */

import { useMemo, useState } from "react";
import { ArrowLeft, ChevronRight, FileText, Search } from "lucide-react";

import {
  Badge,
  Button,
  Card,
  EmptyState,
  PageHeader,
} from "../components/ui.jsx";
import {
  attachmentTypeLabel,
  formatAttachmentSize,
} from "../lib/attachments.js";
import { filterRepertoire, piecesWithAttachments } from "../lib/repertoire.js";

export function ScoresLibraryScreen({
  pieces = [],
  onOpenPiece,
  onOpenRepertoire,
  onBack,
}) {
  const [query, setQuery] = useState("");

  const attached = useMemo(() => piecesWithAttachments(pieces), [pieces]);
  const visible = useMemo(
    () => filterRepertoire(attached, { query }),
    [attached, query],
  );

  return (
    <div>
      <Button variant="ghost" onClick={onBack} className="mb-4">
        <ArrowLeft className="h-4 w-4" />
        Biblioteca
      </Button>

      <PageHeader
        eyebrow="Biblioteca"
        title="Minhas partituras"
        subtitle="As partituras que você anexou às suas peças, num só lugar. O arquivo fica só neste aparelho."
      />

      {attached.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="Nenhuma partitura anexada ainda"
          description="Abra uma peça do seu repertório e use “Escolher arquivo” para guardar o PDF ou a foto dela."
          action={
            <Button onClick={onOpenRepertoire}>Ir para Meu repertório</Button>
          }
        />
      ) : (
        <>
          <div className="relative mb-4 max-w-md">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Buscar por peça ou compositor"
              aria-label="Buscar partitura"
              className="min-h-11 w-full rounded-xl border border-slate-700 bg-slate-950/60 pl-10 pr-3 text-sm text-slate-100 outline-none placeholder:text-slate-600 focus:border-amber-500 focus:ring-4 focus:ring-amber-500/10"
            />
          </div>

          <p className="mb-2 text-[11px] text-slate-500">
            {visible.length}{" "}
            {visible.length === 1 ? "partitura anexada" : "partituras anexadas"}
          </p>

          {visible.length === 0 ? (
            <p className="rounded-xl border border-slate-800 px-3 py-4 text-center text-xs text-slate-500">
              Nenhuma partitura encontrada para “{query}”.
            </p>
          ) : (
            <div className="space-y-2">
              {visible.map((piece) => {
                const attachment = piece.attachment;

                return (
                  <button
                    key={piece.id}
                    type="button"
                    onClick={() => onOpenPiece(piece)}
                    className="group block w-full rounded-2xl text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500/60"
                  >
                    <Card className="flex items-center gap-3 transition group-hover:border-slate-700 group-hover:bg-slate-900">
                      <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-amber-500/20 bg-amber-500/10 text-amber-300">
                        <FileText className="h-5 w-5" aria-hidden="true" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="text-sm font-bold text-slate-100">
                            {piece.title}
                          </h2>
                          <Badge tone="slate">
                            {attachmentTypeLabel(attachment)}
                          </Badge>
                        </div>
                        <p className="mt-0.5 truncate text-xs leading-relaxed text-slate-400">
                          {attachment.name}
                          {formatAttachmentSize(attachment.size)
                            ? ` · ${formatAttachmentSize(attachment.size)}`
                            : ""}
                        </p>
                        {piece.composer ? (
                          <p className="mt-0.5 truncate text-[10px] text-slate-600">
                            {piece.composer}
                          </p>
                        ) : null}
                      </div>
                      <ChevronRight
                        className="h-4 w-4 shrink-0 text-slate-600 transition group-hover:text-slate-300"
                        aria-hidden="true"
                      />
                    </Card>
                  </button>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
}
