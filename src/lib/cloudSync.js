/**
 * Nuvem do 12 Notas (F7A — Nuvem e contas).
 *
 * Sincroniza o estado do app (formato `BackupData`, ver `backup.js`) com a
 * tabela `backup` do Supabase — uma linha por usuário. A regra do módulo:
 * todas as operações devolvem `{ ok, ... }`; nunca lançam.
 *
 * Tratamento de conflito (F7A): merge por entidade/objeto — cada item
 * escolhido é o mais recente entre local e remoto (por `updatedAt`/`createdAt`/
 * `completedAt`), com empate favorável ao remoto.
 */

import { createBackupPayload } from "./backup.js";
import { createId } from "../domain.js";
import { supabaseClient } from "./supabase.js";

/**
 * `{ ok: false, error }` — a forma padrão de falha do módulo.
 *
 * @param {string} error
 * @returns {{ ok: false, error: string }}
 */
function failure(error) {
  return { ok: false, error };
}

/** O id da entidade — `id` ou `userId`. */
function chaveEntidade(entidade) {
  return String(entidade?.id ?? entidade?.userId ?? "");
}

/**
 * Estampas de "última alteração" para o merge.
 *
 * @param {object} entidade
 * @returns {string}
 */
function stamp(entidade) {
  return String(
    entidade?.updatedAt || entidade?.createdAt || entidade?.completedAt || "",
  );
}

/**
 * Escolhe a versão mais recente de uma entidade (empate → remoto).
 *
 * @template T
 * @param {T} local Entity.
 * @param {T} remote Entity.
 * @returns {T}
 */
function escolherMaisRecente(local, remote) {
  if (!remote) return local ?? null;
  if (!local) return remote;
  return stamp(remote) >= stamp(local) ? remote : local;
}

/**
 * Merge de arrays por id — entidade por entidade, mais recente ganha.
 *
 * @template T
 * @param {T[]} local
 * @param {T[]} remote
 * @returns {T[]}
 */
export function mergeEntityLists(local, remote) {
  const localById = new Map(
    Array.from(local ?? [], (entidade) => [chaveEntidade(entidade), entidade]),
  );
  const remoteById = new Map(
    Array.from(remote ?? [], (entidade) => [chaveEntidade(entidade), entidade]),
  );

  const merge = [];
  for (const [id, localEntity] of localById) {
    merge.push(escolherMaisRecente(localEntity, remoteById.get(id)));
    remoteById.delete(id);
  }
  merge.push(...remoteById.values());

  return merge;
}

/**
 * Merge de objetos por chave — entrada por entrada, mais recente ganha.
 *
 * @param {Object<string, object>} local
 * @param {Object<string, object>} remote
 * @returns {Object<string, object>}
 */
export function mergeObjectByUpdatedAt(local, remote) {
  const merged = { ...(local ?? {}) };
  for (const [key, remoteValue] of Object.entries(remote ?? {})) {
    const localValue = merged[key];
    merged[key] = escolherMaisRecente(localValue, remoteValue) ?? remoteValue;
  }
  return merged;
}

/**
 * O quarteto de "ultima gravação" do app: `updatedAt`, com fallback.
 *
 * @param {object} a
 * @param {object} b
 * @returns {string}
 */
function stampMax(a, b) {
  const sa = String(a?.updatedAt || "");
  const sb = String(b?.updatedAt || "");
  return sa > sb ? sa : sb;
}

/**
 * Faz o merge completo do BackupData do app com o remoto —
 * mais novo ganha por entidade.
 *
 * @param {object} local
 * @param {object} remote
 * @returns {object}
 */
export function mergeBackups(local, remote) {
  if (!remote) return local ?? {};
  if (!local) return remote;

  const backup = {
    version: remote.version ?? local.version,
    // Configurações globais: quem tem o stamp mais novo (app inteiro) ganha.
    settings: stampMax(local, remote) === stamp(local) ? local.settings : remote.settings,
    routines: mergeEntityLists(local.routines, remote.routines),
    sessions: mergeEntityLists(local.sessions, remote.sessions),
    pieces: mergeEntityLists(local.pieces, remote.pieces),
    audioTracks: mergeEntityLists(local.audioTracks, remote.audioTracks),
    patternProgress: mergeObjectByUpdatedAt(
      local.patternProgress,
      remote.patternProgress,
    ),
    quiz: escolherMaisRecente(local.quiz, remote.quiz),
    updatedAt: stampMax(local, remote) || remote.updatedAt,
  };

  return backup;
}

// ── F7A redesign — Identidade em nuvem (nome do perfil) ────────────────────

/**
 * Monta os argumentos da RPC `definir_meu_nome` — o nome vem aparado.
 *
 * @param {string} nome
 * @returns {{ p_nome: string }}
 */
export function parametrosDefinirNome(nome) {
  return { p_nome: String(nome ?? "").trim() };
}

/**
 * Junta os membros com os perfis por `user_id` e devolve o `display_name`
 * do perfil (ou `null` quando o perfil não tem nome — o fallback com ID
 * abreviado fica em `ProfessorScreen.jsx`).
 *
 * @param {Array} members
 * @param {Array} profiles
 * @returns {Array<{ user_id, joined_at, display_name }>}
 */
export function alunosComNome(members, profiles) {
  const porUserId = new Map(
    (profiles ?? []).map((p) => [String(p.user_id ?? ""), p]),
  );
  return (members ?? []).map((m) => {
    const userId = String(m.user_id ?? m.student_id ?? "");
    return {
      user_id: m.user_id ?? m.student_id,
      joined_at: m.joined_at ?? m.created_at,
      display_name: porUserId.get(userId)?.display_name ?? null,
    };
  });
}

/**
 * Extrai o resultado de uma RPC que devolve JSON — aceita objeto com `ok`/
 * `display_name`, string JSON ou nome puro (string). Resultado sem `ok`
 * explícito fica como sucesso quando traz `display_name`.
 *
 * @param {*} data
 * @returns {object | null}
 */
export function extrairResultadoRpc(data) {
  let resultado = data;
  if (typeof resultado === "string") {
    try {
      const parsed = JSON.parse(resultado);
      resultado =
        parsed && typeof parsed === "object"
          ? parsed
          : { ok: true, display_name: String(parsed ?? resultado) };
    } catch {
      return { ok: true, display_name: resultado };
    }
  }
  return resultado;
}

/**
 * Decide se a resposta da RPC de nome foi bem-sucedida e resolve o nome a
 * usar — sucesso com `display_name`, ou falha com `error`.
 *
 * @param {object | null} resultado
 * @param {string} fallback
 * @returns {{ ok: true, nome: string } | { ok: false, error: string }}
 */
