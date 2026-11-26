# Vídeos na comunidade por link (F7D) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Permitir que professor e alunos compartilhem vídeos no feed colando um link do YouTube ou do Instagram, com embed quando possível e link externo como fallback, sem upload de arquivo.

**Architecture:** Uma URL canônica validada no cliente e no banco (`posts.video_url`) alimenta dois renderizadores: `YouTubePlayer` (iframe) e `InstagramPlayer` (oEmbed oficial com fallback). Toda escrita passa pela RPC `criar_post` ampliada para 4 argumentos; nada do retorno do oEmbed é persistido.

**Tech Stack:** React 19, Vite 8, Tailwind 4, Supabase (Postgres/RLS/RPCs), `node --test`, esbuild para testes SSR.

**Spec:** `docs/superpowers/specs/2026-11-25-videos-comunidade-design.md`

## Global Constraints

- Toda operação de nuvem retorna `{ ok, error }` e nunca lança.
- Nenhum upload de vídeo: só a URL canônica é guardada no Supabase.
- YouTube canônico: `https://www.youtube.com/watch?v=<11 chars [A-Za-z0-9_-]>`.
- Instagram canônico: `https://www.instagram.com/p/<shortcode>/` ou `/reel/<shortcode>/`, shortcode de 11 a 30 chars `[A-Za-z0-9_-]`.
- Instagram oEmbed: `GET https://graph.facebook.com/v27.0/instagram_oembed`, sem token, com `omitscript=true&maxwidth=658`, limite de 1.000 req/h; CORS `*`. Nunca salvar o `html`/metadados retornados (nem no Supabase, nem no `localStorage`).
- Sem dependências novas (nada de jsdom/Testing Library); testes de componente continuam no padrão SSR com esbuild.
- Supabase Free: 1 GB storage, 50 MB por arquivo, 5 GB egress/mês; Pro a partir de US$ 25/mês. YouTube `videos.insert`: bucket próprio de 100 chamadas/dia + 10.000 units/dia.
- `schema.sql` precisa ser reaplicável: `DROP POLICY IF EXISTS` antes de cada `CREATE POLICY`; assinatura antiga de `criar_post(UUID, TEXT, TEXT)` precisa de `DROP FUNCTION IF EXISTS`.
- RLS existente não muda (grants `TO anon` seguem o padrão atual).
- Alvos de toque de pelo menos 44 px; links externos com `target="_blank" rel="noopener noreferrer"` e texto visível.
- Não executar `git commit`, `git push` nem abrir PR sem consentimento explícito do João. Os passos de commit abaixo são opcionais e devem ser pulados por padrão.
- Verificação final obrigatória: `npm test`, `npm run lint` (0 erros), `npm run build` (✓).

## Review Focus

1. **Link do Instagram de conta privada, Story ou com embed desativado** → deve virar link externo, nunca card vazio. Teste: `resultadoDoOEmbed` com erro HTTP e com HTML sem `instagram-media` (Task 5).
2. **Link colado que não é YouTube/Instagram (Facebook, TikTok, perfil do Instagram)** → erro inline em português, nada publicado. Teste: `normalizarLinkVideo` com URLs inválidas (Task 1).
3. **Reaplicação do `schema.sql` com a RPC antiga de 3 argumentos ainda no banco** → precisa dropar a assinatura antiga e dar grant na nova. Teste: asserções estruturais em `schema.test.mjs` (Task 2).
4. **Post só com vídeo, sem texto** → deve ser salvo e gerar notificação "Compartilhou um vídeo". Testes: `parametrosCriarPost` aceita texto vazio com `videoUrl` (Task 3) e presença da string no SQL (Task 2).
5. **HTML retornado pelo oEmbed com `<script>` ou conteúdo inesperado** → nunca injetado no DOM. Teste: `htmlSeguro` remove scripts e rejeita HTML sem `instagram-media` (Task 5).

---

## File Structure

