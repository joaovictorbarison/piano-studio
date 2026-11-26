import test from "node:test";
import assert from "node:assert/strict";

import {
  normalizarLinkVideo,
  providerDoVideo,
  srcDoEmbed,
} from "./videoLinks.js";

test("normalizarLinkVideo: watch, youtu.be, shorts, live e embed viram watch canônico", () => {
  const id = "dQw4w9WgXcQ";
  const entradas = [
    `https://www.youtube.com/watch?v=${id}&t=30`,
    `https://youtu.be/${id}`,
    `https://www.youtube.com/shorts/${id}`,
    `https://www.youtube.com/live/${id}`,
    `https://www.youtube.com/embed/${id}`,
    `http://m.youtube.com/watch?v=${id}`,
  ];
  for (const entrada of entradas) {
    assert.deepEqual(normalizarLinkVideo(entrada), {
      ok: true,
      provider: "youtube",
      url: `https://www.youtube.com/watch?v=${id}`,
    });
  }
});

test("normalizarLinkVideo: p, reel e reels viram canônico do Instagram", () => {
  const code = "ABC123def45";
  const casos = [
    [`https://www.instagram.com/p/${code}/?igsh=abc`, `p`],
    [`https://instagram.com/reel/${code}/`, `reel`],
    [`https://www.instagram.com/reels/${code}`, `reel`],
  ];
  for (const [entrada, tipo] of casos) {
    assert.deepEqual(normalizarLinkVideo(entrada), {
      ok: true,
      provider: "instagram",
      url: `https://www.instagram.com/${tipo}/${code}/`,
    });
  }
});

test("normalizarLinkVideo: rejeita domínio outro, perfil, shortcode curto e texto solto", () => {
  for (const entrada of [
    "https://www.facebook.com/watch/?v=123",
    "https://www.instagram.com/algumperfil/",
    "https://www.instagram.com/p/abc/",
    "https://www.youtube.com/watch?v=curto",
    "não é link",
    "",
  ]) {
    const resultado = normalizarLinkVideo(entrada);
    assert.equal(resultado.ok, false);
    assert.match(resultado.error, /link|Link|YouTube|Instagram/);
  }
});

test("providerDoVideo: reconhece apenas os dois provedores canônicos", () => {
  assert.equal(providerDoVideo("https://www.youtube.com/watch?v=dQw4w9WgXcQ"), "youtube");
  assert.equal(providerDoVideo("https://www.instagram.com/reel/ABC123def45/"), "instagram");
  assert.equal(providerDoVideo("https://facebook.com/x"), null);
});

test("srcDoEmbed: monta iframe do YouTube e preserva playlist", () => {
  assert.equal(
    srcDoEmbed("https://www.youtube.com/watch?v=dQw4w9WgXcQ"),
    "https://www.youtube.com/embed/dQw4w9WgXcQ?rel=0",
  );
  assert.equal(
    srcDoEmbed("https://youtu.be/dQw4w9WgXcQ"),
    "https://www.youtube.com/embed/dQw4w9WgXcQ?rel=0",
  );
  assert.equal(
    srcDoEmbed("https://www.youtube.com/watch?list=PL123"),
    "https://www.youtube.com/embed/videoseries?list=PL123",
  );
  assert.equal(srcDoEmbed("https://www.instagram.com/p/ABC123def45/"), null);
});
