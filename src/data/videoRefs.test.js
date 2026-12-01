import test from "node:test";
import assert from "node:assert/strict";

import { PIECE_CATALOG } from "./pieceCatalog.js";
import {
  VIDEO_REFERENCES_BY_PIECE,
  VIDEO_REFERENCES_BY_PATTERN,
  VIDEO_REFERENCES_BY_LEVADA,
} from "./videoRefs.js";
import { srcDoEmbed } from "../lib/videoLinks.js";

const COLECOES = [
  ["peças", VIDEO_REFERENCES_BY_PIECE],
  ["padrões", VIDEO_REFERENCES_BY_PATTERN],
  ["levadas", VIDEO_REFERENCES_BY_LEVADA],
];

test("toda peça do catálogo tem ao menos um vídeo de referência", () => {
  const semVideo = PIECE_CATALOG.filter(
    (piece) => !(VIDEO_REFERENCES_BY_PIECE[piece.id]?.length),
  ).map((piece) => piece.id);

  assert.deepEqual(semVideo, []);
});

test("vídeos curados têm campos completos, URL do YouTube e ids únicos", () => {
  for (const [nome, colecao] of COLECOES) {
    for (const [chave, videos] of Object.entries(colecao)) {
      assert.ok(Array.isArray(videos) && videos.length > 0, `${nome}: ${chave}`);
      const ids = new Set();

      for (const video of videos) {
        for (const campo of ["id", "title", "url", "credit", "source"]) {
          assert.ok(video[campo]?.trim(), `${nome}/${chave}: ${campo}`);
        }
        assert.equal(video.source, "YouTube", `${nome}/${chave}: fonte`);
        assert.ok(srcDoEmbed(video.url), `${nome}/${chave}: URL ${video.url}`);
        assert.ok(!ids.has(video.id), `${nome}/${chave}: id repetido ${video.id}`);
        ids.add(video.id);
      }
    }
  }
});