export function resolverNomeDoResultado(resultado, fallback) {
  const ok = resultado?.ok !== false && !resultado?.error;
  const erro = ok ? null : resultado?.error ?? fallback;
  const nome = String(resultado?.display_name ?? fallback).trim() || fallback;
  if (!ok) return { ok: false, error: erro };
  return { ok: true, nome };
}

/**
 * Entra com e-mail e senha.
 *
 * @param {string} email
 * @param {string} password
 * @returns {Promise<{ ok: true, email: string } | { ok: false, error: string }>}
 */
export async function cloudLogin(email, password) {
  try {
    const { data, error } = await supabaseClient().auth.signInWithPassword({
      email,
      password,
    });
    if (error || !data?.user) {
      return failure(error?.message ?? "E-mail ou senha inválidos.");
    }
    // Garante que a sessão fique setada no cliente (para as requisições
    // subsequentes usarem o JWT do usuário, não a chave anon).
    if (data.session) {
      await supabaseClient().auth.setSession(data.session);
    }
    return {
      ok: true,
      email: data.user.email,
      userId: data.user.id,
      session: data.session,
    };
  } catch (error) {
    return failure(error?.message ?? "Não foi possível entrar.");
  }
}

/**
 * Interpreta a resposta de `auth.signUp`.
 *
 * Com a confirmação de e-mail ligada no Supabase, o cadastro cria o usuário
 * mas não devolve sessão. Sem sessão não dá para sincronizar nem apagar a
 * conta; o app precisa pedir a confirmação em vez de fingir que entrou.
 *
 * @param {{ user?: { id?: string, email?: string }, session?: object | null } | null | undefined} data
 * @returns {{
 *   ok: boolean,
 *   needsConfirmation: boolean,
 *   email: string,
 *   userId: string | null,
 *   session: object | null,
 *   error?: string
 * }}
 */
export function resultadoDeSignup(data) {
  const email = data?.user?.email ?? "";
  const userId = data?.user?.id ?? null;
  const session = data?.session ?? null;

  if (!session) {
    const destino = email || "seu e-mail";
    return {
      ok: false,
      needsConfirmation: true,
      email,
      userId,
      session: null,
      error: `Conta criada, mas falta confirmar o e-mail. Abra o link enviado para ${destino} e depois toque em Entrar.`,
    };
  }

  return { ok: true, needsConfirmation: false, email, userId, session };
}

/**
 * Cria a conta (aluno por padrão). O perfil (aluno/professor) é
 * inserido ao entrar com sessão ativa — o RLS só permite inserir a si mesmo.
 *
 * @param {string} email
 * @param {string} password
 * @param {"aluno" | "professor"} type
 * @returns {Promise<ReturnType<typeof resultadoDeSignup> | { ok: false, needsConfirmation?: false, error: string }>}
 */
export async function cloudSignup(email, password, type = "aluno") {
  try {
    const { data, error } = await supabaseClient().auth.signUp({
      email,
      password,
      data: { type },
    });
    if (error || !data?.user) {
      return failure(error?.message ?? "Não foi possível criar a conta.");
    }
    // Persiste a sessão (se o e-mail não precisar de confirmação).
    if (data.session) {
      await supabaseClient().auth.setSession(data.session);
    }
    return resultadoDeSignup(data);
  } catch (error) {
    return failure(error?.message ?? "Não foi possível criar a conta.");
  }
}

/**
 * Saia da conta. Os dados locais continuam no aparelho.
 *
 * @returns {Promise<{ ok: true } | { ok: false, error: string }>}
 */
export async function cloudLogout() {
  try {
    await supabaseClient().auth.signOut();
    return { ok: true };
  } catch (error) {
    return failure(error?.message ?? "Não foi possível sair.");
  }
}

/**
 * E-mail do usuário conectado (ou `null` sem sessão).
 *
 * @returns {Promise<string | null>}
 */
export async function cloudUserEmail() {
  try {
    const { data } = await supabaseClient().auth.getSession();
    return data?.session?.user?.email ?? null;
  } catch {
    return null;
  }
}

/**
 * Tipo do perfil do usuário conectado (ou `null` sem sessão).
 *
 * @returns {Promise<"aluno" | "professor" | null>}
 */
export async function cloudUserType() {
  try {
    const userId = await cloudUserId();
    if (!userId) return null;
    const { data } = await supabaseClient()
      .from("profiles")
      .select("type")
      .eq("user_id", userId)
      .limit(1);
    return data?.[0]?.type ?? null;
  } catch {
    return null;
  }
}

/**
 * Id do usuário conectado (ou `null` sem sessão).
 *
 * @returns {Promise<string | null>}
 */
export async function cloudUserId() {
  try {
    const { data } = await supabaseClient().auth.getSession();
    return data?.session?.user?.id ?? null;
  } catch {
    return null;
  }
}

/**
 * Garante que o perfil existe (aluno/professor) — chamado após login.
 *
 * @param {string} userId
 * @param {"aluno" | "professor"} type
 * @returns {Promise<{ ok: true } | { ok: false, error: string }>}
 */
export async function ensureCloudProfile(userId, type = "aluno", session = null) {
  if (!userId) return { ok: false, error: "Sem sessão ativa." };
  try {
    // Garante que a sessão esteja setada no cliente antes da operação,
    // para que o RLS use o JWT do usuário (auth.uid()).
    if (session) {
      await supabaseClient().auth.setSession(session);
    } else {
      const { data } = await supabaseClient().auth.getSession();
      if (data?.session) {
        await supabaseClient().auth.setSession(data.session);
      }
    }

    // Tenta UPDATE primeiro (perfil já existe).
    const { data: updated, error: updateError } = await supabaseClient()
      .from("profiles")
      .update({ type })
      .eq("user_id", userId)
      .select("user_id");

    if (!updateError && updated && updated.length > 0) {
      return { ok: true };
    }

    // Se não atualizou (perfil não existe), tenta INSERT.
    const { error: insertError } = await supabaseClient()
      .from("profiles")
      .insert({ user_id: userId, type });

    if (insertError) {
      // Se falhou por duplicata (race condition), tenta update de novo.
      if (insertError.code === "23505" || insertError.message?.includes("duplicate")) {
        const { error: retryError } = await supabaseClient()
          .from("profiles")
          .update({ type })
          .eq("user_id", userId);
        return retryError ? failure(retryError.message) : { ok: true };
      }
      return failure(insertError.message);
    }

    return { ok: true };
  } catch (error) {
    return failure(error?.message ?? "Não foi possível registrar o perfil.");
  }
}

