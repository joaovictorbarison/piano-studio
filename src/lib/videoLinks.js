/**
 * Normalizador de links de vídeo (YouTube e Instagram).
 *
 * A comunidade aceita links colados de várias formas (watch, youtu.be,
 * shorts, live, embed, /p, /reel, /reels). Aqui a entrada é reduzida a um
 * formato canônico — assim o composer guarda um único formato e os players
 * só precisam lidar com ele.
 *
 * Formatos canônicos:
 * - YouTube: `https://www.youtube.com/watch?v=<11 chars>`
 * - Instagram: `https://www.instagram.com/<p|reel>/<shortcode>/`
 */

const ERRO_GENERICO = "Cole um link do YouTube ou do Instagram.";
const ERRO_YOUTUBE = "Link do YouTube inválido.";
const ERRO_INSTAGRAM = "Link do Instagram inválido.";

const YOUTUBE_HOSTS = new Set([
  "youtube.com",
  "www.youtube.com",
  "m.youtube.com",
  "youtu.be",
  "www.youtu.be",
]);

const INSTAGRAM_HOSTS = new Set(["instagram.com", "www.instagram.com"]);

/** ID de vídeo do YouTube: exatamente 11 caracteres. */
const YOUTUBE_ID = /^[A-Za-z0-9_-]{11}$/;

/** Shortcode do Instagram: de 11 a 30 caracteres. */
const INSTAGRAM_CODE = /^[A-Za-z0-9_-]{11,30}$/;

/**
 * Lê a entrada como URL http(s). Devolve `null` para texto solto, vazio ou
 * esquema não suportado.
 *
 * @param {unknown} input
 * @returns {URL|null}
 */
function analisarUrl(input) {
  const texto = typeof input === "string" ? input.trim() : "";

  if (!texto) return null;

  let url;

  try {
    url = new URL(texto);
  } catch {
    return null;
  }

  if (url.protocol !== "http:" && url.protocol !== "https:") return null;

  return url;
}

/**
 * Segmentos não vazios do path, na ordem.
 *
 * @param {string} pathname
 * @returns {string[]}
 */
function partesDoPath(pathname) {
  return pathname.split("/").filter(Boolean);
}

/**
 * Normaliza um link do YouTube para o formato watch canônico.
 *
 * @param {URL} url
 * @returns {{ ok: true, provider: "youtube", url: string } | { ok: false, error: string }}
 */
function normalizarYouTube(url) {
  const host = url.hostname.toLowerCase();

  if (host === "youtu.be" || host === "www.youtu.be") {
    const id = partesDoPath(url.pathname)[0];

    if (!id || !YOUTUBE_ID.test(id)) {
      return { ok: false, error: ERRO_YOUTUBE };
    }

    return {
      ok: true,
      provider: "youtube",
      url: `https://www.youtube.com/watch?v=${id}`,
    };
  }

  const partes = partesDoPath(url.pathname);
  const rota = (partes[0] ?? "").toLowerCase();
  let id = null;

  if (rota === "watch") {
    id = url.searchParams.get("v");
  } else if (rota === "shorts" || rota === "live" || rota === "embed") {
    id = partes[1] ?? null;
  } else {
    return { ok: false, error: ERRO_GENERICO };
  }

  if (!id || !YOUTUBE_ID.test(id)) {
    return { ok: false, error: ERRO_YOUTUBE };
  }

  return {
    ok: true,
    provider: "youtube",
    url: `https://www.youtube.com/watch?v=${id}`,
  };
}

/**
 * Normaliza um link do Instagram para `/p/<code>/` ou `/reel/<code>/`.
 * `/reels/` de entrada vira `/reel/`.
 *
 * @param {URL} url
 * @returns {{ ok: true, provider: "instagram", url: string } | { ok: false, error: string }}
 */
function normalizarInstagram(url) {
  const partes = partesDoPath(url.pathname);
  const tipo = (partes[0] ?? "").toLowerCase();

  if (tipo !== "p" && tipo !== "reel" && tipo !== "reels") {
    return { ok: false, error: ERRO_GENERICO };
  }

  const code = partes[1];

  if (!code || !INSTAGRAM_CODE.test(code)) {
    return { ok: false, error: ERRO_INSTAGRAM };
  }

  const tipoCanonico = tipo === "p" ? "p" : "reel";

  return {
    ok: true,
    provider: "instagram",
    url: `https://www.instagram.com/${tipoCanonico}/${code}/`,
  };
}

/**
 * Valida e normaliza um link de vídeo do YouTube ou do Instagram.
 *
 * @param {string} input
 * @returns {{ ok: true, provider: "youtube" | "instagram", url: string } | { ok: false, error: string }}
 */
export function normalizarLinkVideo(input) {
  const url = analisarUrl(input);

  if (!url) return { ok: false, error: ERRO_GENERICO };

  const host = url.hostname.toLowerCase();

  if (YOUTUBE_HOSTS.has(host)) return normalizarYouTube(url);
  if (INSTAGRAM_HOSTS.has(host)) return normalizarInstagram(url);

  return { ok: false, error: ERRO_GENERICO };
}

/**
 * Provedor de um link de vídeo canônico, ou `null` se não for reconhecido.
 *
 * @param {string} url
 * @returns {"youtube" | "instagram" | null}
 */
export function providerDoVideo(url) {
  const resultado = normalizarLinkVideo(url);

  return resultado.ok ? resultado.provider : null;
}

/**
 * O que a URL do YouTube pede: um vídeo (com o ID, talvez inválido) ou uma
 * playlist (`?list=`).
 *
 * @param {URL} url
 * @returns {{ tipo: "video", id: string } | { tipo: "lista" }}
 */
function alvoDoEmbed(url) {
  const host = url.hostname.toLowerCase();
  const partes = partesDoPath(url.pathname);

  if (host === "youtu.be" || host === "www.youtu.be") {
    return partes.length > 0
      ? { tipo: "video", id: partes[0] }
      : { tipo: "lista" };
  }

  const rota = (partes[0] ?? "").toLowerCase();

  if (rota === "watch") {
    const id = url.searchParams.get("v");

    return id !== null ? { tipo: "video", id } : { tipo: "lista" };
  }

  if (rota === "shorts" || rota === "live" || rota === "embed") {
    return { tipo: "video", id: partes[1] ?? "" };
  }

  return { tipo: "lista" };
}

/**
 * Monta o `src` do iframe do YouTube (ou `null` quando não há embed).
 *
 * Aceita vídeo (`?v=`) e playlist (`?list=`), como o player atual — inclusive
 * `/playlist?list=`, que já aparece nos vídeos de referência.
 *
 * @param {string} url
 * @returns {string|null}
 */
export function srcDoEmbed(url) {
  const analisada = analisarUrl(url);

  if (!analisada) return null;

  const host = analisada.hostname.toLowerCase();

  if (!YOUTUBE_HOSTS.has(host)) return null;

  const alvo = alvoDoEmbed(analisada);

  if (alvo.tipo === "video") {
    return YOUTUBE_ID.test(alvo.id)
      ? `https://www.youtube.com/embed/${alvo.id}?rel=0`
      : null;
  }

  const lista = analisada.searchParams.get("list");

  return lista
    ? `https://www.youtube.com/embed/videoseries?list=${encodeURIComponent(
        lista,
      )}`
    : null;
}
