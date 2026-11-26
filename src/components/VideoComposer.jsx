/**
 * Composer isolado da Comunidade (textarea + link de vídeo).
 *
 * Fica fora da tela para poder ser renderizado em SSR sem depender do efeito
 * que resolve o `professorId`. O link é apenas validado aqui — o upload de
 * vídeo não existe; a URL canônica é enviada ao `criarPost`.
 *
 * @param {Object} props
 * @param {string} props.texto Texto do post.
 * @param {string} props.linkVideo Link colado pelo usuário.
 * @param {string} props.erroLink Erro de validação do link, quando houver.
 * @param {boolean} props.publicando Se a publicação está em andamento.
 * @param {(valor: string) => void} props.onChangeTexto Atualiza o texto.
 * @param {(valor: string) => void} props.onChangeLink Atualiza o link.
 * @param {() => void} props.onPublicar Publica o post.
 */

import { Send } from "lucide-react";

import { Button, Card } from "./ui.jsx";

export function VideoComposer({
  texto,
  linkVideo,
  erroLink,
  publicando,
  onChangeTexto,
  onChangeLink,
  onPublicar,
}) {
  return (
    <Card className="mb-4">
      <textarea
        value={texto}
        onChange={(event) => onChangeTexto(event.target.value)}
        placeholder="O que você quer compartilhar?"
        aria-label="Novo post"
        rows={3}
        className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 outline-none focus:border-amber-500"
      />
      <div className="mt-2">
        <label htmlFor="link-video" className="block text-xs font-medium text-slate-300">
          Link do vídeo (opcional)
        </label>
        <input
          id="link-video"
          type="url"
          value={linkVideo}
          onChange={(event) => onChangeLink(event.target.value)}
          placeholder="https://youtube.com/... ou https://instagram.com/reel/..."
          aria-describedby="ajuda-link-video"
          className="mt-1 min-h-11 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 outline-none focus:border-amber-500"
        />
        <p id="ajuda-link-video" className="mt-1 text-xs text-slate-500">
          Cole o link do vídeo que você subiu no YouTube ou no Instagram
        </p>
        {erroLink ? (
          <p role="alert" className="mt-1 text-xs text-red-300">
            {erroLink}
          </p>
        ) : null}
      </div>
      <Button
        onClick={onPublicar}
        disabled={publicando || (!texto.trim() && !linkVideo.trim())}
        className="mt-2 shrink-0"
      >
        <Send className="h-4 w-4" />
        {publicando ? "Publicando…" : "Publicar"}
      </Button>
    </Card>
  );
}