/**
 * Grava o nome do usuário na nuvem (RPC `definir_meu_nome`).
 *
 * O RPC devolve `{ ok, display_name }` — como JSON string ou objeto — e o nome
 * recebido é o usado; sem ele, usa o nome enviado (já aparado). Nunca lança.
 *
 * @param {string} nome
 * @returns {Promise<{ ok: true, nome: string } | { ok: false, error: string }>}
 */
export async function definirNomeNuvem(nome) {
  const trimmed = String(nome ?? "").trim();
  const userId = await cloudUserId();
  if (!userId) return failure("Sem sessão ativa.");
  try {
    const { data, error } = await supabaseClient().rpc("definir_meu_nome", parametrosDefinirNome(nome));
    if (error) return failure(error.message);

    const resultado =
      extrairResultadoRpc(data) ?? { ok: false, error: "Não foi possível definir o nome." };
    const resolvido = resolverNomeDoResultado(resultado, String(trimmed));
    if (!resolvido.ok) return failure(resolvido.error);
    return { ok: true, nome: resolvido.nome };
  } catch (error) {
    return failure(error?.message ?? "Não foi possível definir o nome.");
  }
}

/**
 * Busca o nome salvo na nuvem do usuário conectado (ou `""` sem nome).
 *
 * @returns {Promise<{ ok: true, nome: string } | { ok: false, error: string }>}
 */
export async function buscarNomePerfil() {
  const userId = await cloudUserId();
  if (!userId) return failure("Sem sessão ativa.");
  try {
    const { data, error } = await supabaseClient()
      .from("profiles")
      .select("display_name")
      .eq("user_id", userId)
      .limit(1);
    if (error) return failure(error.message);
    return { ok: true, nome: data?.[0]?.display_name ?? "" };
  } catch (error) {
    return failure(error?.message ?? "Não foi possível buscar o nome.");
  }
}

/**
 * Puxa o backup remoto e faz o merge com o local — devolve o estado mergeado.
 *
 * @param {import("../domain.js").AppState} state
 * @returns {Promise<{ ok: true, data: object } | { ok: false, error: string }>}
 */
export async function cloudPullAndMerge(state) {
  const userId = await cloudUserId();
  if (!userId) return failure("Sem sessão ativa.");

  try {
    const { data, error } = await supabaseClient()
      .from("backup")
      .select("data")
      .eq("user_id", userId)
      .limit(1);

    if (error) {
      return failure(error.message);
    }

    // A coluna `backup.data` guarda o BackupData (a "capa" de exportação);
    // o estado do app está no campo `data` dele.
    const remoteState = data?.[0]?.data?.data ?? null;
    return { ok: true, data: mergeBackups(state, remoteState) };
  } catch (error) {
    return failure(error?.message ?? "Não foi possível puxar o backup.");
  }
}

/**
 * Envia o estado local para a nuvem (upsert do backup do usuário).
 *
 * @param {import("../domain.js").AppState} state
 * @returns {Promise<{ ok: true } | { ok: false, error: string }>}
 */
export async function cloudPush(state) {
  const userId = await cloudUserId();
  if (!userId) return failure("Sem sessão ativa.");

  try {
    const { error } = await supabaseClient().from("backup").upsert({
      user_id: userId,
      data: createBackupPayload(state),
      updated_at: new Date().toISOString(),
    });
    return error ? failure(error.message) : { ok: true };
  } catch (error) {
    return failure(error?.message ?? "Não foi possível enviar o backup.");
  }
}

// ── F7B fatia 1 — Turma por convite (professor + alunos) ────────────────────

/**
 * Gera um código de convite de 6 caracteres (letras maiúsculas + dígitos),
 * fácil de digitar no celular.
 *
 * @returns {string}
 */
export function gerarCodigoConvite() {
  const caracteres = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let codigo = "";
  for (let i = 0; i < 6; i += 1) {
    codigo += caracteres[Math.floor(Math.random() * caracteres.length)];
  }
  return codigo;
}

/**
 * Cria uma turma nova para o professor logado e gera o primeiro convite.
 *
 * @param {string} nome Nome da turma.
 * @returns {Promise<{ ok: true, classroom: { id, name }, code: string } | { ok: false, error: string }>}
 */
export async function criarTurma(nome) {
  const trimmed = String(nome ?? "").trim();
  if (!trimmed) return failure("O nome da turma não pode ficar vazio.");

  const userId = await cloudUserId();
  if (!userId) return failure("Sem sessão ativa.");

  try {
    const { data: turma, error: erroTurma } = await supabaseClient()
      .from("classrooms")
      .insert({ owner_id: userId, name: trimmed })
      .select("id, name")
      .single();

    if (erroTurma || !turma) {
      return failure(erroTurma?.message ?? "Não foi possível criar a turma.");
    }

    const codigo = gerarCodigoConvite();
    const { error: erroConvite } = await supabaseClient()
      .from("invites")
      .insert({ code: codigo, classroom_id: turma.id });

    if (erroConvite) {
      return failure(erroConvite.message ?? "Turma criada, mas convite falhou.");
    }

    return { ok: true, classroom: turma, code: codigo };
  } catch (error) {
    return failure(error?.message ?? "Não foi possível criar a turma.");
  }
}

/**
 * Lista as turmas do professor logado.
 *
 * @returns {Promise<{ ok: true, classrooms: Array<{ id, name, created_at }> } | { ok: false, error: string }>}
 */
export async function listarTurmasDoProfessor() {
  const userId = await cloudUserId();
  if (!userId) return failure("Sem sessão ativa.");

  try {
    const { data, error } = await supabaseClient()
      .from("classrooms")
      .select("id, name, created_at")
      .eq("owner_id", userId)
      .order("created_at", { ascending: false });

    return error ? failure(error.message) : { ok: true, classrooms: data ?? [] };
  } catch (error) {
    return failure(error?.message ?? "Não foi possível listar as turmas.");
  }
}

/**
 * Lista as turmas em que o aluno logado está.
 *
 * @returns {Promise<{ ok: true, classrooms: Array<{ id, name, created_at }> } | { ok: false, error: string }>}
 */
export async function listarTurmasDoAluno() {
  const userId = await cloudUserId();
  if (!userId) return failure("Sem sessão ativa.");

  try {
    const { data, error } = await supabaseClient()
      .from("classroom_members")
      .select("classroom_id, joined_at, classrooms(id, name, created_at)")
      .eq("user_id", userId);

    if (error) return failure(error.message);

    const classrooms = (data ?? [])
      .map((m) => m.classrooms)
      .filter(Boolean);

    return { ok: true, classrooms };
  } catch (error) {
    return failure(error?.message ?? "Não foi possível listar as turmas.");
  }
}

/**
 * Atualiza o nome da turma (escola) do professor.
 *
 * @param {string} nome
 * @returns {Promise<{ ok: true } | { ok: false, error: string }>}
 */