- `src/lib/videoLinks.js` **(novo)** — normalização/validação de URLs, detecção de provider e construção do iframe do YouTube. Funções puras.
- `src/lib/videoLinks.test.js` **(novo)** — testes das funções puras acima.
- `src/components/YouTubePlayer.jsx` **(modificar)** — passa a usar `srcDoEmbed` do módulo puro; markup atual permanece.
- `src/components/YouTubePlayer.ssr.test.mjs` **(novo)** — fumaça SSR com link `youtu.be`.
- `src/lib/instagramEmbed.js` **(novo)** — montagem da URL do oEmbed e decisão embed/fallback com higienização do HTML.
- `src/lib/instagramEmbed.test.js` **(novo)** — testes puros de decisão e higienização.
- `src/components/InstagramPlayer.jsx` **(novo)** — componente com estados carregando/embed/fallback e carregamento idempotente do `embed.js`.
- `src/components/InstagramPlayer.ssr.test.mjs` **(novo)** — fumaça SSR: estado inicial sem scripts injetados.
- `src/lib/cloudSync.js` **(modificar)** — `criarPost` com 4º parâmetro, helper `parametrosCriarPost`, `listarPosts` selecionando `video_url`.
- `src/lib/cloudSync.test.js` **(modificar)** — testes do helper e da preservação de `video_url`.
- `supabase/schema.sql` **(modificar)** — coluna, CHECK, RPC de 4 argumentos, grants.
- `supabase/schema.test.mjs` **(modificar)** — asserções estruturais das mudanças.
- `src/components/VideoComposer.jsx` **(novo)** — composer isolado (textarea + link + erro) para poder ser testado por SSR sem depender do efeito que resolve o professor.
- `src/components/VideoComposer.ssr.test.mjs` **(novo)** — fumaça SSR do composer.
- `src/screens/ComunidadeScreen.jsx` **(modificar)** — usa `VideoComposer` e adiciona bloco de vídeo no card.
- `src/screens/PrivacidadeScreen.jsx` **(modificar)** — explicação sobre links externos.
- `src/screens/PrivacidadeScreen.ssr.test.mjs` **(modificar)** — assert do novo texto.
- `docs/DIARIO.md`, `docs/PLANO-DESENVOLVIMENTO.md` **(modificar)** — registro da F7D.

---

### Task 1: Normalizador de links de vídeo

**Files:**
- Create: `src/lib/videoLinks.js`
- Test: `src/lib/videoLinks.test.js`

**Interfaces:**
- Consumes: nada.
- Produces:
  - `normalizarLinkVideo(input: string) => { ok: true, provider: "youtube" | "instagram", url: string } | { ok: false, error: string }`
  - `providerDoVideo(url: string) => "youtube" | "instagram" | null`
  - `srcDoEmbed(url: string) => string | null`

- [ ] **Step 1: Write the failing tests**

`src/lib/videoLinks.test.js` deve importar as três funções acima de `./videoLinks.js` e conter:

```js
test("normalizarLinkVideo: watch, youtu.be, shorts, live e embed viram watch canônico", () => {
  const id = "dQw4w9WgXcQ";
  const entradas = [
    `https://www.youtube.com/watch?v=${id}&t=30`,
    `https://youtu.be/${id}`,
    `https://www.youtube.com/shorts/${id}`,
    `https://www.youtube.com/live/${id}`,
    `https://www.youtube.com/embed/${id}`,
    `http://m.youtube.com/watch?v=${id}`,
  ];
  for (const entrada of entradas) {
    assert.deepEqual(normalizarLinkVideo(entrada), {
      ok: true,
      provider: "youtube",
      url: `https://www.youtube.com/watch?v=${id}`,
    });
  }
});

test("normalizarLinkVideo: p, reel e reels viram canônico do Instagram", () => {
  const code = "ABC123def45";
  const casos = [
    [`https://www.instagram.com/p/${code}/?igsh=abc`, `p`],
    [`https://instagram.com/reel/${code}/`, `reel`],
    [`https://www.instagram.com/reels/${code}`, `reel`],
  ];
  for (const [entrada, tipo] of casos) {
    assert.deepEqual(normalizarLinkVideo(entrada), {
      ok: true,
      provider: "instagram",
      url: `https://www.instagram.com/${tipo}/${code}/`,
    });
  }
});

