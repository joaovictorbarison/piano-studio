# F7D — Compartilhar vídeos na comunidade por link (YouTube/Instagram)

**Data:** 2026-11-25
**Status:** aguardando aprovação do João.

## Intent

O aluno grava-se tocando, publica o vídeo no próprio YouTube ou Instagram e
cola o link no feed da comunidade. Professor e colegas assistem dentro do app
sempre que a plataforma permitir embutir. O app guarda só o link: nenhum
arquivo de vídeo é enviado para o Supabase e a escola não precisa de canal no
YouTube.

## Goals

- No composer da comunidade, campo opcional para colar um link de vídeo.
- Aceitar links do YouTube (`watch`, `youtu.be`, `shorts`) e do Instagram
  (`/p/`, `/reel/`, `/reels/`), normalizando-os para um formato canônico.
- YouTube: player embutido no feed, com link "Abrir no YouTube" abaixo.
- Instagram: tentar embed via oEmbed oficial; se não der, mostrar card com link
  "Abrir no Instagram" (nunca deixar o aluno sem caminho para o vídeo).
- Persistir apenas a URL canônica em `posts.video_url`.
- Validar a URL também no banco, porque a política de INSERT direto continua
  permitindo escrita pelo autor (fora da RPC).
- Atualizar a política de privacidade para explicar links externos e o que as
  plataformas recebem quando o vídeo é reproduzido.
- Manter o padrão `{ ok, error }` em toda operação de nuvem.

## Non-goals / anti-goals

- Upload de vídeo para o Supabase Storage.
- Canal da escola no YouTube ou API `videos.insert`.
- Links de perfil do Instagram (apenas post/reel, que é onde o vídeo tocado
  estará).
- Contas privadas, Stories e posts com embed desativado: não são embutíveis;
  viram link externo — isso não é um erro do app.
- Editar ou trocar o vídeo de um post publicado (o post inteiro continua
  podendo ser removido como hoje).
- Miniatura gerada pelo app, contagem de visualizações ou estatísticas de
  vídeo.

Falhas que tornariam a feature um fracasso: exigir que o aluno crie conta na
escola ou suba arquivo para o app; gastar a cota do Supabase com vídeo;
mostrar um player quebrado sem oferecer o link original.

## Constraints e pesquisa

- Supabase Free: 1 GB de storage, 50 MB por arquivo, 5 GB de egress/mês; Pro
  começa em US$ 25/mês. Vídeo não cabe no plano atual — decisão registrada.
- YouTube Data API: `videos.insert` tem bucket próprio de 100 chamadas/dia por
  projeto, além dos 10.000 units/dia; visibilidade é pública, unlisted
  (qualquer pessoa com o link) ou privada (só contas escolhidas). Isso
  descarta o canal da escola por cota e privacidade.
- Instagram oEmbed: `GET https://graph.facebook.com/v27.0/instagram_oembed?url=<URL>`,
  sem token para posts públicos. Aceita `/p/{shortcode}/`, `/reel/{shortcode}/`
  e perfis. Não suporta contas privadas, inativas, com restrição de idade,
  Stories ou com embeds desativados. Limite de 1.000 requisições/hora. A
  resposta traz `html` com `blockquote.instagram-media`, processado por
  `https://www.instagram.com/embed.js`. Testei o endpoint com
  `Origin: http://localhost:5173`: responde `access-control-allow-origin: *`,
  então o navegador chama direto, sem proxy.
- Os termos do Meta permitem usar os dados retornados **somente** para a
  visualização front-end e proíbem persisti-los. O HTML/metadados do oEmbed
  ficam apenas no estado efêmero do componente; nada é salvo no Supabase nem
  no `localStorage`.
- `schema.sql` precisa continuar reaplicável: todo `CREATE POLICY` já tem
  `DROP POLICY IF EXISTS` antes; a troca de assinatura da RPC precisa de
  `DROP FUNCTION IF EXISTS` explícito.
- Regressão de UI: o feed já tem texto, imagem, curtidas, comentários e
  moderação — nada disso muda.

## Approaches consideradas

1. **Link externo normalizado + embed quando possível (escolhida):** o aluno
   publica na plataforma dele e cola o link. YouTube embute sempre; Instagram
   tenta oEmbed e cai para link externo. Zero upload, custo e manutenção de
   player próprio. Custo: dependemos da disponibilidade das plataformas e
   alguns posts do Instagram só abrem fora do app.
2. **Upload para o Supabase Storage:** vídeo integralmente dentro do app, mas
   estoura storage/egress do Free, exigiria compressão, player próprio e
   custo de Pro. Rejeitada.
3. **Upload automático para canal da escola via YouTube API:** embutido
   uniforme, mas exige conta de serviço, cota de 100 inserções/dia e escolher
   entre público/unlisted (qualquer pessoa com o link vê) ou privado (só a
   conta da escola vê). Mais fricção e menos privacidade para o aluno.
   Rejeitada.

## Como vai ser (decisões tomadas)

### Dados e URL canônica

- Nova coluna `posts.video_url TEXT` (nullable).
- Formatos canônicos aceitos no banco:
  - `https://www.youtube.com/watch?v=<11 caracteres [A-Za-z0-9_-]>`
  - `https://www.instagram.com/p/<shortcode>/` ou
    `https://www.instagram.com/reel/<shortcode>/`, com shortcode de 11 a 30
    caracteres `[A-Za-z0-9_-]` (decisão minha: cobre shortcodes antigos e
    novos sem aceitar caminhos que não sejam post/reel).
