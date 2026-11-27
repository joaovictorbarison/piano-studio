/**
 * Decisões de identidade do nome do aluno (T4).
 *
 * Nome local vale offline; com nuvem conectada e `display_name` preenchido,
 * o nome da nuvem prevalece; se vazio na primeira conexão, semear com o
 * nome local.
 */

const trimNome = (value) => String(value ?? "").trim();

/**
 * Nome de apresentação usado hoje: a nuvem vence quando conectada e com
 * nome preenchido; offline (ou sem nome na nuvem) cai para o local.
 *
 * @param {{ local?: string | null, nuvem?: string | null, conectado?: boolean }} args
 * @returns {string}
 */
export function nomeEfetivo(args) {
  const { local, nuvem, conectado } = args ?? {};
  const nomeLocal = trimNome(local);
  const nomeNuvem = trimNome(nuvem);

  if (conectado && nomeNuvem) return nomeNuvem;

  return nomeLocal;
}

/**
 * Precisa semear o perfil com o nome local? Só quando conectado, sem nome
 * na nuvem e com nome local preenchido.
 *
 * @param {{ local?: string | null, nuvem?: string | null, conectado?: boolean }} args
 * @returns {boolean}
 */
export function deveSemearPerfil(args) {
  const { local, nuvem, conectado } = args ?? {};
  const nomeLocal = trimNome(local);
  const nomeNuvem = trimNome(nuvem);

  if (!conectado) return false;
  if (nomeNuvem) return false;

  return nomeLocal.length > 0;
}

/**
 * Grava na nuvem hoje? Só com conexão ativa e sincronização ligada. A
 * hidratação (`sincronizar: false`) não reescreve o perfil.
 *
 * @param {{ conectado?: boolean, sincronizar?: boolean }} args
 * @returns {boolean}
 */
export function deveGravarNuvem(args) {
  const { conectado, sincronizar } = args ?? {};
  return Boolean(conectado) && Boolean(sincronizar);
}
