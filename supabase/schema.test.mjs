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
