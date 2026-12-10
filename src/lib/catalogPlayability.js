/**
 * Como uma peça do catálogo é apresentada no app.
 *
 * Três fontes alimentam o botão de partitura:
 * 1. padrões tocáveis (`patternId`) — notas caindo, modo espera, áudio;
 * 2. partituras eruditas embutidas (`ERUDITE_SCORES`) — MIDI do app;
 * 3. partituras em PDF (`PD_PDFS`) — scans em domínio público ou edição
 *    CC BY-SA do Instituto Musica Brasilis; leitura da imagem, sem notas
 *    caindo nem áudio do motor.
 *
 * Este helper unifica as três, devolvendo `null` quando a peça é protegida
 * ou não tem nada associado.
 */

import { getEruditeScore } from "../data/eruditeScores.js";
import { getPattern } from "../data/patterns/index.js";
import { getPdPdf } from "../data/pdScores.js";

/**
 * @param {Object} item  Card do catálogo (`kind: "catalog"`) ou peça própria.
 * @returns {null |
 *   { kind: "pattern", patternId: string } |
 *   { kind: "score", catalogId: string } |
 *   { kind: "pdf", catalogId: string, src: string, credit: string, license: string, licenseUrl: string, sourceUrl: string, year: number|null, composer: string }}
 */
export function getCatalogPlayback(item) {
  if (!item || typeof item !== "object") return null;

  if (item.patternId && getPattern(item.patternId)) {
    return { kind: "pattern", patternId: item.patternId };
  }

  // A peça pessoal usa `id` gerado e guarda o id do catálogo em `catalogId`.
  const catalogId = item.catalogId ?? item.id;

  if (catalogId && getEruditeScore(catalogId)) {
    return { kind: "score", catalogId };
  }

  const pdPdf = getPdPdf(catalogId);
  if (pdPdf) {
    return {
      kind: "pdf",
      catalogId,
      src: pdPdf.src,
      credit: pdPdf.credit,
      license: pdPdf.license,
      licenseUrl: pdPdf.licenseUrl,
      sourceUrl: pdPdf.sourceUrl,
      year: pdPdf.year,
      composer: pdPdf.composer,
    };
  }

  return null;
}