export async function atualizarNomeDaTurma(nome) {
  if (!nome?.trim()) return failure("Nome não informado.");
  try {
    const { data, error } = await supabaseClient().rpc("atualizar_nome_da_turma", {
      p_nome: nome.trim(),
    });
    if (error) return failure(error.message);
    const result = typeof data === "string" ? JSON.parse(data) : data;
    if (!result?.ok) return failure(result?.error ?? "Não foi possível atualizar.");
    return { ok: true };
  } catch (error) {
    return failure(error?.message ?? "Não foi possível atualizar o nome da turma.");
  }
}

/**
 * Gera um novo convite para uma turma do professor (se o professor for o dono).
 *
 * @param {string} classroomId
 * @returns {Promise<{ ok: true, code: string } | { ok: false, error: string }>}
 */
/**
 * Lista os convites de uma turma (para o professor).
 *
 * @param {string} classroomId
 * @returns {Promise<{ ok: true, invites: Array<{ code, created_at, expires_at, max_uses, uses }> } | { ok: false, error: string }>}
 */
export async function listarConvitesDaTurma(classroomId) {
  if (!classroomId) return failure("Turma não informada.");
  try {
    const { data, error } = await supabaseClient()
      .from("invites")
      .select("code, created_at, expires_at, max_uses, uses")
      .eq("classroom_id", classroomId)
      .order("created_at", { ascending: false });
    return error ? failure(error.message) : { ok: true, invites: data ?? [] };
  } catch (error) {
    return failure(error?.message ?? "Não foi possível listar convites.");
  }
}

export async function criarConvite(classroomId) {
  if (!classroomId) return failure("Turma não informada.");

  const userId = await cloudUserId();
  if (!userId) return failure("Sem sessão ativa.");

  try {
    // Verifica se é dono da turma.
    const { data: turma } = await supabaseClient()
      .from("classrooms")
      .select("id, owner_id")
      .eq("id", classroomId)
      .single();

    if (!turma || turma.owner_id !== userId) {
      return failure("Você não é o dono dessa turma.");
    }

    // Invalida convites anteriores: só o novo código fica válido.
    await supabaseClient()
      .from("invites")
      .delete()
      .eq("classroom_id", classroomId);

    const codigo = gerarCodigoConvite();
    const { error } = await supabaseClient()
      .from("invites")
      .insert({ code: codigo, classroom_id: classroomId });

    return error ? failure(error.message) : { ok: true, code: codigo };
  } catch (error) {
    return failure(error?.message ?? "Não foi possível criar o convite.");
  }
}

/**
 * Entra numa turma usando o código de convite.
 *
 * @param {string} code Código de convite.
 * @param {string} [displayName] Nome a mostrar na turma.
 * @returns {Promise<{ ok: true, classroom: { id, name } } | { ok: false, error: string }>}
 */
export async function entrarNaTurma(code, displayName = null) {
  const trimmed = String(code ?? "").trim().toUpperCase();
  if (!trimmed) return failure("Informe o código de convite.");

  const userId = await cloudUserId();
  if (!userId) return failure("Sem sessão ativa.");

  try {
    // Tudo via função SECURITY DEFINER (bypassa RLS, evita erros de
    // "violates row-level security policy" para o aluno).
    const { data, error } = await supabaseClient().rpc("entrar_na_turma", {
      p_code: trimmed,
      p_user_id: userId,
      p_display_name: displayName ?? null,
    });

    if (error) {
      return failure(error.message ?? "Não foi possível entrar na turma.");
    }

    // A função devolve um objeto JSON.
    const result = typeof data === "string" ? JSON.parse(data) : data;
    if (!result?.ok) {
      return failure(result?.error ?? "Não foi possível entrar na turma.");
    }

    return {
      ok: true,
      classroom: { id: result.classroom_id, name: result.classroom_name },
    };
  } catch (error) {
    return failure(error?.message ?? "Não foi possível entrar na turma.");
  }
}

/**
 * Lista os alunos de uma turma (para o professor).
 *
 * @param {string} classroomId
 * @returns {Promise<{ ok: true, members: Array<{ user_id, display_name, joined_at }> } | { ok: false, error: string }>}
 */
/**
 * Remove um aluno de uma turma (apenas o professor dono).
 *
 * @param {string} classroomId
 * @param {string} userId
 * @returns {Promise<{ ok: true } | { ok: false, error: string }>}
 */
export async function removerAlunoDaTurma(classroomId, userId) {
  if (!classroomId || !userId) return failure("Dados incompletos.");
  try {
    const { data, error } = await supabaseClient().rpc("remover_aluno_da_turma", {
      p_classroom_id: classroomId,
      p_user_id: userId,
    });
    if (error) return failure(error.message ?? "Não foi possível remover o aluno.");
    const result = typeof data === "string" ? JSON.parse(data) : data;
    if (!result?.ok) return failure(result?.error ?? "Não foi possível remover o aluno.");
    return { ok: true };
  } catch (error) {
    return failure(error?.message ?? "Não foi possível remover o aluno.");
  }
}

/**
 * Sai de uma turma (aluno).
 *
 * @param {string} classroomId
 * @returns {Promise<{ ok: true } | { ok: false, error: string }>}
 */
export async function sairDaTurma(classroomId) {
  if (!classroomId) return failure("Turma não informada.");
  try {
    const { data, error } = await supabaseClient().rpc("sair_da_turma", {
      p_classroom_id: classroomId,
    });
    if (error) return failure(error.message ?? "Não foi possível sair da turma.");
    const result = typeof data === "string" ? JSON.parse(data) : data;
    if (!result?.ok) return failure(result?.error ?? "Não foi possível sair da turma.");
    return { ok: true };
  } catch (error) {
    return failure(error?.message ?? "Não foi possível sair da turma.");
  }
}

export async function listarAlunosDaTurma(classroomId) {
  if (!classroomId) return failure("Turma não informada.");

  try {
    const { data, error } = await supabaseClient()
      .from("classroom_members")
      .select("user_id, display_name, joined_at")
      .eq("classroom_id", classroomId)
      .order("joined_at", { ascending: false });

    return error
      ? failure(error.message)
      : { ok: true, members: data ?? [] };
  } catch (error) {
    return failure(error?.message ?? "Não foi possível listar os alunos.");
  }
}

/**
 * Busca o backup (progresso) de um aluno — o professor pode ler os
 * backups dos alunos da própria turma (RLS).
 *
 * @param {string} userId
 * @returns {Promise<{ ok: true, data: object | null } | { ok: false, error: string }>}
 */
