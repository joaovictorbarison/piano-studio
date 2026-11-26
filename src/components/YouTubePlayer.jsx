/**
 * Player embutido do YouTube (F5-04).
 *
 * Incorpora o player de um vídeo do YouTube dentro do app (iframe). O vídeo
 * não é carregado como arquivo — reproduz via embed. Termos e condições de
 * uso do YouTube se aplicam.
 *
 * @param {Object} props
 * @param {string} props.url URL do vídeo (YouTube).
 */

import { srcDoEmbed } from "../lib/videoLinks.js";

export function YouTubePlayer({ url }) {
  const src = srcDoEmbed(url);

  if (!src) return null;

  return (
    <div className="mt-3">
      <iframe
        title="Player de vídeo do YouTube"
        src={src}
        width="100%"
        className="aspect-video w-full rounded-xl border border-slate-800 bg-black"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
        allowFullScreen
        referrerPolicy="strict-origin-when-cross-origin"
      />
      <p className="mt-1.5 text-[11px] leading-relaxed text-slate-600">
        Player embutido do YouTube — términos e condições de uso do YouTube
        se aplicam.
      </p>
    </div>
  );
}
