/**
 * Contexto de áudio compartilhado do app.
 *
 * Por que um único `AudioContext` para o app inteiro?
 * Porque o navegador móvel limita quantos contextos de áudio podem existir
 * ao mesmo tempo e só deixa o som passar depois de um gesto do usuário, com
 * um `resume()` por gesto. Se cada tela criasse o seu, o celular tocaria
 * dois contextos e o segundo nasceria suspenso, sem som, até o próximo
 * toque na tela.
 *
 * Este módulo é o dono do contexto: o metrônomo, o player de bateria e (mais
 * adiante) a partitura tocável usam sempre o mesmo.
 *
 * Quem pede o contexto recebe `null` em vez de uma exceção quando o
 * navegador não tem Web Audio — assim o chamador decide o que fazer
 * (normalmente, apenas não toca som).
 */

import { disposePianoOutput, resetPianoOutputForTests } from "./pianoOutput.js";

/** O contexto compartilhado do app (`null` enquanto não foi criado). */
let contexto = null;

/**
 * `true` depois de `closeAudioContext()`.
 *
 * O contexto encerrado não volta: o áudio do app acabou. Quem precisar de
 * áudio de novo tem de recomeçar o app.
 */
let audioEncerrado = false;

/**
 * Devolve o contexto de áudio compartilhado, criando-o na primeira chamada.
 *
 * @returns {AudioContext|null} `null` se o navegador não oferece Web Audio.
 */
export function getAudioContext() {
  if (audioEncerrado) return null;

  if (contexto) return contexto;

  const AudioContextClass =
    globalThis.AudioContext ?? globalThis.webkitAudioContext;

  if (!AudioContextClass) return null;

  contexto = new AudioContextClass();

  return contexto;
}

/**
 * Devolve o contexto compartilhado já rodando.
 *
 * Navegadores móveis só liberam o áudio depois de um gesto do usuário; por
 * isso quem chama precisa estar num clique/toque. Se o navegador recusar o
 * `resume`, devolvemos o contexto assim mesmo: o som pode não sair, mas
 * nada quebra.
 *
 * @returns {Promise<AudioContext|null>} `null` se o navegador não oferece Web Audio.
 */
export async function resumeAudioContext() {
  const ctx = getAudioContext();

  if (!ctx) return null;

  try {
    await ctx.resume();
  } catch {
    // Se o navegador recusar, ainda tentamos agendar; o som pode não sair.
  }

  return ctx;
}

/**
 * Fecha o contexto compartilhado e encerra o áudio do app.
 *
 * É o encerramento do app, não o de uma tela: fechar o contexto enquanto
 * outra parte do app ainda toca mataria o som dela. Depois daqui,
 * `getAudioContext()` devolve `null` — o app precisa recomeçar para ter
 * áudio de novo.
 *
 * @returns {void}
 */
export function closeAudioContext() {
  const ctx = contexto;

  contexto = null;
  audioEncerrado = true;

  if (!ctx) return;

  // Desmonta a cadeia de saída do piano deste contexto (sem tocar em
  // metrônomo/AudioTrack/bateria, que não passam por `pianoOutput`).
  try {
    disposePianoOutput(ctx);
  } catch {
    // Não pode impedir o encerramento.
  }

  try {
    ctx.close().catch(() => {});
  } catch {
    // O contexto pode já estar fechado; não é um problema.
  }
}

/**
 * Limpa o singleton **sem** fechar o contexto.
 *
 * Só para teste: o `node:test` roda fora do navegador e precisa recomeçar
 * do zero sem deixar um contexto "aberto" pendurado.
 *
 * @returns {void}
 */
export function resetAudioContextForTests() {
  contexto = null;
  audioEncerrado = false;
  resetPianoOutputForTests();
}
