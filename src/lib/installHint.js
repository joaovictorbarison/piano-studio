/**
 * Dica de instalação do PWA.
 *
 * A lógica aqui é pura de propósito: decide se a dica aparece, qual versão
 * (botão de instalar no Chrome/Android ou instruções no iOS Safari) e lembra
 * quando o aluno a dispensou.
 */

/** Chave onde guardamos que a dica foi dispensada. */
export const INSTALL_HINT_KEY = "12notas:install-hint";

/**
 * Qual dica mostrar.
 *
 * @param {{ standalone?: boolean, dismissed?: boolean, isIOS?: boolean, canPrompt?: boolean }} options
 * @returns {"hidden" | "ios" | "prompt"}
 */
export function installHintMode({ standalone = false, dismissed = false, isIOS = false, canPrompt = false } = {}) {
  if (standalone || dismissed) return "hidden";
  if (canPrompt) return "prompt";
  if (isIOS) return "ios";
  return "hidden";
}

/**
 * Já está aberto como app instalado (tela cheia)?
 *
 * @param {Window} [win]
 * @returns {boolean}
 */
export function isStandaloneDisplay(win = globalThis) {
  const matches = win.matchMedia?.("(display-mode: standalone)")?.matches ?? false;
  return matches || win.navigator?.standalone === true;
}

/**
 * É Safari no iPhone/iPad?
 *
 * No iOS só o Safari oferece "Adicionar à Tela de Início", então Chrome,
 * Firefox e Edge de lá não recebem as instruções. O iPad em modo desktop
 * se identifica como MacIntel, por isso o toque extra.
 *
 * @param {Navigator} [nav]
 * @returns {boolean}
 */
export function isIOSSafari(nav = globalThis.navigator) {
  const ua = nav?.userAgent ?? "";
  const isIOS = /iPad|iPhone|iPod/.test(ua) || (nav?.platform === "MacIntel" && (nav?.maxTouchPoints ?? 0) > 1);
  return isIOS && !/CriOS|FxiOS|EdgiOS/.test(ua);
}

/** localStorage quando disponível; alguns navegadores lançam no acesso. */
function defaultStorage() {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

/**
 * O aluno já dispensou a dica?
 *
 * @param {Storage|null} [storage]
 * @returns {boolean}
 */
export function readInstallHintDismissed(storage = defaultStorage()) {
  try {
    return storage?.getItem(INSTALL_HINT_KEY) === "1";
  } catch {
    return false;
  }
}

/**
 * Lembra que a dica foi dispensada.
 *
 * @param {Storage|null} [storage]
 */
export function dismissInstallHint(storage = defaultStorage()) {
  try {
    storage?.setItem(INSTALL_HINT_KEY, "1");
  } catch {
    // Modo privado ou storage cheio: a dica só não fica lembrada.
  }
}
