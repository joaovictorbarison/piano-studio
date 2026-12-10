import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { PD_PDFS } from "./pdScores.js";

const SCORES_DIR = fileURLToPath(new URL("../../public/scores/", import.meta.url));

test("todo PDF registrado existe em public/scores e é um PDF de verdade", () => {
  for (const [id, entry] of Object.entries(PD_PDFS)) {
    const file = `${SCORES_DIR}${id}.pdf`;

    assert.equal(
      entry.src,
      `/scores/${id}.pdf`,
      `${id}: src precisa apontar para o id da peça`,
    );
    assert.ok(
      existsSync(file),
      `${id}: arquivo ausente em public/scores — registre só PDFs que existem`,
    );
    assert.ok(
      statSync(file).size > 1000,
      `${id}: arquivo pequeno demais para ser uma partitura`,
    );

    const head = readFileSync(file).subarray(0, 5).toString("latin1");
    assert.equal(head, "%PDF-", `${id}: arquivo não começa com a assinatura %PDF-`);
  }
});

test("todo PDF registrado traz crédito, licença e fonte", () => {
  for (const [id, entry] of Object.entries(PD_PDFS)) {
    assert.ok(entry.credit?.trim(), `${id}: credit vazio`);
    assert.ok(entry.license?.trim(), `${id}: license vazio`);
    assert.ok(entry.licenseUrl?.startsWith("https://"), `${id}: licenseUrl inválida`);
    assert.ok(entry.sourceUrl?.startsWith("https://"), `${id}: sourceUrl inválida`);
    assert.ok(entry.composer?.trim(), `${id}: composer vazio`);
  }
});

test("as peças corrigidas nesta rodada estão registradas", () => {
  for (const id of [
    "com-que-roupa",
    "fita-amarela",
    "palpite-infeliz",
    "ultimo-desejo",
    "sapo-cururu",
    "terezinha-de-jesus",
    "o-cravo-e-a-rosa",
  ]) {
    assert.ok(PD_PDFS[id], `${id} deveria ter PDF registrado`);
  }
});
