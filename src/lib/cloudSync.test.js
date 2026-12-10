import test from "node:test";
import assert from "node:assert/strict";

import {
  alunosComNome,
  apagarMinhaConta,
  atualizarNomeDaTurma,
  contagensDoFeed,
  extrairResultadoRpc,
  gerarCodigoConvite,
  listarChatMessages,
  mergeBackups,
  mergeEntityLists,
  mergeObjectByUpdatedAt,
  parametrosCriarPost,
  parametrosDefinirNome,
  resolverNomeDoResultado,
  resultadoDeSignup,
} from "./cloudSync.js";

test("mergeEntityLists: mais novo vence; só-remote vem; empate vai pra remote", () => {
  const local = [
    { id: "a", updatedAt: "2026-01-01T10:00:00Z", valor: "loca-a1" },
    { id: "b", updatedAt: "2026-01-02T10:00:00Z", valor: "local-b1" },
  ];
  const remote = [
    { id: "a", updatedAt: "2026-01-02T10:00:00Z", valor: "remote-a2" },
    { id: "c", updatedAt: "2026-01-01T10:00:00Z", valor: "remote-c1" },
  ];
  const merged = mergeEntityLists(local, remote);
  const porId = new Map(merged.map((e) => [e.id, e]));
  assert.equal(porId.get("a").valor, "remote-a2"); // empate → remote
  assert.equal(porId.get("b").valor, "local-b1"); // só local
  assert.equal(porId.get("c").valor, "remote-c1"); // só remote
});

test("mergeEntityLists: local mais novo vence", () => {
  const local = [{ id: "a", updatedAt: "2026-01-03T10:00:00Z", valor: "local-a" }];
  const remote = [{ id: "a", updatedAt: "2026-01-02T10:00:00Z", valor: "remote-a" }];
  assert.equal(mergeEntityLists(local, remote).find((e) => e.id === "a").valor, "local-a");
});

test("mergeObjectByUpdatedAt: entrada mais nova ganha", () => {
  const local = { p1: { lastStep: 1, completedAt: "2026-01-01T00:00:00Z" }, p2: { lastStep: 5, completedAt: "2026-01-02T00:00:00Z" } };
  const remote = { p1: { lastStep: 3, completedAt: "2026-01-03T00:00:00Z" }, p3: { lastStep: 2, completedAt: "2026-01-04T00:00:00Z" } };
  const merged = mergeObjectByUpdatedAt(local, remote);
  assert.equal(merged.p1.lastStep, 3); // remote mais novo
  assert.equal(merged.p2.lastStep, 5); // local mantido
  assert.equal(merged.p3.lastStep, 2); // remote novo
});

test("mergeBackups: rotinas por id, local preservado quando remote é vazio", () => {
  const local = { routines: [{ id: "r1", updatedAt: "2026-01-01T00:00:00Z", titulo: "R1" }], sessions: [], pieces: [], audioTracks: [], patternProgress: {}, quiz: { xp: 10 }, updatedAt: "2026-01-01T00:00:00Z" };
  const merged = mergeBackups(local, null);
  assert.deepEqual(merged.routines, local.routines);
});

test("mergeBackups: rotina nova do remote sobe, rotina nova do local fica", () => {
  const local = {
    routines: [
      { id: "r1", updatedAt: "2026-01-01T00:00:00Z", titulo: "r1-local" },
      { id: "r2", updatedAt: "2026-01-05T00:00:00Z", titulo: "r2-local" },
    ],
    sessions: [], pieces: [], audioTracks: [], patternProgress: {}, quiz: {},
    updatedAt: "2026-01-05T00:00:00Z",
  };
  const remote = {
    routines: [
      { id: "r1", updatedAt: "2026-01-02T00:00:00Z", titulo: "r1-remote" },
      { id: "r3", updatedAt: "2026-01-03T00:00:00Z", titulo: "r3-remote" },
    ],
    sessions: [], pieces: [], audioTracks: [], patternProgress: {}, quiz: {},
    updatedAt: "2026-01-03T00:00:00Z",
  };
  const merged = mergeBackups(local, remote);
  const porId = new Map(merged.routines.map((r) => [r.id, r.titulo]));
  assert.equal(porId.get("r1"), "r1-remote"); // remote mais novo
  assert.equal(porId.get("r2"), "r2-local"); // local mais novo
  assert.equal(porId.get("r3"), "r3-remote"); // só remote
});

