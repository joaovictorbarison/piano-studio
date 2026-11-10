/**
 * Sintetizador de piano de fallback (motor de partitura — Lote 1).
 *
 * Por que um sintetizador?
 * Porque o app vai ter um banco de amostras reais de piano, mas ele não
 * pode ser a única fonte de som: uma amostra que falta, uma nota fora da
 * faixa amostrada ou um app aberto pela primeira vez sem internet deixariam
 * o aluno **sem som nenhum**. O sintetizador é a rede de segurança: ele
 * sempre entrega uma nota audível, mesmo quando a amostra não pode.
 *
 * O módulo tem duas metades bem diferentes:
 * - a metade **pura** (`synthVoice`) calcula os parâmetros da voz —
 *   parciais, ataque, decaimento e frequência — sem tocar em Web Audio.
 *   É ela que o `node:test` exercita, já que no Node não existe
 *   `AudioContext`;
 * - a metade **impura** (`playSynthNote`) agenda o som no contexto
 *   compartilhado do app.
 */

import { getAudioContext } from "./audioContext.js";
import { MAX_MIDI, MIN_MIDI } from "./pattern.js";

/**
 * As parciais da voz: a fundamental e duas harmônicas superiores.
 *
 * São elas que fazem a nota soar como uma corda golpeada e não como um
 * bipe: a fundamental dá o corpo, as duas superiores dão o brilho da
 * corda. Os ganhos caem rápido (0,35 e 0,12) porque as harmônicas
 * superiores são bem mais fracas que a fundamental num piano de verdade.
 */
const PARTIALS = [
  { ratio: 1, gain: 1 },
  { ratio: 2, gain: 0.35 },
  { ratio: 3, gain: 0.12 },
];

/** Ataque da voz, em segundos: 5 ms, porque o ataque de um piano é rápido. */
const ATTACK = 0.005;

/** Decaimento máximo (nota mais grave) e mínimo (nota mais aguda), em segundos. */
const MAX_DECAY = 2.6;
const MIN_DECAY = 0.7;

/** Velocidade usada quando o chamador não informa nenhuma. */
const DEFAULT_VELOCITY = 0.8;

/**
 * `true` quando a altura está na faixa do piano (A0 a C8).
 *
 * Serve para decidir quando a amostra real pode ser usada e quando o
 * sintetizador tem de assumir.
 *
 * @param {number} midi
 * @returns {boolean}
 */
export function isMidiInPianoRange(midi) {
  return midi >= MIN_MIDI && midi <= MAX_MIDI;
}

/**
 * Calcula os parâmetros da voz sintetizada de uma nota.
 *
 * O decaimento depende da altura: as notas graves duram mais que as
 * agudas, como num piano de verdade (a corda grave é mais pesada e demora
 * mais a se silenciar).
 *
 * @param {number} midi
 * @returns {{
 *   frequency: number,
 *   partials: Array<{ ratio: number, gain: number }>,
 *   attack: number,
 *   decay: number
 * }}
 */
export function synthVoice(midi) {
  // Afinação padrão: A4 (MIDI 69) = 440 Hz, um semitom por degrau.
  const frequency = 440 * 2 ** ((midi - 69) / 12);

  const decaimento = MAX_DECAY - ((midi - MIN_MIDI) / (MAX_MIDI - MIN_MIDI)) * 1.9;
  const decay = Math.min(MAX_DECAY, Math.max(MIN_DECAY, decaimento));

  return {
    frequency,
    // Cópia das parciais: quem chama pode guardar a voz sem medo de
    // mexer na tabela do módulo.
    partials: PARTIALS.map((parcial) => ({ ...parcial })),
    attack: ATTACK,
    decay,
  };
}

/**
 * Agenda uma nota sintetizada no contexto de áudio compartilhado.
 *
 * Se o navegador não tiver Web Audio, a função não faz nada: é a rede de
 * segurança do app, e ela não pode virar um erro na tela.
 *
 * @param {number} midi
 * @param {{ velocity?: number, when?: number }} [options]
 * @param {number} [options.velocity] Volume da nota (0 a 1).
 * @param {number} [options.when] Atraso, em segundos, a partir de agora.
 * @returns {void}
 */
export function playSynthNote(midi, { velocity = DEFAULT_VELOCITY, when = 0 } = {}) {
  const ctx = getAudioContext();

  if (!ctx) return;

  const voz = synthVoice(midi);
  const inicio = ctx.currentTime + when;
  const fim = inicio + voz.attack + voz.decay;

  // O envelope mora num único GainNode: ataque linear de 5 ms e queda
  // exponencial até o silêncio. A rampa exponencial não pode terminar em
  // zero (o navegador recusa), então ela para num valor inaudível.
  const envelope = ctx.createGain();
  envelope.gain.setValueAtTime(0, inicio);
  envelope.gain.linearRampToValueAtTime(1, inicio + voz.attack);
  envelope.gain.exponentialRampToValueAtTime(0.0001, fim);
  envelope.connect(ctx.destination);

  for (const parcial of voz.partials) {
    const oscilador = ctx.createOscillator();
    const ganho = ctx.createGain();

    // Onda senoidal: com as três parciais somadas, o timbre fica perto de
    // uma corda golpeada.
    oscilador.type = "sine";
    oscilador.frequency.setValueAtTime(voz.frequency * parcial.ratio, inicio);
    ganho.gain.value = parcial.gain * velocity;

    oscilador.connect(ganho);
    ganho.connect(envelope);

    oscilador.start(inicio);
    oscilador.stop(fim);
  }
}