- Na entrada, o normalizador aceita `www`/`m`, `youtube.com/watch?v=`,
  `youtu.be/`, `youtube.com/shorts/`, `youtube.com/embed/`, `youtube.com/live/`,
  `instagram.com/p/`, `/reel/`, `/reels/`, com `?parametros` e `/` final;
  converte tudo para o formato canônico (decisão minha: `/live/` também vira
  `watch?v=`, para não deixar código morto no player). Qualquer outro domínio,
  perfil ou texto que não seja URL é rejeitado com mensagem em português.
- `CHECK CONSTRAINT posts_video_url_formato` garante o formato canônico mesmo
  em INSERT direto via RLS.
- RPC `criar_post` passa a ter 4 argumentos:
  `public.criar_post(UUID, TEXT, TEXT, TEXT)` com `p_video_url TEXT`. Antes
  dela, `DROP FUNCTION IF EXISTS public.criar_post(UUID, TEXT, TEXT);` e
  atualização do `GRANT EXECUTE` para a nova assinatura. Se o post tiver só
  vídeo e nenhum texto, a notificação usa "Compartilhou um vídeo" como corpo
  (decisão minha; fácil de ajustar).
- `cloudSync.criarPost(professorId, content, imageUrl = null, videoUrl = null)`
  mantém a assinatura atual e acrescenta o 4º parâmetro; `listarPosts` passa a
  selecionar `video_url` (o spread em `contagensDoFeed` já preserva o campo).

### Novo módulo `src/lib/videoLinks.js`

- `normalizarLinkVideo(url)` → `{ ok: true, provider, url }` ou
  `{ ok: false, error }`. Função pura, sem rede, testável isoladamente.
- Um único normalizador serve ao composer e ao renderizador, para que o que
  foi validado na publicação é o que será exibido depois.

### Renderização

- `YouTubePlayer.jsx` (já existente) passa a reconhecer também `youtu.be`,
  `/shorts/`, `/embed/` e `/live/`, além de `?v=`. Continua com `rel=0`,
  `allowFullScreen` e `referrerPolicy`.
- Novo `InstagramPlayer.jsx`:
  - ao montar, chama `instagram_oembed` com `omitscript=true&maxwidth=658`;
  - estados: carregando → embed ou erro, com `aria-live` para leitores de tela;
  - só injeta o `html` retornado se ele contiver `instagram-media`; antes da
    injeção, remove `<script>` (o parâmetro `omitscript` já evita isso) e
    carrega `https://www.instagram.com/embed.js` uma única vez, chamando
    `window.instgrm?.Embeds?.process()`;
  - em erro (privado, Stories, embed desativado, rede indisponível ou limite
    de 1.000/h), renderiza link externo "Abrir no Instagram" com aviso curto;
  - cancela a requisição no unmount (`AbortController`) e não guarda resposta
    em storage.
- No card do post, o bloco de vídeo fica depois do texto e da imagem
  existentes, antes das curtidas/comentários. Abaixo do player há sempre o
  link explícito "Abrir no YouTube"/"Abrir no Instagram" (`target="_blank"`,
  `rel="noopener noreferrer"`), inclusive quando o embed funciona.
- Composer: textarea atual + campo `type="url"` "Link do vídeo (opcional)" com
  ajuda "Cole o link do vídeo que você subiu no YouTube ou no Instagram". O
  botão Publicar continua habilitado se houver texto **ou** link válido; link
  inválido mostra erro inline e bloqueia a publicação. Ao publicar, salva a
  URL canônica.
- Acessibilidade: rótulo no campo de link, `aria-live` no erro de validação e
  no estado do embed, alvos de toque de pelo menos 44 px, link externo com
  texto visível (não só ícone).

### Privacidade e documentação

- `PrivacidadeScreen.jsx`: acrescentar que, ao colar um link, o app guarda só
  a URL; o arquivo continua na plataforma do aluno; ao assistir, YouTube ou
  Instagram podem receber a visita e usar cookies próprios; o app não recebe
  nem guarda o conteúdo devolvido pelo Instagram.
- `docs/DIARIO.md` e `docs/PLANO-DESENVOLVIMENTO.md`: registrar a fatia F7D.
- Testes: normalizador (casos válidos/inválidos de ambas plataformas),
  `cloudSync` (passagem de `video_url` na RPC e presença no retorno),
  `schema.sql` (coluna, CHECK, assinatura da RPC e reaplicabilidade). Para os
  estados do embed, extrair a decisão de "embed ou fallback" em helper puro e
  testá-la com `node --test`, mantendo os testes de componente no padrão SSR
  já usado no repo (decisão minha: não adicionar jsdom/Testing Library nem
  novas dependências).

## Deixado para quem implementar

- Detalhes de CSS/Tailwind para o card de link e o estado de carregamento.
- Buscar o oEmbed no mount de cada card visível (sem `IntersectionObserver`):
  a comunidade é pequena e isso evita estado extra; se o limite de 1.000/h
  virar problema, a otimização é um ajuste local, não uma mudança de desenho.