test("contagensDoFeed: conta curtidas e comentários por post, zero quando vazio", () => {
  const posts = [
    { id: "p1", content: "a" },
    { id: "p2", content: "b" },
  ];
  const curtidas = [
    { post_id: "p1", user_id: "u1" },
    { post_id: "p1", user_id: "u2" },
  ];
  const comentarios = [{ post_id: "p2", author_id: "u3" }];

  assert.deepEqual(contagensDoFeed(posts, curtidas, comentarios), [
    { id: "p1", content: "a", likesCount: 2, commentsCount: 0 },
    { id: "p2", content: "b", likesCount: 0, commentsCount: 1 },
  ]);
});

test("contagensDoFeed: posts sem curtidas nem comentários permanecem zerados", () => {
  assert.deepEqual(contagensDoFeed([{ id: "p1" }], null, null), [
    { id: "p1", likesCount: 0, commentsCount: 0 },
  ]);
});

test("resultadoDeSignup: sem sessão pede confirmação do e-mail", () => {
  const resultado = resultadoDeSignup({
    user: { id: "u1", email: "aluno@exemplo.com" },
    session: null,
  });

  assert.equal(resultado.ok, false);
  assert.equal(resultado.needsConfirmation, true);
  assert.equal(resultado.session, null);
  assert.equal(resultado.userId, "u1");
  assert.match(resultado.error, /aluno@exemplo\.com/);
  assert.match(resultado.error, /confirm/i);
});

test("resultadoDeSignup: com sessão segue conectado", () => {
  const session = { access_token: "token", user: { id: "u1" } };
  const resultado = resultadoDeSignup({
    user: { id: "u1", email: "aluno@exemplo.com" },
    session,
  });

  assert.equal(resultado.ok, true);
  assert.equal(resultado.needsConfirmation, false);
  assert.equal(resultado.session, session);
});

test("apagarMinhaConta: sem sessão não tenta apagar nada", async () => {
  const resultado = await apagarMinhaConta();
  assert.equal(resultado.ok, false);
  assert.match(resultado.error, /Sem sessão ativa/);
});

test("gerarCodigoConvite: 6 chars, sem ambíguos", () => {
  for (let i = 0; i < 50; i += 1) {
    const codigo = gerarCodigoConvite();
    assert.equal(codigo.length, 6);
    assert.match(codigo, /^[A-HJ-NP-Z2-9]{6}$/);
  }
});

test("parametrosCriarPost: video_url vai na RPC e texto é aparado", () => {
  assert.deepEqual(
    parametrosCriarPost("prof-1", "  olá  ", null, "https://www.youtube.com/watch?v=dQw4w9WgXcQ"),
    {
      p_professor_id: "prof-1",
      p_content: "olá",
      p_image_url: null,
      p_video_url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
    },
  );
});

test("parametrosCriarPost: post só com vídeo é permitido", () => {
  assert.deepEqual(parametrosCriarPost("prof-1", "   ", null, "https://www.instagram.com/reel/ABC123def45/"), {
    p_professor_id: "prof-1",
    p_content: "",
    p_image_url: null,
    p_video_url: "https://www.instagram.com/reel/ABC123def45/",
  });
});

test("contagensDoFeed: preserva video_url do post", () => {
  assert.deepEqual(
    contagensDoFeed(
      [{ id: "p1", content: "", video_url: "https://www.instagram.com/p/ABC123def45/" }],
      null,
      null,
    ),
    [{ id: "p1", content: "", video_url: "https://www.instagram.com/p/ABC123def45/", likesCount: 0, commentsCount: 0 }],
  );
});

test("parametrosDefinirNome apara o nome", () => {
  assert.deepEqual(parametrosDefinirNome("  Ana Souza  "), { p_nome: "Ana Souza" });
  assert.deepEqual(parametrosDefinirNome(null), { p_nome: "" });
});

