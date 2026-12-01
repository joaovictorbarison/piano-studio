/**
 * Card de "Vídeos de referência" (F5-04).
 *
 * Mostra os vídeos curtos sugeridos para o padrão ou para a peça aberta. São
 * sempre links externos: abrem numa aba nova e o app não empuxa nem garante
 * a disponibilidade. Cada item mostra a fonte e o crédito do canal, para o
 * aluno conferir a origem. Abaixo da lista, reproduz o primeiro vídeo
 * embutido (player do YouTube).
 *
 * @param {Object} props
 * @param {Array<{ id: string, title: string, url: string, credit: string, source: string }>} props.videos
 *   Sugestões curadas para o padrão — vazia ou nula, nada é mostrado.
 */

import { ExternalLink, Video } from "lucide-react";

import { Badge, Card } from "../components/ui.jsx";
import { YouTubePlayer } from "../components/YouTubePlayer.jsx";

export function ReferenceVideos({ videos, origin = null }) {
  if (!videos || videos.length === 0) return null;

  return (
    <Card className="mt-4">
      <div className="flex items-center gap-2">
        <Video className="h-4 w-4 text-slate-500" />
        <p className="text-sm font-semibold text-slate-300">
          Vídeos de referência
        </p>
        {origin ? <Badge tone="blue">{origin}</Badge> : null}
      </div>

      <p className="mt-1 text-xs leading-relaxed text-slate-500">
        Sugestões curadas — links externos do YouTube, com fonte e crédito.
      </p>

      <ul className="mt-3 space-y-2">
        {videos.map((video) => (
          <li
            key={video.id}
            className="flex flex-col gap-1 sm:flex-row sm:items-center"
          >
            <a
              href={video.url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-11 items-center gap-2 truncate rounded-lg text-xs font-medium text-sky-300 transition hover:underline"
            >
              <ExternalLink className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{video.title}</span>
            </a>
            <span className="text-[11px] text-slate-500">
              {video.source} · {video.credit}
            </span>
          </li>
        ))}
      </ul>

      {videos[0] ? <YouTubePlayer url={videos[0].url} /> : null}

      <p className="mt-2 text-[11px] leading-relaxed text-slate-600">
        Link de terceiros — abrem no YouTube em outra aba. A disponibilidade
        depende do canal que publicar.
      </p>
    </Card>
  );
}
