/**
 * Posição da linha laranja de avanço no pentagrama (strip) — lógica pura.
 *
 * A linha avança com **velocidade constante sincronizada ao tempo real** da
 * música: `currentStep` (passo real-time; não é arredondado; **fracionário
 * permitido**; p.ex. vindo de `stepAtTime(pattern, bpm, elapsedMs / 1000)`)
 * é convertido em pixels sem arredondar e sem transição CSS, por
 * **interpolação linear contínua** entre as chaves inteiras de `stepX`
 * (`noteElements`/`stepX` indexam passos inteiros; aqui interpolamos a fração).
 *
 * - **Sem `Math.round`**: passo fracionário vira posição fracionária.
 * - **Sem acelerar/desacelerar**: em stepping uniforme (Δpasso/Δt constante e
 *   `stepX` uniforme por passo), Δx/Δt é constante. A interpolação linear é
 *   exatamente o que remove "trava-e-salta" de arredondar + a transição CSS
 *   fixa de 0.16s que mascarava a sincronização real-time.
 * - **Pausa**: se `currentStep` não avança (modo Esperar / pausa), `x` não
 *   avança. Constante entre uma espera e outra enquanto `currentStep` corre.
 * - **Vazio → `null`**: sem chaves utilizáveis, o chamador usa o fallback
 *   linear por `progress`.
 *
 * Honestidade: velocidade px/s **estritamente** constante requer `stepX`
 * (px/passo) **e** `step→time` (s/passo) uniformes; com layout de duração
 * variável/swing, `stepX[n+1]-stepX[n]` e o tempo por passo não são uniformes,
 * então px/s instantâneo varia — mas **nada aqui arredonda nem amortece**, e a
 * posição permanece sincronizada ao tempo real. Não se afirma px/s constante
 * sem medição (smoke).
 *
 * Não acelera/desacelera por conta própria e não toca VexFlow/DOM.
 */

/**
 * X (px) da linha para o passo `currentStep`.
 *
 * @param {Map<number, number>} stepX  Passo inteiro → X absoluto (px). Chaves
 *   inteiras; `null`/vazio → `null`.
 * @param {number} currentStep  Passo atual; **fracionário permitido**, não é
 *   arredondado. Não-finito → `null`. Negativo → tratado como 0. `currentStep`
 *   antes do primeiro passo / depois do último é clampado (não extrapola).
 * @param {number} [totalSteps]  Opcional; se finito, limita `currentStep`
 *   superiormente a `totalSteps`.
 * @returns {number|null}  X em px, ou `null` se `stepX` não tem chaves
 *   utilizáveis ou `currentStep` não é finito.
 */
export function cursorXForStep(stepX, currentStep, totalSteps) {
  if (!stepX || typeof stepX.size !== "number" || stepX.size === 0) return null;

  // Entradas (passo inteiro finito → x finito), ordenadas por passo.
  const entradas = [];
  for (const [chave, valor] of stepX) {
    if (Number.isFinite(chave) && Number.isFinite(valor)) {
      entradas.push([chave, valor]);
    }
  }
  entradas.sort((a, b) => a[0] - b[0]);
  if (entradas.length === 0) return null;

  let passo = Number(currentStep);
  if (!Number.isFinite(passo)) return null;
  if (passo < 0) passo = 0;
  if (Number.isFinite(totalSteps)) passo = Math.min(passo, totalSteps);

  const primeiro = entradas[0];
  const ultimo = entradas[entradas.length - 1];

  // Bordas: clampa, não extrapola.
  if (passo <= primeiro[0]) return primeiro[1];
  if (passo >= ultimo[0]) return ultimo[1];

  // Acha o intervalo [n, n+1) (ou entre chaves vizinhas) que contém `passo`.
  let i = 0;
  while (i < entradas.length - 1 && entradas[i + 1][0] <= passo) i += 1;

  const [n0, x0] = entradas[i];
  const [n1, x1] = entradas[i + 1];
  const fracao = n1 === n0 ? 0 : (passo - n0) / (n1 - n0);

  // Interpolação linear contínua — sem arredondar.
  return x0 + (x1 - x0) * fracao;
}

/**
 * Completa o mapa passo→X com as **bordas da pauta**.
 *
 * O `stepX` real de um pentagrama só tem chave nos inícios de nota: pausas
 * e a duração da última nota não geram entrada. Sem as bordas,
 * `cursorXForStep` clampa no primeiro/último ataque e a linha laranja
 * **congela antes do fim** (num padrão de uma nota só, fica imóvel o
 * compasso inteiro). Este helper adiciona:
 *
 * - passo `0` → `inicioX` (início da área de notas), se ainda não houver
 *   ataque ali (um ataque real é mais preciso);
 * - passo `totalSteps` → `fimX` (fim da área de notas), sempre que
 *   `totalSteps` for finito e positivo.
 *
 * Muta e devolve o próprio `stepX` (o chamador já é dono do mapa).
 * Entradas inválidas não lançam.
 *
 * @param {Map<number, number>|null|undefined} stepX
 * @param {{ inicioX?: number, fimX?: number, totalSteps?: number }} [bordas]
 * @returns {Map<number, number>|null|undefined} O mesmo mapa.
 */
export function completarStepX(stepX, bordas = {}) {
  if (!stepX || typeof stepX.set !== "function" || typeof stepX.has !== "function") {
    return stepX;
  }

  const total = Number(bordas?.totalSteps);
  if (!Number.isFinite(total) || total <= 0) return stepX;

  const inicioX = Number(bordas?.inicioX);
  const fimX = Number(bordas?.fimX);

  if (Number.isFinite(inicioX) && !stepX.has(0)) stepX.set(0, inicioX);
  if (Number.isFinite(fimX)) stepX.set(total, fimX);

  return stepX;
}