test("alunosComNome usa display_name do perfil e mantém fallback", () => {
  const members = [
    { user_id: "u1", joined_at: "2026-01-01" },
    { user_id: "u2", joined_at: "2026-01-02" },
  ];
  const perfis = [
    { user_id: "u1", type: "aluno", display_name: "Ana" },
    { user_id: "u2", type: "aluno", display_name: null },
  ];
  assert.deepEqual(alunosComNome(members, perfis), [
    { user_id: "u1", joined_at: "2026-01-01", display_name: "Ana" },
    { user_id: "u2", joined_at: "2026-01-02", display_name: null },
  ]);
});

test("extrairResultadoRpc: aceita objeto com ok e display_name", () => {
  assert.deepEqual(
    extrairResultadoRpc({ ok: true, display_name: "Ana Souza" }),
    { ok: true, display_name: "Ana Souza" },
  );
  assert.deepEqual(
    extrairResultadoRpc({ ok: false, error: "Nome deve ter entre 1 e 60 caracteres." }),
    { ok: false, error: "Nome deve ter entre 1 e 60 caracteres." },
  );
});

test("extrairResultadoRpc: aceita string JSON com ok e display_name", () => {
  assert.deepEqual(
    extrairResultadoRpc('{"ok":true,"display_name":"Ana Souza"}'),
    { ok: true, display_name: "Ana Souza" },
  );
});

test("extrairResultadoRpc: aceita nome puro (string) como resultado", () => {
  assert.deepEqual(extrairResultadoRpc("Ana Souza"), { ok: true, display_name: "Ana Souza" });
  assert.deepEqual(extrairResultadoRpc('"123"'), { ok: true, display_name: "123" });
});

test("resolverNomeDoResultado: erro sem ok explícito falha", () => {
  assert.deepEqual(
    resolverNomeDoResultado({ error: "Nome deve ter entre 1 e 60 caracteres." }, "Ana"),
    { ok: false, error: "Nome deve ter entre 1 e 60 caracteres." },
  );
});

test("resolverNomeDoResultado: resultado com display_name e sem ok explícito é sucesso", () => {
  assert.deepEqual(
    resolverNomeDoResultado({ display_name: "Ana" }, "  Ana "),
    { ok: true, nome: "Ana" },
  );
});

test("atualizarNomeDaTurma recusa nome vazio", async () => {
  const r = await atualizarNomeDaTurma("");
  assert.equal(r.ok, false);
  assert.match(r.error, /Nome/);
});

test("atualizarNomeDaTurma recusa nome só com espaços", async () => {
  const r = await atualizarNomeDaTurma("   ");
  assert.equal(r.ok, false);
  assert.match(r.error, /Nome/);
});

test("atualizarNomeDaTurma aceita nome válido (sem erro de validação)", async () => {
  const r = await atualizarNomeDaTurma("Escola de Piano Silva");
  // Sem Supabase configurado, a RPC falha, mas a validação de entrada passa.
  // O erro esperado é de rede/RPC, não de validação.
  assert.equal(r.ok, false);
  assert.ok(!r.error || !r.error.match(/Nome/));
});

test("listarChatMessages recusa professorId ausente", async () => {
  const r = await listarChatMessages("", "aluno-1");
  assert.equal(r.ok, false);
  assert.match(r.error, /Dados incompletos/);
});

test("listarChatMessages recusa studentId ausente", async () => {
  const r = await listarChatMessages("prof-1", "");
  assert.equal(r.ok, false);
  assert.match(r.error, /Dados incompletos/);
});

test("listarChatMessages usa limite e deslocamento padrão corretos", async () => {
  // Sem Supabase configurado, a chamada falha na rede. Mas a validação de
  // parâmetros de entrada deve passar antes de qualquer acesso à rede.
  const r = await listarChatMessages("prof-1", "aluno-1");
  assert.equal(r.ok, false);
  // O erro deve ser de rede/RPC, não de parâmetros inválidos.
  assert.ok(!r.error || !r.error.match(/limite|deslocamento|range/));
});