export async function buscarProgressoAluno(userId) {
  if (!userId) return failure("Aluno não informado.");

  try {
    const { data, error } = await supabaseClient()
      .from("backup")
      .select("data")
      .eq("user_id", userId)
      .limit(1);

    if (error) return failure(error.message);

    return { ok: true, data: data?.[0]?.data ?? null };
  } catch (error) {
    return failure(error?.message ?? "Não foi possível buscar o progresso.");
  }
}

// ── F7B fatia 2 — Atribuições, feedback e materiais ─────────────────────

export async function atribuirRotina(classroomId, studentId, routine) {
  if (!classroomId || !studentId || !routine) return failure("Dados incompletos.");
  try {
    const { error } = await supabaseClient().rpc("atribuir_rotina", {
      p_classroom_id: classroomId,
      p_student_id: studentId,
      p_title: routine?.title ?? "Rotina",
      p_routine_snapshot: routine,
    });
    return error ? failure(error.message) : { ok: true };
  } catch (error) {
    return failure(error?.message ?? "Não foi possível atribuir a rotina.");
  }
}

export async function listarAtribuicoesProfessor(classroomId) {
  if (!classroomId) return failure("Turma não informada.");
  try {
    const { data, error } = await supabaseClient()
      .from("assignments")
      .select("id, student_id, title, routine_snapshot, created_at, completed_at")
      .eq("classroom_id", classroomId)
      .order("created_at", { ascending: false });
    return error ? failure(error.message) : { ok: true, assignments: data ?? [] };
  } catch (error) {
    return failure(error?.message ?? "Não foi possível listar atribuições.");
  }
}

export async function listarAtribuicoesAluno() {
  const userId = await cloudUserId();
  if (!userId) return failure("Sem sessão ativa.");
  try {
    const { data, error } = await supabaseClient()
      .from("assignments")
      .select("id, classroom_id, professor_id, title, routine_snapshot, created_at, completed_at, classrooms(name)")
      .eq("student_id", userId)
      .order("created_at", { ascending: false });
    return error ? failure(error.message) : { ok: true, assignments: data ?? [] };
  } catch (error) {
    return failure(error?.message ?? "Não foi possível listar tarefas.");
  }
}

export async function marcarAtribuicaoConcluida(assignmentId) {
  if (!assignmentId) return failure("Atribuição não informada.");
  try {
    const { data, error } = await supabaseClient().rpc("marcar_atribuicao_concluida", {
      p_assignment_id: assignmentId,
    });
    if (error) return failure(error.message);
    const result = typeof data === "string" ? JSON.parse(data) : data;
    if (!result?.ok) return failure(result?.error ?? "Não foi possível marcar.");
    return { ok: true };
  } catch (error) {
    return failure(error?.message ?? "Não foi possível marcar.");
  }
}

export async function removerAtribuicao(assignmentId) {
  if (!assignmentId) return failure("Atribuição não informada.");
  try {
    const { data, error } = await supabaseClient().rpc("remover_atribuicao", {
      p_assignment_id: assignmentId,
    });
    if (error) return failure(error.message);
    const result = typeof data === "string" ? JSON.parse(data) : data;
    if (!result?.ok) return failure(result?.error ?? "Não foi possível remover.");
    return { ok: true };
  } catch (error) {
    return failure(error?.message ?? "Não foi possível remover.");
  }
}

export async function enviarFeedback(classroomId, studentId, sessionId, comment) {
  if (!classroomId || !studentId || !comment?.trim()) return failure("Dados incompletos.");
  try {
    const { data, error } = await supabaseClient().rpc("enviar_feedback", {
      p_classroom_id: classroomId,
      p_student_id: studentId,
      p_session_id: sessionId ?? "",
      p_comment: comment.trim(),
    });
    if (error) return failure(error.message);
    const result = typeof data === "string" ? JSON.parse(data) : data;
    if (!result?.ok) return failure(result?.error ?? "Não foi possível enviar.");
    return { ok: true };
  } catch (error) {
    return failure(error?.message ?? "Não foi possível enviar.");
  }
}

export async function listarFeedbacksAluno() {
  const userId = await cloudUserId();
  if (!userId) return failure("Sem sessão ativa.");
  try {
    const { data, error } = await supabaseClient()
      .from("session_feedback")
      .select("id, session_id, comment, created_at, professor_id, classroom_id, classrooms(name)")
      .eq("student_id", userId)
      .order("created_at", { ascending: false });
    return error ? failure(error.message) : { ok: true, feedbacks: data ?? [] };
  } catch (error) {
    return failure(error?.message ?? "Não foi possível listar feedbacks.");
  }
}

export async function listarFeedbacksProfessor(classroomId) {
  if (!classroomId) return failure("Turma não informada.");
  try {
    const { data, error } = await supabaseClient()
      .from("session_feedback")
      .select("id, session_id, student_id, comment, created_at")
      .eq("classroom_id", classroomId)
      .order("created_at", { ascending: false });
    return error ? failure(error.message) : { ok: true, feedbacks: data ?? [] };
  } catch (error) {
    return failure(error?.message ?? "Não foi possível listar feedbacks.");
  }
}

export async function criarMaterial(classroomId, title, description = null, url = null, storagePath = null) {
  if (!classroomId || !title?.trim()) return failure("Dados incompletos.");
  try {
    const { data, error } = await supabaseClient().rpc("criar_material", {
      p_classroom_id: classroomId,
      p_title: title.trim(),
      p_description: description,
      p_url: url,
      p_storage_path: storagePath,
    });
    if (error) return failure(error.message);
    const result = typeof data === "string" ? JSON.parse(data) : data;
    if (!result?.ok) return failure(result?.error ?? "Não foi possível criar.");
    return { ok: true };
  } catch (error) {
    return failure(error?.message ?? "Não foi possível criar.");
  }
}

export async function listarMateriais(classroomId) {
  if (!classroomId) return failure("Turma não informada.");
  try {
    const { data, error } = await supabaseClient()
      .from("materials")
      .select("id, title, description, url, storage_path, created_at")
      .eq("classroom_id", classroomId)
      .order("created_at", { ascending: false });
    return error ? failure(error.message) : { ok: true, materials: data ?? [] };
  } catch (error) {
    return failure(error?.message ?? "Não foi possível listar materiais.");
  }
}

export async function removerMaterial(materialId) {
  if (!materialId) return failure("Material não informado.");
  try {
    const { data, error } = await supabaseClient().rpc("remover_material", {
      p_material_id: materialId,
    });
    if (error) return failure(error.message);
    const result = typeof data === "string" ? JSON.parse(data) : data;
    if (!result?.ok) return failure(result?.error ?? "Não foi possível remover.");
    return { ok: true };
  } catch (error) {
    return failure(error?.message ?? "Não foi possível remover.");
  }
}

