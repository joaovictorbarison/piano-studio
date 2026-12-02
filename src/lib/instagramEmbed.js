/**
 * oEmbed do Instagram (F7D): montagem da URL, higienização do HTML devolvido
 * e decisão entre embed e link externo.
 *
 * A resposta do oEmbed é usada apenas em memória — nada dela é gravado no
 * Supabase ou no localStorage. A cota é de 1.000 requisições por hora e o
 * endpoint não exige token.
 */

const OEMBED_URL = "https://graph.facebook.com/v27.0/instagram_oembed";

/** Remove qualquer `<script>...</script>`, inclusive com atributos. */
const SCRIPT_RE = /<script\b[^>]*>[\s\S]*?<\/script\s*>/gi;

/**
 * URL do oEmbed oficial, sem token, com o script omitido e largura fixa.
 *
 * @param {string} url URL canônica do post/reel.
 * @returns {string}
 */
export function urlDoOEmbed(url) {
  return `${OEMBED_URL}?url=${encodeURIComponent(url)}&omitscript=true&maxwidth=658`;
}

/**
 * Extrai o shortcode de uma URL do Instagram (p, reel ou tv).
 *
 * @param {string} url URL canônica do post/reel.
 * @returns {string | null}
 */
export function extrairShortcode(url) {
  const match = String(url).match(
    /instagram\.com\/(?:p|reel|tv)\/([A-Za-z0-9_-]{11,})/,
  );
  return match ? match[1] : null;
}

/**
 * URL do embed do Instagram em iframe (sem injetar HTML externo).
 *
 * @param {string} url URL canônica do post/reel.
 * @returns {string | null}
 */
export function urlDoEmbedIframe(url) {
  const shortcode = extrairShortcode(url);
  if (!shortcode) return null;
  return `https://www.instagram.com/p/${shortcode}/embed/`;
}

/**
 * Só deixa passar HTML que realmente parece um embed do Instagram, sem
 * nenhum `<script>` (o script de embed é carregado pelo próprio componente).
 *
 * @param {unknown} html
 * @returns {string|null}
 */
export function htmlSeguro(html) {
  if (typeof html !== "string") return null;

  const semScripts = html.replace(SCRIPT_RE, "");

  return semScripts.includes("instagram-media") ? semScripts : null;
}

/**
 * Traduz a resposta do oEmbed em embed ou fallback.
 *
 * @param {number} status
 * @param {unknown} body
 * @returns {{ estado: "embed", html: string } | { estado: "fallback" }}
 */
export function resultadoDoOEmbed(status, body) {
  if (status !== 200 || !body || typeof body !== "object") {
    return { estado: "fallback" };
  }

  const html = htmlSeguro(body.html);

  return html === null ? { estado: "fallback" } : { estado: "embed", html };
}
