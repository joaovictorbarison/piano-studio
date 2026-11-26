import test from "node:test";
import assert from "node:assert/strict";

import {
  urlDoOEmbed,
  htmlSeguro,
  resultadoDoOEmbed,
} from "./instagramEmbed.js";

test("urlDoOEmbed: usa a versão atual com omitscript e maxwidth 658", () => {
  assert.equal(
    urlDoOEmbed("https://www.instagram.com/reel/ABC123def45/"),
    "https://graph.facebook.com/v27.0/instagram_oembed?url=https%3A%2F%2Fwww.instagram.com%2Freel%2FABC123def45%2F&omitscript=true&maxwidth=658",
  );
});

test("htmlSeguro: remove script e rejeita HTML sem instagram-media", () => {
  const html = '<blockquote class="instagram-media">oi</blockquote><script>alert(1)</script>';
  assert.equal(htmlSeguro(html), '<blockquote class="instagram-media">oi</blockquote>');
  assert.equal(htmlSeguro("<p>qualquer coisa</p>"), null);
});

test("htmlSeguro: rejeita HTML cujo instagram-media só aparece dentro de script", () => {
  assert.equal(htmlSeguro("<script>var marca = 'instagram-media';</script>"), null);
});

test("resultadoDoOEmbed: erro HTTP ou HTML inesperado cai no fallback", () => {
  assert.deepEqual(resultadoDoOEmbed(400, { error: { message: "private" } }), { estado: "fallback" });
  assert.deepEqual(resultadoDoOEmbed(200, { html: "<p>outro</p>" }), { estado: "fallback" });
  assert.deepEqual(resultadoDoOEmbed(200, { html: '<blockquote class="instagram-media">x</blockquote>' }), {
    estado: "embed",
    html: '<blockquote class="instagram-media">x</blockquote>',
  });
});