// ── Professor direto (sem turma) ──────────────────────────────────────────

export async function gerarConviteProfessor() {
  try {
    const { data, error } = await supabaseClient().rpc("gerar_convite_professor");
    if (error) return failure(error.message);
    const result = typeof data === "string" ? JSON.parse(data) : data;
    if (!result?.ok) return failure(result?.error ?? "Não foi possível gerar.");
    return { ok: true, code: result.code };
  } catch (error) {
    return failure(error?.message ?? "Não foi possível gerar.");
  }
}

export async function listarConvitesProfessor() {
  const userId = await cloudUserId();
  if (!userId) return failure("Sem sessão ativa.");
  try {
    const { data, error } = await supabaseClient()
      .from("professor_invites")
      .select("code, created_at, expires_at, max_uses, uses")
      .eq("professor_id", userId)
      .order("created_at", { ascending: false });
    return error ? failure(error.message) : { ok: true, invites: data ?? [] };
  } catch (error) {
    return failure(error?.message ?? "Não foi possível listar convites.");
  }
}

export async function vincularAoProfessor(code) {
  const trimmed = String(code ?? "").trim().toUpperCase();
  if (!trimmed) return failure("Informe o código.");
  try {
    const { data, error } = await supabaseClient().rpc("vincular_ao_professor", { p_code: trimmed });
    if (error) return failure(error.message);
    const result = typeof data === "string" ? JSON.parse(data) : data;
    if (!result?.ok) return failure(result?.error ?? "Não foi possível vincular.");
    return { ok: true };
  } catch (error) {
    return failure(error?.message ?? "Não foi possível vincular.");
  }
}

export async function desvincularProfessor() {
  try {
    const { data, error } = await supabaseClient().rpc("desvincular_professor");
    if (error) return failure(error.message);
    const result = typeof data === "string" ? JSON.parse(data) : data;
    if (!result?.ok) return failure(result?.error ?? "Não foi possível desvincular.");
    return { ok: true };
  } catch (error) {
    return failure(error?.message ?? "Não foi possível desvincular.");
  }
}

export async function meuProfessor() {
  const userId = await cloudUserId();
  if (!userId) return failure("Sem sessão ativa.");
  try {
    const { data, error } = await supabaseClient()
      .from("professor_students")
      .select("professor_id, created_at")
      .eq("student_id", userId)
      .limit(1);
    if (error) return failure(error.message);
    const row = data?.[0] ?? null;
    if (!row) return { ok: true, professorId: null };
    return { ok: true, professorId: row.professor_id };
  } catch (error) {
    return failure(error?.message ?? "Não foi possível buscar professor.");
  }
}

export async function listarAlunosDoProfessor() {
  const userId = await cloudUserId();
  if (!userId) return failure("Sem sessão ativa.");
  try {
    const { data, error } = await supabaseClient()
      .from("professor_students")
      .select("student_id, created_at")
      .eq("professor_id", userId);
    if (error) return failure(error.message);
    const members = data ?? [];
    // Busca os perfis (nome + tipo) dos alunos vinculados (best-effort).
    const ids = members.map((m) => m.student_id);
    let profs = null;
    if (ids.length > 0) {
      const { data: perfis } = await supabaseClient()
        .from("profiles")
        .select("user_id, type, display_name")
        .in("user_id", ids);
      profs = perfis ?? [];
    }
    const result = alunosComNome(members, profs ?? []);
    return { ok: true, members: result };
  } catch (error) {
    return failure(error?.message ?? "Não foi possível listar alunos.");
  }
}

export async function removerAlunoDoProfessor(studentId) {
  if (!studentId) return failure("Aluno não informado.");
  try {
    const { data, error } = await supabaseClient().rpc("remover_aluno_professor", {
      p_student_id: studentId,
    });
    if (error) return failure(error.message);
    const result = typeof data === "string" ? JSON.parse(data) : data;
    if (!result?.ok) return failure(result?.error ?? "Não foi possível remover.");
    return { ok: true };
  } catch (error) {
    return failure(error?.message ?? "Não foi possível remover.");
  }
}

export async function atribuirRotinaDireto(studentId, routine) {
  if (!studentId || !routine) return failure("Dados incompletos.");
  try {
    const { data, error } = await supabaseClient().rpc("atribuir_rotina_direto", {
      p_student_id: studentId,
      p_title: routine?.title ?? "Rotina",
      p_routine_snapshot: routine,
    });
    if (error) return failure(error.message);
    const result = typeof data === "string" ? JSON.parse(data) : data;
    if (!result?.ok) return failure(result?.error ?? "Não foi possível atribuir.");
    return { ok: true };
  } catch (error) {
    return failure(error?.message ?? "Não foi possível atribuir.");
  }
}

export async function listarAtribuicoesProfessorDireto() {
  const userId = await cloudUserId();
  if (!userId) return failure("Sem sessão ativa.");
  try {
    const { data, error } = await supabaseClient()
      .from("assignments")
      .select("id, student_id, title, routine_snapshot, created_at, completed_at")
      .eq("professor_id", userId)
      .order("created_at", { ascending: false });
    return error ? failure(error.message) : { ok: true, assignments: data ?? [] };
  } catch (error) {
    return failure(error?.message ?? "Não foi possível listar atribuições.");
  }
}

export async function enviarFeedbackDireto(studentId, sessionId, comment) {
  if (!studentId || !comment?.trim()) return failure("Dados incompletos.");
  try {
    const { data, error } = await supabaseClient().rpc("enviar_feedback_direto", {
      p_student_id: studentId,
      p_session_id: sessionId ?? "",
      p_comment: comment.trim(),
    });
    if (error) return failure(error.message);
    const result = typeof data === "string" ? JSON.parse(data) : data;
    if (!result?.ok) return failure(result?.error ?? "Não foi possível enviar.");
    return { ok: true };
  } catch (error) {
    return failure(error?.message ?? "Não foi possível enviar.");
  }
}

export async function listarFeedbacksProfessorDireto() {
  const userId = await cloudUserId();
  if (!userId) return failure("Sem sessão ativa.");
  try {
    const { data, error } = await supabaseClient()
      .from("session_feedback")
      .select("id, student_id, session_id, comment, created_at")
      .eq("professor_id", userId)
      .order("created_at", { ascending: false });
    return error ? failure(error.message) : { ok: true, feedbacks: data ?? [] };
  } catch (error) {
    return failure(error?.message ?? "Não foi possível listar feedbacks.");
  }
}

