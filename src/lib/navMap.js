/**
 * Mapa puro de navegação: quais abas existem e qual aba está ativa.
 *
 * Tudo aqui é dado e função simples, sem React nem efeitos colaterais.
 * A interface (barra de navegação) fica por conta das telas que consomem
 * esse mapa — a lógica de "em qual aba estou" fica testável isolada.
 */

/**
 * IDs das abas da navegação principal, na ordem.
 *
 * A última aba é "Escola" (aulas, comunidade, professor e turma), que
 * substitui o item "Mais" removido do app.
 */
export const MAIN_NAV_IDS = ["hoje", "praticar", "progresso", "biblioteca", "escola"];

/**
 * Rótulos das abas da navegação principal.
 *
 * A chave "mais" não existe mais: a aba "Escola" cobre esse conteúdo.
 */
export const ROTULOS_NAV = {
  hoje: "Hoje",
  praticar: "Praticar",
  progresso: "Progresso",
  biblioteca: "Biblioteca",
  escola: "Escola",
};

/**
 * Diz qual item da barra principal deve ficar aceso em cada sub-tela.
 */
export const SCREEN_TO_TAB = {
  escola: "escola",
  hoje: "hoje",
  praticar: "praticar",
  rotina: "praticar",
  editor: "praticar",
  sessao: "praticar",
  progresso: "progresso",
  "sessao-detalhe": "progresso",
  biblioteca: "biblioteca",
  catalogo: "biblioteca",
  exercicios: "biblioteca",
  peca: "biblioteca",
  levada: "biblioteca",
  partitura: "biblioteca",
  backing: "biblioteca",
  teoria: "biblioteca",
  aulas: "escola",
  comunidade: "escola",
  professor: "escola",
  "entrar-turma": "escola",
  midi: "biblioteca",
};

/**
 * Devolve o id da aba ativa para uma tela.
 *
 * Tela desconhecida ou de ajuste (mais, config, sobre...) não acende aba.
 *
 * @param {string} screen
 * @returns {string|null}
 */
export function abaAtiva(screen) {
  return SCREEN_TO_TAB[screen] ?? null;
}
