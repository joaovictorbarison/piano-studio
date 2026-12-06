/**
 * Classes do `<main>` do app shell.
 *
 * O resto do app fica centrado com teto `max-w-5xl`. O módulo MIDI
 * (`screen === "partitura"`) **remove o teto de largura** com `max-w-none`
 * — o teclado virtual e as notas caindo ocupam a largura lateral máxima —
 * mantendo `mx-auto w-full`. A partitura PDF completa em tela cheia não
 * é afetada.
 *
 * @param {string|null|undefined} screen Tela ativa do app.
 * @returns {string} classes Tailwind para o `<main>`.
 */
export function mainClassName(screen) {
  const base = "mx-auto w-full px-4 pb-28 pt-5 md:px-8 md:pb-12 md:pt-8";
  const widthCap = screen === "partitura" ? "max-w-none" : "max-w-5xl";

  return `${base} ${widthCap}`;
}