export async function criarMaterialDireto(studentId, title, description = null, url = null, storagePath = null) {
  if (!title?.trim()) return failure("Título obrigatório.");
  try {
    const { data, error } = await supabaseClient().rpc("criar_material_direto", {
      p_student_id: studentId,
      p_title: title.trim(),
      p_description: description,
      p_url: url,
      p_storage_path: storagePath,
    });
    if (error) return failure(error.message);
    const result = typeof data === "string" ? JSON.parse(data) : data;
    if (!result?.ok) return failure(result?.error ?? "Não foi possível criar.");
    return { ok: true };
  } catch (error) {
    return failure(error?.message ?? "Não foi possível criar.");
  }
}

export async function listarMateriaisProfessorDireto() {
  const userId = await cloudUserId();
  if (!userId) return failure("Sem sessão ativa.");
  try {
    const { data, error } = await supabaseClient()
      .from("materials")
      .select("id, student_id, title, description, url, storage_path, created_at")
      .eq("professor_id", userId)
      .order("created_at", { ascending: false });
    return error ? failure(error.message) : { ok: true, materials: data ?? [] };
  } catch (error) {
    return failure(error?.message ?? "Não foi possível listar materiais.");
  }
}

export async function listarMateriaisAlunoDireto() {
  const userId = await cloudUserId();
  if (!userId) return failure("Sem sessão ativa.");
  try {
    const { data: link } = await supabaseClient()
      .from("professor_students")
      .select("professor_id")
      .eq("student_id", userId)
      .limit(1);
    const profId = link?.[0]?.professor_id;
    if (!profId) return { ok: true, materials: [] };
    const { data, error } = await supabaseClient()
      .from("materials")
      .select("id, title, description, url, storage_path, created_at, student_id")
      .eq("professor_id", profId)
      .or(`student_id.is.null,student_id.eq.${userId}`)
      .order("created_at", { ascending: false });
    return error ? failure(error.message) : { ok: true, materials: data ?? [] };
  } catch (error) {
    return failure(error?.message ?? "Não foi possível listar materiais.");
  }
}

// Envia um arquivo de material (áudio, vídeo, docx, PDF) do professor para o
// Storage privado e devolve o caminho para o registro do material.
export async function uploadMaterialFile(file) {
  const userId = await cloudUserId();
  if (!userId) return { ok: false, error: "Sem sessão ativa." };
  try {
    const id = createId("mat");
    const path = `${userId}/materiais/${id}`;
    const { error } = await supabaseClient().storage.from("curadoria").upload(path, file, { upsert: false });
    if (error) return { ok: false, error: error?.message ?? "Falha no upload." };
    return { ok: true, path };
  } catch (error) {
    return { ok: false, error: error?.message ?? "Falha no upload." };
  }
}

// ── Chat privado professor–aluno ──────────────────────────────────────────

export async function listarChatMessages(professorId, studentId, limite = 50, deslocamento = 0) {
  if (!professorId || !studentId) return failure("Dados incompletos.");
  try {
    const { data, error, count } = await supabaseClient()
      .from("chat_messages")
      .select("id, sender_id, content, read_at, created_at", { count: "exact" })
      .eq("professor_id", professorId)
      .eq("student_id", studentId)
      .order("created_at", { ascending: false })
      .range(deslocamento, deslocamento + limite - 1);
    // Retorna do mais novo para o mais velho; o caller inverte para exibição.
    return error
      ? failure(error.message)
      : { ok: true, messages: data ?? [], total: count ?? 0 };
  } catch (error) {
    return failure(error?.message ?? "Não foi possível carregar o chat.");
  }
}

export async function enviarChatMessage(professorId, studentId, content) {
  if (!professorId || !studentId || !content?.trim()) return failure("Dados incompletos.");
  try {
    const { data, error } = await supabaseClient().rpc("enviar_chat_message", {
      p_professor_id: professorId,
      p_student_id: studentId,
      p_content: content.trim(),
    });
    if (error) return failure(error.message);
    const result = typeof data === "string" ? JSON.parse(data) : data;
    if (!result?.ok) return failure(result?.error ?? "Não foi possível enviar.");
    return { ok: true };
  } catch (error) {
    return failure(error?.message ?? "Não foi possível enviar.");
  }
}

// ── F7C — Comunidade ──────────────────────────────────────────────────────

/**
 * Anexa a cada post a quantidade de curtidas e comentários recebidos.
 *
 * @param {Array<{ id: string }>} posts
 * @param {Array<{ post_id: string }>} curtidas
 * @param {Array<{ post_id: string }>} comentarios
 * @returns {Array<object>}
 */
export function contagensDoFeed(posts, curtidas, comentarios) {
  const likesPorPost = new Map();
  for (const curtida of curtidas ?? []) {
    likesPorPost.set(curtida.post_id, (likesPorPost.get(curtida.post_id) ?? 0) + 1);
  }
  const comentariosPorPost = new Map();
  for (const comentario of comentarios ?? []) {
    comentariosPorPost.set(
      comentario.post_id,
      (comentariosPorPost.get(comentario.post_id) ?? 0) + 1,
    );
  }
  return (posts ?? []).map((post) => ({
    ...post,
    likesCount: likesPorPost.get(post.id) ?? 0,
    commentsCount: comentariosPorPost.get(post.id) ?? 0,
  }));
}

/**
 * Monta os argumentos da RPC `criar_post` — os quatro campos esperados pela
 * função do banco, com o texto aparado.
 *
 * @param {string} professorId
 * @param {string} content
 * @param {string | null} imageUrl
 * @param {string | null} videoUrl
 * @returns {{ p_professor_id: string, p_content: string, p_image_url: string | null, p_video_url: string | null }}
 */
export function parametrosCriarPost(professorId, content, imageUrl = null, videoUrl = null) {
  return {
    p_professor_id: professorId,
    p_content: (content ?? "").trim(),
    p_image_url: imageUrl,
    p_video_url: videoUrl,
  };
}

export async function meuProfessorId() {
  const userId = await cloudUserId();
  if (!userId) return failure("Sem sessão ativa.");
  try {
    const { data } = await supabaseClient()
      .from("professor_students")
      .select("professor_id")
      .eq("student_id", userId)
      .limit(1);
    return { ok: true, professorId: data?.[0]?.professor_id ?? null };
  } catch (error) {
    return failure(error?.message ?? "Erro.");
  }
}

export async function criarPost(professorId, content, imageUrl = null, videoUrl = null) {
  if (!professorId || (!(content ?? "").trim() && !videoUrl)) return failure("Dados incompletos.");
  try {
    const { data, error } = await supabaseClient().rpc(
      "criar_post",
      parametrosCriarPost(professorId, content, imageUrl, videoUrl),
    );
    if (error) return failure(error.message);
    const result = typeof data === "string" ? JSON.parse(data) : data;
    if (!result?.ok) return failure(result?.error ?? "Não foi possível publicar.");
    return { ok: true, postId: result.post_id };
  } catch (error) {
    return failure(error?.message ?? "Não foi possível publicar.");
  }
}

