/**
 * Player do Instagram (F7D).
 *
 * Busca o embed via oEmbed oficial e injeta somente o HTML higienizado. Se a
 * conta for privada, o Story não existir ou o embed estiver desativado, o
 * componente mostra um link externo — nunca um card vazio. Nenhum dado da
 * resposta é persistido.
 *
 * @param {Object} props
 * @param {string} props.url URL canônica do post/reel do Instagram.
 */

import { useEffect, useState } from "react";

import { resultadoDoOEmbed, urlDoOEmbed } from "../lib/instagramEmbed.js";
import { providerDoVideo } from "../lib/videoLinks.js";

export function InstagramPlayer({ url }) {
  const [estado, setEstado] = useState({ estado: "carregando" });
  const [urlCarregada, setUrlCarregada] = useState(url);

  // Se o post mudar de baixo do mesmo componente, não mostramos o embed
  // anterior enquanto a nova URL não é buscada.
  if (urlCarregada !== url) {
    setUrlCarregada(url);
    setEstado({ estado: "carregando" });
  }

  useEffect(() => {
    const controlador = new AbortController();

    async function carregar() {
      try {
        const resposta = await fetch(urlDoOEmbed(url), {
          signal: controlador.signal,
        });

        if (!resposta.ok) {
          if (!controlador.signal.aborted) setEstado({ estado: "fallback" });
          return;
        }

        const corpo = await resposta.json();
        if (controlador.signal.aborted) return;

        setEstado(resultadoDoOEmbed(resposta.status, corpo));
      } catch (erro) {
        if (erro?.name === "AbortError" || controlador.signal.aborted) return;
        setEstado({ estado: "fallback" });
      }
    }

    carregar();

    return () => controlador.abort();
  }, [url]);

  useEffect(() => {
    if (estado.estado !== "embed" || typeof document === "undefined") return;

    if (!document.getElementById("instagram-embed-js")) {
      const script = document.createElement("script");
      script.id = "instagram-embed-js";
      script.src = "https://www.instagram.com/embed.js";
      script.async = true;
      document.body.appendChild(script);
    }

    window.instgrm?.Embeds?.process();
  }, [estado]);

  const rotuloLink =
    providerDoVideo(url) === "youtube" ? "Abrir no YouTube" : "Abrir no Instagram";

  if (estado.estado === "carregando") {
    return (
      <div className="mt-3 rounded-xl border border-slate-800 bg-slate-950/40 p-3">
        <p aria-live="polite" className="text-xs text-slate-400">
          Carregando vídeo do Instagram
        </p>
      </div>
    );
  }

  if (estado.estado === "fallback") {
    return (
      <div className="mt-3 rounded-xl border border-slate-800 bg-slate-950/40 p-3">
        <p aria-live="polite" className="text-xs text-slate-400">
          Não foi possível embutir este vídeo.
        </p>
        <a
          className="mt-2 inline-flex text-xs text-indigo-300 underline hover:text-indigo-200"
          href={url}
          target="_blank"
          rel="noopener noreferrer"
        >
          {rotuloLink}
        </a>
      </div>
    );
  }

  return (
    <div className="mt-3">
      <div
        className="rounded-xl border border-slate-800 bg-slate-950/40 p-2"
        dangerouslySetInnerHTML={{ __html: estado.html }}
      />
      <p aria-live="polite" className="mt-1.5 text-xs text-slate-500">
        Player embutido do Instagram — termos e condições do Instagram se
        aplicam.
      </p>
    </div>
  );
}