test("normalizarLinkVideo: rejeita domínio outro, perfil, shortcode curto e texto solto", () => {
  for (const entrada of [
    "https://www.facebook.com/watch/?v=123",
    "https://www.instagram.com/algumperfil/",
    "https://www.instagram.com/p/abc/",
    "https://www.youtube.com/watch?v=curto",
    "não é link",
    "",
  ]) {
    const resultado = normalizarLinkVideo(entrada);
    assert.equal(resultado.ok, false);
    assert.match(resultado.error, /link|Link|YouTube|Instagram/);
  }
});

test("providerDoVideo: reconhece apenas os dois provedores canônicos", () => {
  assert.equal(providerDoVideo("https://www.youtube.com/watch?v=dQw4w9WgXcQ"), "youtube");
  assert.equal(providerDoVideo("https://www.instagram.com/reel/ABC123def45/"), "instagram");
  assert.equal(providerDoVideo("https://facebook.com/x"), null);
});

test("srcDoEmbed: monta iframe do YouTube e preserva playlist", () => {
  assert.equal(
    srcDoEmbed("https://www.youtube.com/watch?v=dQw4w9WgXcQ"),
    "https://www.youtube.com/embed/dQw4w9WgXcQ?rel=0",
  );
  assert.equal(
    srcDoEmbed("https://youtu.be/dQw4w9WgXcQ"),
    "https://www.youtube.com/embed/dQw4w9WgXcQ?rel=0",
  );
  assert.equal(
    srcDoEmbed("https://www.youtube.com/watch?list=PL123"),
    "https://www.youtube.com/embed/videoseries?list=PL123",
  );
  assert.equal(srcDoEmbed("https://www.instagram.com/p/ABC123def45/"), null);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test src/lib/videoLinks.test.js`
Expected: FAIL com `Cannot find module './videoLinks.js'`.

- [ ] **Step 3: Implement `src/lib/videoLinks.js`**

Use `new URL(input.trim())`, aceite apenas `http:`/`https:`, normalize para `https://`. Hosts do YouTube: `youtube.com`, `www.youtube.com`, `m.youtube.com`, `youtu.be`, `www.youtu.be`. IDs: `^[A-Za-z0-9_-]{11}$`. Hosts do Instagram: `instagram.com`, `www.instagram.com`; primeiro segmento do path em `p`/`reel`/`reels`; shortcode `^[A-Za-z0-9_-]{11,30}$`; `/reels/` vira `/reel/`. Mensagens de erro: `"Cole um link do YouTube ou do Instagram."` para host/path desconhecido, `"Link do YouTube inválido."` ou `"Link do Instagram inválido."` para ID/shortcode inválido. `srcDoEmbed` deve continuar aceitando `?list=` (playlist) como o player atual.

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test src/lib/videoLinks.test.js`
Expected: PASS (5 testes).

- [ ] **Step 5: Commit (opcional — pular sem consentimento explícito)**

```bash
git add src/lib/videoLinks.js src/lib/videoLinks.test.js
git commit -m "feat: normalizador de links de vídeo do YouTube e Instagram"
```

---

### Task 2: Banco — coluna, CHECK e RPC de 4 argumentos

**Files:**
- Modify: `supabase/schema.sql` (bloco F7C: tabela `posts`, policies, RPCs e grants)
- Test: `supabase/schema.test.mjs`

**Interfaces:**
- Consumes: nada.
- Produces: `posts.video_url TEXT`; constraint `posts_video_url_formato`; RPC `public.criar_post(UUID, TEXT, TEXT, TEXT)` com `p_video_url TEXT`.

- [ ] **Step 1: Write the failing tests**

Acrescente em `supabase/schema.test.mjs`:

```js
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
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test supabase/schema.test.mjs`
Expected: FAIL nos dois testes novos.

- [ ] **Step 3: Modify `supabase/schema.sql`**

Dentro do bloco F7C, na ordem:
1. `ALTER TABLE posts ADD COLUMN IF NOT EXISTS video_url TEXT;`
2. `ALTER TABLE posts DROP CONSTRAINT IF EXISTS posts_video_url_formato;` seguido de `ADD CONSTRAINT ... CHECK (video_url IS NULL OR video_url ~ ... OR video_url ~ ...)` com os dois regex canônicos (`^https://www\.youtube\.com/watch\?v=[A-Za-z0-9_-]{11}$` e `^https://www\.instagram\.com/(p|reel)/[A-Za-z0-9_-]{11,30}/$`).
3. `DROP FUNCTION IF EXISTS public.criar_post(UUID, TEXT, TEXT);` antes da definição da RPC.
4. `CREATE OR REPLACE FUNCTION public.criar_post(p_professor_id UUID, p_content TEXT, p_image_url TEXT, p_video_url TEXT)` mantendo a verificação de acesso e o loop de notificações; INSERT passa a incluir `video_url`; corpo da notificação passa a ser `CASE WHEN btrim(p_content) = '' AND p_video_url IS NOT NULL THEN 'Compartilhou um vídeo' ELSE left(p_content, 80) END`.
5. Substituir o `GRANT EXECUTE ON FUNCTION public.criar_post(UUID, TEXT, TEXT) TO anon;` pelo grant com 4 argumentos.

Não alterar nenhuma policy existente.

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test supabase/schema.test.mjs`
Expected: PASS (3 testes, incluindo o de `DROP POLICY`).

- [ ] **Step 5: Commit (opcional — pular sem consentimento explícito)**

```bash
git add supabase/schema.sql supabase/schema.test.mjs
git commit -m "feat: video_url no feed e RPC criar_post com 4 argumentos"
```

---

### Task 3: cloudSync — envio e leitura de `video_url`

**Files:**
- Modify: `src/lib/cloudSync.js:1135-1176`
- Test: `src/lib/cloudSync.test.js`

**Interfaces:**
- Consumes: RPC `criar_post` de 4 argumentos (Task 2).
- Produces:
  - `parametrosCriarPost(professorId: string, content: string, imageUrl: string|null, videoUrl: string|null) => { p_professor_id, p_content, p_image_url, p_video_url }`
  - `criarPost(professorId, content, imageUrl = null, videoUrl = null) => Promise<{ ok, postId? }>`
  - `listarPosts` passa a devolver posts com `video_url`.

- [ ] **Step 1: Write the failing tests**

Acrescente imports de `parametrosCriarPost` em `src/lib/cloudSync.test.js` e:

```js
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
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test src/lib/cloudSync.test.js`
Expected: FAIL com `parametrosCriarPost is not a function` e asserção de `video_url` faltando.

- [ ] **Step 3: Implement em `src/lib/cloudSync.js`**

- Exportar `parametrosCriarPost` ao lado de `contagensDoFeed`, devolvendo exatamente os quatro campos acima com `(content ?? "").trim()`.
- Em `criarPost`, aceitar `videoUrl = null` como 4º argumento; trocar a guarda para `if (!professorId || (!(content ?? "").trim() && !videoUrl))`; chamar `rpc("criar_post", parametrosCriarPost(professorId, content, imageUrl, videoUrl))`.
- Em `listarPosts`, incluir `video_url` no `.select(...)`.

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test src/lib/cloudSync.test.js`
Expected: PASS (todos os testes do arquivo).

- [ ] **Step 5: Commit (opcional — pular sem consentimento explícito)**

```bash
git add src/lib/cloudSync.js src/lib/cloudSync.test.js
git commit -m "feat: cloudSync envia e lê video_url dos posts"
```

---

### Task 4: Player do YouTube com URLs curtas

**Files:**
- Modify: `src/components/YouTubePlayer.jsx`
- Create: `src/components/YouTubePlayer.ssr.test.mjs`

**Interfaces:**
- Consumes: `srcDoEmbed` de `src/lib/videoLinks.js` (Task 1; testes já cobrem `youtu.be`, `shorts`, `live`, `watch`, playlist).
- Produces: `YouTubePlayer({ url })` inalterado na API; agora renderiza `srcDoEmbed(url)`.

- [ ] **Step 1: Write the failing test**

Crie `src/components/YouTubePlayer.ssr.test.mjs` copiando o padrão de esbuild/`renderToString` de `src/screens/ComunidadeScreen.ssr.test.mjs` (ROOT apontando para `../..`), renderizando:

```js
React.createElement(YouTubePlayer, { url: "https://youtu.be/dQw4w9WgXcQ" })
```

e afirmando:

```js
assert.match(html, /youtube\.com\/embed\/dQw4w9WgXcQ\?rel=0/);
assert.match(html, /allowfullscreen/i);
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test src/components/YouTubePlayer.ssr.test.mjs`
Expected: FAIL — o player atual não reconhece `youtu.be` e não renderiza iframe.

- [ ] **Step 3: Implement em `src/components/YouTubePlayer.jsx`**

Remover a função local `youtubeEmbedUrl`; importar `srcDoEmbed` de `../lib/videoLinks.js` e usá-la em `const src = srcDoEmbed(url)`. Manter `<iframe>` com `title`, `aspect-video`, `allow`, `allowFullScreen`, `referrerPolicy` e o aviso de termos exatamente como está.

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test src/components/YouTubePlayer.ssr.test.mjs src/lib/videoLinks.test.js && npm run lint`
Expected: PASS e 0 erros de lint.

- [ ] **Step 5: Commit (opcional — pular sem consentimento explícito)**

```bash
git add src/components/YouTubePlayer.jsx src/components/YouTubePlayer.ssr.test.mjs
git commit -m "feat: player do YouTube aceita links curtos e shorts"
```

---

### Task 5: Player do Instagram com fallback

**Files:**
- Create: `src/lib/instagramEmbed.js`, `src/lib/instagramEmbed.test.js`, `src/components/InstagramPlayer.jsx`, `src/components/InstagramPlayer.ssr.test.mjs`

**Interfaces:**
- Consumes: `providerDoVideo` de `src/lib/videoLinks.js` (Task 1) para decidir o rótulo do link externo.
- Produces:
  - `urlDoOEmbed(url: string) => string` — `https://graph.facebook.com/v27.0/instagram_oembed?url=<encodeURIComponent(url)>&omitscript=true&maxwidth=658`
  - `htmlSeguro(html: string) => string | null` — devolve `null` se não contiver `instagram-media`; remove `<script ...>...</script>` (case-insensitive, com `s`); devolve o restante sem os scripts.
  - `resultadoDoOEmbed(status: number, body: unknown) => { estado: "embed", html: string } | { estado: "fallback" }`
  - `InstagramPlayer({ url })` — renderiza carregando, embed ou fallback.

- [ ] **Step 1: Write the failing tests**

`src/lib/instagramEmbed.test.js`:

```js
test("urlDoOEmbed: usa a versão atual com omitscript e maxwidth 658", () => {
  assert.equal(
    urlDoOEmbed("https://www.instagram.com/reel/ABC123def45/"),
    "https://graph.facebook.com/v27.0/instagram_oembed?url=https%3A%2F%2Fwww.instagram.com%2Freel%2FABC123def45%2F&omitscript=true&maxwidth=658",
  );
});

test("htmlSeguro: remove script e rejeita HTML sem instagram-media", () => {
  const html = '<blockquote class="instagram-media">oi</blockquote><script>alert(1)</script>';
  assert.equal(htmlSeguro(html), '<blockquote class="instagram-media">oi</blockquote>');
  assert.equal(htmlSeguro("<p>qualquer coisa</p>"), null);
});

test("resultadoDoOEmbed: erro HTTP ou HTML inesperado cai no fallback", () => {
  assert.deepEqual(resultadoDoOEmbed(400, { error: { message: "private" } }), { estado: "fallback" });
  assert.deepEqual(resultadoDoOEmbed(200, { html: "<p>outro</p>" }), { estado: "fallback" });
  assert.deepEqual(resultadoDoOEmbed(200, { html: '<blockquote class="instagram-media">x</blockquote>' }), {
    estado: "embed",
    html: '<blockquote class="instagram-media">x</blockquote>',
  });
});
```

`src/components/InstagramPlayer.ssr.test.mjs`: copie o padrão de `src/screens/ComunidadeScreen.ssr.test.mjs` (esbuild → `renderToString`) e afirme que o HTML inicial contém `Carregando vídeo do Instagram` e `aria-live`, e não contém `<script`.

- [ ] **Step 2: Run tests to verify they fail**

Run: `node --test src/lib/instagramEmbed.test.js src/components/InstagramPlayer.ssr.test.mjs`
Expected: FAIL com módulos não encontrados.

- [ ] **Step 3: Implement `src/lib/instagramEmbed.js` e `src/components/InstagramPlayer.jsx`**

Helpers puros conforme as assinaturas; `resultadoDoOEmbed` devolve `fallback` quando `status !== 200`, quando o corpo não tem `html` ou quando `htmlSeguro` devolve `null`. No componente:
- estado inicial `{ estado: "carregando" }`;
- `useEffect` com `AbortController`: `fetch(urlDoOEmbed(url))`, `response.ok`, `response.json()`, `resultadoDoOEmbed(response.status, body)`; tratar `AbortError` sem setState; qualquer outra exceção vira fallback;
- embed: `<div dangerouslySetInnerHTML={{ __html: html }} />`; em efeito separado, garantir `<script id="instagram-embed-js" src="https://www.instagram.com/embed.js" async>` uma única vez no `document` e chamar `window.instgrm?.Embeds?.process()`;
- fallback: link "Abrir no Instagram" (`target="_blank" rel="noopener noreferrer"`) e texto curto "Não foi possível embutir este vídeo.";
- texto de status com `aria-live="polite"`; classes Tailwind no padrão do app (letras `text-xs`/`text-slate-*`, `rounded-xl`).

- [ ] **Step 4: Run tests to verify they pass**

Run: `node --test src/lib/instagramEmbed.test.js src/components/InstagramPlayer.ssr.test.mjs && npm run lint`
Expected: PASS e 0 erros de lint.

- [ ] **Step 5: Commit (opcional — pular sem consentimento explícito)**

```bash
git add src/lib/instagramEmbed.js src/lib/instagramEmbed.test.js src/components/InstagramPlayer.jsx src/components/InstagramPlayer.ssr.test.mjs
git commit -m "feat: player do Instagram com oEmbed e fallback para link"
```

---

### Task 6: Composer e card de vídeo na Comunidade

**Files:**
- Create: `src/components/VideoComposer.jsx`, `src/components/VideoComposer.ssr.test.mjs`
- Modify: `src/screens/ComunidadeScreen.jsx` (composer ~330-348, card ~364-381)

**Interfaces:**
- Consumes: `normalizarLinkVideo` e `providerDoVideo` (Task 1), `YouTubePlayer` (Task 4), `InstagramPlayer` (Task 5), `criarPost` com 4º parâmetro (Task 3), `post.video_url` (Task 3).
- Produces:
  - `VideoComposer({ texto, linkVideo, erroLink, publicando, onChangeTexto, onChangeLink, onPublicar })` — todos os props obrigatórios; callbacks sem argumento para `onPublicar`, com o novo valor para os `onChange`.
  - ComunidadeScreen com campo de link no composer e card exibindo vídeo + link externo.

- [ ] **Step 1: Write the failing test**

Crie `src/components/VideoComposer.ssr.test.mjs` no padrão esbuild/`renderToString` de `src/screens/ComunidadeScreen.ssr.test.mjs`, renderizando `VideoComposer` com props vazios, `erroLink: "Cole um link do YouTube ou do Instagram."`, `publicando: false` e callbacks `() => {}`. Afirme:

```js
assert.match(html, /Link do vídeo \(opcional\)/);
assert.match(html, /Cole o link do vídeo que você subiu no YouTube ou no Instagram/);
assert.match(html, /role="alert"/);
assert.match(html, /Cole um link do YouTube ou do Instagram\./);
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test src/components/VideoComposer.ssr.test.mjs`
Expected: FAIL com módulo não encontrado.

- [ ] **Step 3: Implement `src/components/VideoComposer.jsx`**

Textarea atual com `aria-label="Novo post"`; `<label htmlFor="link-video">Link do vídeo (opcional)</label>`; `<input id="link-video" type="url" aria-describedby="ajuda-link-video">`; `<p id="ajuda-link-video">Cole o link do vídeo que você subiu no YouTube ou no Instagram</p>`; erro em `<p role="alert">` quando `erroLink`; botão "Publicar" desabilitado quando `publicando || (!texto.trim() && !linkVideo.trim())`. Manter `min-h-11` no input e no botão (44 px de alvo de toque). Use `Button` e `Card` de `./ui.jsx` seguindo o composer atual.

- [ ] **Step 4: Implement em `src/screens/ComunidadeScreen.jsx`**

- Novos estados: `novoVideo` (string) e `erroLink` (string).
- Substituir o bloco do composer pelo `<VideoComposer texto={novoPost} linkVideo={novoVideo} erroLink={erroLink} publicando={publicando} onChangeTexto={setNovoPost} onChangeLink={setNovoVideo} onPublicar={handlePublicar} />`.
- Em `handlePublicar`: se `novoVideo.trim()`, chamar `normalizarLinkVideo(novoVideo)`; se `!ok`, setar `erroLink` e retornar sem chamar a RPC; se `ok`, chamar `criarPost(professorId, novoPost, null, video.url)` e, no sucesso, limpar `novoPost`, `novoVideo` e `erroLink`.
- No card, depois de `post.image_url` e antes das curtidas: se `post.video_url`, renderizar `<YouTubePlayer url={post.video_url} />` quando `providerDoVideo(...) === "youtube"`, senão `<InstagramPlayer url={post.video_url} />`, sempre seguido de `<a href={post.video_url} target="_blank" rel="noopener noreferrer">Abrir no YouTube|Abrir no Instagram</a>` conforme o provider.

- [ ] **Step 5: Run tests to verify they pass**

Run: `node --test src/components/VideoComposer.ssr.test.mjs src/screens/ComunidadeScreen.ssr.test.mjs && npm run lint`
Expected: PASS e 0 erros de lint.

- [ ] **Step 6: Commit (opcional — pular sem consentimento explícito)**

```bash
git add src/components/VideoComposer.jsx src/components/VideoComposer.ssr.test.mjs src/screens/ComunidadeScreen.jsx
git commit -m "feat: compartilhar vídeo no feed da comunidade"
```

---

### Task 7: Privacidade, documentação e verificação final

**Files:**
- Modify: `src/screens/PrivacidadeScreen.jsx`, `src/screens/PrivacidadeScreen.ssr.test.mjs`, `docs/DIARIO.md`, `docs/PLANO-DESENVOLVIMENTO.md`

**Interfaces:**
- Consumes: decisões da spec (apenas URL é guardada; plataformas recebem a visita; nada do oEmbed é persistido).

- [ ] **Step 1: Write the failing test**

Acrescente em `src/screens/PrivacidadeScreen.ssr.test.mjs`:

```js
assert.match(html, /guarda apenas o link/);
assert.match(html, /YouTube ou Instagram/);
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test src/screens/PrivacidadeScreen.ssr.test.mjs`
Expected: FAIL nos novos asserts.

- [ ] **Step 3: Atualizar texto e docs**

No card "O que é guardado" de `PrivacidadeScreen.jsx`, acrescentar parágrafo: ao publicar um vídeo o app guarda apenas o link; o arquivo continua no YouTube/Instagram do aluno; ao assistir, essas plataformas recebem a visitação e podem usar cookies próprios; o app não recebe nem guarda o conteúdo retornado pelo Instagram. Em `docs/DIARIO.md` e `docs/PLANO-DESENVOLVIMENTO.md`, registrar F7D com a decisão de links externos e o motivo (cota/privacidade).

- [ ] **Step 4: Run full verification**

Run: `npm test && npm run lint && npm run build`
Expected: todos os testes passando, lint com 0 erros, build com ✓.

- [ ] **Step 5: Commit (opcional — pular sem consentimento explícito)**

```bash
git add src/screens/PrivacidadeScreen.jsx src/screens/PrivacidadeScreen.ssr.test.mjs docs/DIARIO.md docs/PLANO-DESENVOLVIMENTO.md
git commit -m "docs: F7D vídeos por link na comunidade"
```
