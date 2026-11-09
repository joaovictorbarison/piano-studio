/**
 * Acompanhamento do metrônomo (F3).
 *
 * O metrônomo pode tocar sozinho, com uma bateria pronta ou com uma faixa
 * enviada pelo aluno. Nunca as duas ao mesmo tempo: esta normalização é a
 * única fonte de verdade sobre qual está ativa.
 */

import { getGroove } from "../data/grooveCatalog.js";

/**
 * Escolhe o tipo de acompanhamento a partir dos campos do metrônomo.
 *
 * Se por algum motivo houver bateria e faixa ao mesmo tempo, a faixa vence: o
 * aluno escolheu um arquivo próprio e ele deve ser respeitado.
 *
 * @param {{ grooveId?: string|null, audioTrackId?: string|null }} [metronome]
 * @returns {{ kind: "none"|"drum"|"track", id: string|null }}
 */
export function normalizeAccompaniment(metronome = {}) {
  const audioTrackId = String(metronome?.audioTrackId ?? "").trim();
  if (audioTrackId) return { kind: "track", id: audioTrackId };

  const grooveId = String(metronome?.grooveId ?? "").trim();
  if (grooveId) return { kind: "drum", id: grooveId };

  return { kind: "none", id: null };
}

/**
 * Texto curto para badges e histórico.
 *
 * @param {{
 *   grooveId?: string|null,
 *   audioTrackId?: string|null,
 *   audioTrackName?: string,
 *   audioTrackMode?: "original"|"follow",
 *   bpm?: number,
 *   signature?: string
 * }|null|undefined} metronome
 * @returns {string}
 */
export function describeAccompaniment(metronome) {
  const accompaniment = normalizeAccompaniment(metronome);

  if (accompaniment.kind === "track") {
    const name = String(metronome?.audioTrackName ?? "").trim() || "Faixa sem nome";
    const mode =
      metronome?.audioTrackMode === "follow"
        ? "segue o metrônomo"
        : "tempo original";

    return `Faixa: ${name} · ${mode}`;
  }

  if (accompaniment.kind === "drum") {
    const groove = getGroove(accompaniment.id);
    const name = groove?.name ?? "Bateria";
    const bpm = Number(metronome?.bpm);
    const signature = String(metronome?.signature ?? "4/4");
    const bpmLabel = Number.isFinite(bpm) && bpm > 0 ? `${bpm} BPM · ` : "";

    return `${name} · ${bpmLabel}${signature}`;
  }

  return "";
}