export async function listarPosts(professorId) {
  if (!professorId) return failure("Professor não informado.");
  try {
    const { data, error } = await supabaseClient()
      .from("posts")
      .select("id, author_id, content, image_url, video_url, created_at")
      .eq("professor_id", professorId)
      .order("created_at", { ascending: false });
    if (error) return failure(error.message);
    const ids = (data ?? []).map((p) => p.id);
    let likes = [];
    let comments = [];
    if (ids.length > 0) {
      const [curtidas, comentarios] = await Promise.all([
        supabaseClient().from("post_likes").select("post_id, user_id").in("post_id", ids),
        supabaseClient().from("post_comments").select("post_id").in("post_id", ids),
      ]);
      likes = curtidas.data ?? [];
      comments = comentarios.data ?? [];
    }
    return { ok: true, posts: contagensDoFeed(data ?? [], likes, comments) };
  } catch (error) {
    return failure(error?.message ?? "Não foi possível listar posts.");
  }
}

export async function removerPost(postId) {
  if (!postId) return failure("Post não informado.");
  try {
    const { data, error } = await supabaseClient().rpc("remover_post", { p_post_id: postId });
    if (error) return failure(error.message);
    const result = typeof data === "string" ? JSON.parse(data) : data;
    if (!result?.ok) return failure(result?.error ?? "Não foi possível remover.");
    return { ok: true };
  } catch (error) {
    return failure(error?.message ?? "Não foi possível remover.");
  }
}

export async function criarComentario(postId, content) {
  if (!postId || !content?.trim()) return failure("Dados incompletos.");
  try {
    const { data, error } = await supabaseClient().rpc("criar_comentario", { p_post_id: postId, p_content: content.trim() });
    if (error) return failure(error.message);
    const result = typeof data === "string" ? JSON.parse(data) : data;
    if (!result?.ok) return failure(result?.error ?? "Não foi possível comentar.");
    return { ok: true };
  } catch (error) {
    return failure(error?.message ?? "Não foi possível comentar.");
  }
}

export async function listarComentarios(postId) {
  if (!postId) return failure("Post não informado.");
  try {
    const { data, error } = await supabaseClient()
      .from("post_comments")
      .select("id, author_id, content, created_at")
      .eq("post_id", postId)
      .order("created_at", { ascending: true });
    return error ? failure(error.message) : { ok: true, comments: data ?? [] };
  } catch (error) {
    return failure(error?.message ?? "Não foi possível listar comentários.");
  }
}

export async function removerComentario(commentId) {
  if (!commentId) return failure("Comentário não informado.");
  try {
    const { data, error } = await supabaseClient().rpc("remover_comentario", { p_comment_id: commentId });
    if (error) return failure(error.message);
    const result = typeof data === "string" ? JSON.parse(data) : data;
    if (!result?.ok) return failure(result?.error ?? "Não foi possível remover.");
    return { ok: true };
  } catch (error) {
    return failure(error?.message ?? "Não foi possível remover.");
  }
}

export async function curtirPost(postId) {
  if (!postId) return failure("Post não informado.");
  try {
    const { data, error } = await supabaseClient().rpc("curtir_post", { p_post_id: postId });
    if (error) return failure(error.message);
    const result = typeof data === "string" ? JSON.parse(data) : data;
    if (!result?.ok) return failure(result?.error ?? "Não foi possível curtir.");
    return { ok: true };
  } catch (error) {
    return failure(error?.message ?? "Não foi possível curtir.");
  }
}

export async function descurtirPost(postId) {
  if (!postId) return failure("Post não informado.");
  try {
    const { data, error } = await supabaseClient().rpc("descurtir_post", { p_post_id: postId });
    if (error) return failure(error.message);
    const result = typeof data === "string" ? JSON.parse(data) : data;
    if (!result?.ok) return failure(result?.error ?? "Não foi possível descurtir.");
    return { ok: true };
  } catch (error) {
    return failure(error?.message ?? "Não foi possível descurtir.");
  }
}

export async function listarNotificacoes() {
  const userId = await cloudUserId();
  if (!userId) return failure("Sem sessão ativa.");
  try {
    const { data, error } = await supabaseClient()
      .from("notifications")
      .select("id, type, title, body, read, created_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(50);
    return error ? failure(error.message) : { ok: true, notifications: data ?? [] };
  } catch (error) {
    return failure(error?.message ?? "Não foi possível listar notificações.");
  }
}

export async function listarMeusLikes() {
  const userId = await cloudUserId();
  if (!userId) return { ok: true, ids: [] };
  try {
    const { data, error } = await supabaseClient()
      .from("post_likes")
      .select("post_id")
      .eq("user_id", userId);
    if (error) return { ok: true, ids: [] };
    return { ok: true, ids: (data ?? []).map((r) => r.post_id) };
  } catch {
    return { ok: true, ids: [] };
  }
}

export async function contarNotificacoesNaoLidas() {
  const userId = await cloudUserId();
  if (!userId) return { ok: true, count: 0 };
  try {
    const { count, error } = await supabaseClient()
      .from("notifications")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId)
      .eq("read", false);
    return error ? { ok: false, count: 0 } : { ok: true, count: count ?? 0 };
  } catch {
    return { ok: true, count: 0 };
  }
}

export async function marcarNotificacaoLida(id) {
  if (!id) return failure("Notificação não informada.");
  try {
    await supabaseClient().from("notifications").update({ read: true }).eq("id", id);
    return { ok: true };
  } catch (error) {
    return failure(error?.message ?? "Não foi possível marcar.");
  }
}

export async function marcarTodasNotificacoesLidas() {
  const userId = await cloudUserId();
  if (!userId) return failure("Sem sessão ativa.");
  try {
    await supabaseClient().from("notifications").update({ read: true }).eq("user_id", userId).eq("read", false);
    return { ok: true };
  } catch (error) {
    return failure(error?.message ?? "Não foi possível marcar.");
  }
}

/** LGPD — apaga a conta na nuvem; as tabelas relacionadas caem em cascata. */
export async function apagarMinhaConta() {
  const userId = await cloudUserId();
  if (!userId) return failure("Sem sessão ativa.");
  try {
    const { data, error } = await supabaseClient().rpc("apagar_minha_conta");
    if (error) return failure(error.message);
    const result = typeof data === "string" ? JSON.parse(data) : data;
    if (!result?.ok) return failure(result?.error ?? "Não foi possível apagar a conta.");
    return { ok: true };
  } catch (error) {
    return failure(error?.message ?? "Não foi possível apagar a conta.");
  }
}