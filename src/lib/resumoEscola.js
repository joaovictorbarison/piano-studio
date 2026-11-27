/**
 * Resumo escolar do card do “Hoje” (T5).
 *
 * Tudo puro: recebe os dados da turma e devolve os números para o card,
 * sem botão, cor ou efeito colateral. O cartão offline/discreto de “Escola
 * disponível na nuvem” fica para a Task 9 (HomeScreen).
 */

const MES_TURMA = "Minha escola";

const trimNome = (value) => String(value ?? "").trim();

const timestampDo = (value) => {
  const time = new Date(value).getTime();
  return Number.isNaN(time) ? 0 : time;
};

/**
 * Título da turma para o card: o nome informado, sem espaços, ou o fallback.
 *
 * @param {string | null} turmaNome
 * @returns {string}
 */
function tituloDaTurma(turmaNome) {
  return trimNome(turmaNome) || MES_TURMA;
}

/**
 * Título do item mais recente entre posts (conteúdo) e materiais (título).
 * Compara `created_at` como timestamp; `null` se não houver publicações.
 *
 * @param {Array} posts
 * @param {Array} materiais
 * @returns {{ titulo: string } | null}
 */
function ultimaPublicacao(posts, materiais) {
  let titulo = null;
  let maiorTempo = -Infinity;

  for (const item of [
    ...(posts ?? []).map((post) => ({ titulo: post?.content, tempo: post?.created_at })),
    ...(materiais ?? []).map((material) => ({ titulo: material?.title, tempo: material?.created_at })),
  ]) {
    const tempo = timestampDo(item?.tempo);
    if (!item?.titulo || tempo <= maiorTempo) continue;
    maiorTempo = tempo;
    titulo = item.titulo;
  }

  return titulo ? { titulo } : null;
}

/**
 * Monta o resumo do card do “Hoje”: pendências sem prazo, total de
 * notificações (não lidas + entregas pendentes) e a última publicação.
 *
 * Não há prazo no modelo de `assignments`: `entregasPendentes` é só a
 * contagem de entregas ainda sem `completed_at`.
 *
 * @param {{ turmaNome?: string | null, naoLidas?: number, atribuicoes?: Array, posts?: Array, materiais?: Array }} args
 * @returns {{ tituloTurma: string, novidades: number, entregasPendentes: number, ultimaPublicacao: { titulo: string } | null }}
 */
export function montarResumoEscola(args) {
  const {
    turmaNome,
    naoLidas = 0,
    atribuicoes = [],
    posts = [],
    materiais = [],
  } = args ?? {};

  const entregasPendentes = (atribuicoes ?? []).filter((a) => !a?.completed_at).length;
  const novidades = (naoLidas ?? 0) + entregasPendentes;

  return {
    tituloTurma: tituloDaTurma(turmaNome),
    novidades,
    entregasPendentes,
    ultimaPublicacao: ultimaPublicacao(posts, materiais),
  };
}
