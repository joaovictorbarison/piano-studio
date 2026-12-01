/**
 * O `schema.sql` precisa ser reaplicável no Supabase: todo `CREATE POLICY`
 * deve ter um `DROP POLICY IF EXISTS` correspondente antes dele. Sem isso,
 * rodar o arquivo uma segunda vez falha com 42710 (policy already exists).
 *
 *Este teste lê o SQL como texto — não exige banco nem credenciais.
 */

import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const schema = readFileSync(fileURLToPath(new URL("./schema.sql", import.meta.url)), "utf8");

const criacoes = [...schema.matchAll(/CREATE POLICY\s+"([^"]+)"\s+ON\s+(\w+)/g)].map(
  (match) => ({ nome: match[1], tabela: match[2], posicao: match.index }),
);
const remocoes = [...schema.matchAll(/DROP POLICY IF EXISTS\s+"([^"]+)"\s+ON\s+(\w+)/g)].map(
  (match) => ({ nome: match[1], tabela: match[2], posicao: match.index }),
);

test("schema.sql: toda política criada é precedida do seu DROP IF EXISTS", () => {
  assert.ok(criacoes.length > 0, "nenhuma CREATE POLICY encontrada no schema");

  const semDrop = criacoes.filter(
    (criacao) =>
      !remocoes.some(
        (remocao) =>
          remocao.nome === criacao.nome &&
          remocao.tabela === criacao.tabela &&
          remocao.posicao < criacao.posicao,
      ),
  );

  assert.deepEqual(
    semDrop.map(({ nome, tabela }) => `${tabela}: ${nome}`),
    [],
    "políticas que falhariam com 42710 ao reaplicar o schema",
  );
});

test("schema.sql: posts aceita video_url canônico com CHECK de formato", () => {
  assert.match(schema, /ADD COLUMN IF NOT EXISTS video_url TEXT/);
  assert.match(schema, /DROP CONSTRAINT IF EXISTS posts_video_url_formato/);
  assert.match(schema, /ADD CONSTRAINT posts_video_url_formato CHECK/);
  assert.match(schema, /youtube\\.com\/watch\\\?v=\[A-Za-z0-9_-\]\{11\}/);
  assert.match(schema, /instagram\\.com\/\(p\|reel\)\/\[A-Za-z0-9_-\]\{11,30\}\//);
});

test("schema.sql: criar_post troca a assinatura e notifica vídeo sem texto", () => {
  assert.match(schema, /DROP FUNCTION IF EXISTS public\.criar_post\(UUID, TEXT, TEXT\)/);
  assert.match(
    schema,
    /public\.criar_post\(p_professor_id UUID, p_content TEXT, p_image_url TEXT, p_video_url TEXT\)/,
  );
  assert.match(schema, /INSERT INTO posts \(professor_id, author_id, content, image_url, video_url\)/);
  assert.match(schema, /GRANT EXECUTE ON FUNCTION public\.criar_post\(UUID, TEXT, TEXT, TEXT\) TO anon/);
  assert.match(schema, /Compartilhou um vídeo/);
});

test("schema.sql: display_name existe e nome não é público", () => {
  assert.match(schema, /ALTER TABLE profiles ADD COLUMN IF NOT EXISTS display_name TEXT/);
  assert.match(schema, /CREATE POLICY "perfil próprio visível" ON profiles FOR SELECT USING \(auth\.uid\(\) = user_id\)/);
  assert.match(schema, /CREATE POLICY "professor vê perfil dos próprios alunos" ON profiles FOR SELECT/);
  assert.doesNotMatch(schema, /CREATE POLICY "tipo visível para qualquer pessoa"/);
});

test("schema.sql: RPCs de nome e tipo têm DROP prévio e grant", () => {
  assert.match(schema, /DROP FUNCTION IF EXISTS public\.definir_meu_nome\(TEXT\)/);
  assert.match(schema, /public\.definir_meu_nome\(p_nome TEXT\) RETURNS JSONB/);
  assert.match(schema, /GRANT EXECUTE ON FUNCTION public\.definir_meu_nome\(TEXT\) TO anon/);
  assert.match(schema, /DROP FUNCTION IF EXISTS public\.tipo_da_conta\(UUID\)/);
  assert.match(schema, /public\.tipo_da_conta\(p_user_id UUID\) RETURNS TEXT/);
  assert.match(schema, /GRANT EXECUTE ON FUNCTION public\.tipo_da_conta\(UUID\) TO anon/);
  assert.match(schema, /char_length\(v_nome\) > 60/);
});

test("schema.sql: curadoria tem tabela, unicidade e coluna de vídeos anulável", () => {
  assert.match(schema, /CREATE TABLE IF NOT EXISTS piece_curations/);
  assert.match(schema, /UNIQUE \(professor_id, catalog_id\)/);
  assert.match(schema, /videos JSONB,/);
  assert.doesNotMatch(schema, /videos JSONB NOT NULL/);
  assert.match(schema, /GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE piece_curations TO anon/);
});

test("schema.sql: políticas de curadoria são reaplicáveis", () => {
  const nomes = [
    "professor lê próprias curadorias",
    "aluno lê curadorias do professor",
    "professor cria curadoria",
    "professor atualiza curadoria",
    "professor remove curadoria",
  ];
  for (const nome of nomes) {
    assert.match(schema, new RegExp(`DROP POLICY IF EXISTS "${nome}" ON piece_curations`));
    assert.match(schema, new RegExp(`CREATE POLICY "${nome}"\\s+ON piece_curations`));
  }
});

test("schema.sql: bucket curadoria é privado e tem políticas de Storage", () => {
  assert.match(schema, /VALUES \('curadoria', 'curadoria', false\)/);
  const nomes = [
    "professor lê arquivos da curadoria",
    "aluno lê arquivos da curadoria",
    "professor envia arquivo da curadoria",
    "professor remove arquivo da curadoria",
  ];
  for (const nome of nomes) {
    assert.match(schema, new RegExp(`DROP POLICY IF EXISTS "${nome}" ON storage\\.objects`));
    assert.match(schema, new RegExp(`CREATE POLICY "${nome}"\\s+ON storage\\.objects`));
  }
});

test("schema.sql: backing_tracks tem tabela e unicidade", () => {
  assert.match(schema, /CREATE TABLE IF NOT EXISTS backing_tracks/);
  assert.match(schema, /UNIQUE \(professor_id, id\)/);
  assert.match(schema, /GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE backing_tracks TO anon/);
});

test("schema.sql: políticas de backing_tracks são reaplicáveis", () => {
  const nomes = [
    "professor lê próprias faixas",
    "aluno lê faixas do professor",
    "professor cria faixa",
    "professor atualiza faixa",
    "professor remove faixa",
  ];
  for (const nome of nomes) {
    assert.match(schema, new RegExp(`DROP POLICY IF EXISTS "${nome}" ON backing_tracks`));
    assert.match(schema, new RegExp(`CREATE POLICY "${nome}"\\s+ON backing_tracks`));
  }
});

test("schema.sql: bucket faixas é privado e tem políticas de Storage", () => {
  assert.match(schema, /VALUES \('faixas', 'faixas', false\)/);
  const nomes = [
    "professor lê arquivos de faixas",
    "aluno lê arquivos de faixas",
    "professor envia arquivo de faixa",
    "professor remove arquivo de faixa",
  ];
  for (const nome of nomes) {
    assert.match(schema, new RegExp(`DROP POLICY IF EXISTS "${nome}" ON storage\\.objects`));
    assert.match(schema, new RegExp(`CREATE POLICY "${nome}"\\s+ON storage\\.objects`));
  }
});
