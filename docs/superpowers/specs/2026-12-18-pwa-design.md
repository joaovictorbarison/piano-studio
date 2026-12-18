# Piano Studio como PWA instalável

Data: 2026-12-18
Status: proposta para aprovação

## Intenção

O app já roda no navegador do celular, mas não se instala nem funciona bem
offline. O objetivo é que o aluno possa instalar na tela inicial (iPhone e
Android) e praticar sem rede, abrindo em tela cheia como um app.

## Objetivos

- Instalável: manifest, ícones e meta tags; abre em modo standalone.
- Offline de verdade: shell, fontes e amostras de áudio em cache; o app abre e
  toca sem rede.
- Atualização controlada: quando há versão nova, o usuário decide quando
  recarregar (nunca no meio de um exercício).
- Orientação de instalação no celular, sem banner insistente.

## Não-objetivos

- Publicação em App Store / Play Store (empacotamento nativo, Capacitor).
- Push notifications, background sync, compartilhamento nativo de arquivos.
- Fila de escritas offline para o Supabase.

## Anti-objetivos

- Cachear dados privados do aluno (Supabase) no service worker.
- Recarregar a página automaticamente enquanto há som tocando.

## Restrições

- Vite 8 + React 19, JS puro, testes com `node --test`.
- Deve continuar funcionando em navegador comum (sem SW), em `localhost` e em
  produção por HTTPS.
- iOS instala só pelo Safari (Compartilhar → Adicionar à Tela de Início); o
  `beforeinstallprompt` não existe lá.
- O app é escuro (slate-950) com destaque âmbar.

## Abordagens consideradas

1. **PWA no navegador** (escolhida) — manifest + service worker no próprio
   site. Uma base de código, sem loja, atualização imediata. Cobre o uso real
   (aluno abre, instala, pratica).
2. **Capacitor / app nativo** (descartada) — presença em loja, mas contas de
   desenvolvedor, revisão e ciclo de release por mudança; nada do app hoje
   exige APIs nativas que o PWA não tenha.
3. **Só responsividade** (descartada) — não responde ao pedido: não instala nem
   funciona offline.

Para o service worker:

- **`vite-plugin-pwa` com Workbox (generateSW)** (escolhida) — gera o precache
  a partir do build com hashes corretos e fluxo de atualização pronto; é o
  padrão do ecossistema Vite. Custo: uma devDependency.
- **Service worker escrito à mão** (descartada) — sem dependência, mas
  obriga a manter nomeação de cache, versões e precache manual; mais código
  frágil do que o ganho justifica.

## Desenho

### Manifest e metadados

`public/manifest.webmanifest` (ou gerado pelo plugin) com:

- `name`: "12 Notas · Piano Studio", `short_name`: "12 Notas"
- `start_url`: "/", `scope`: "/", `display`: "standalone", `orientation`: "any"
- `lang`: "pt-BR", `id`: "/"
- `background_color` e `theme_color`: `#020617` (slate-950, o fundo real do app)
- ícones 192×192 e 512×512, mais um 512×512 `maskable` com margem de segurança,
  e `apple-touch-icon` 180×180.

Em `index.html`: `theme-color`, `description`, `apple-mobile-web-app-capable`,
`apple-mobile-web-app-title`, `apple-mobile-web-app-status-bar-style` (começo
com `default`), `viewport-fit=cover` no viewport.

### Ícones

Gerados uma vez a partir do `favicon.svg` existente, salvos como PNG em
`public/icons/`, e commitados. Script `scripts/generate-icons.mjs` usa o
Playwright (já é devDependency) para renderizar o SVG nos tamanhos exatos; a
versão maskable recebe fundo slate-950 com o símbolo menor, dentro da zona
segura. O script não roda em build nem em teste.

### Service worker e cache

Via `vite-plugin-pwa`:

- **Precache**: HTML, JS, CSS, fontes e amostras de áudio (tudo o que a prática
  precisa). Total atual do app + áudio ≈ 10 MB, aceitável para instalar uma vez.
- **Runtime cache (CacheFirst)**: `scores/**` (PDF/MID/MusicXML, ~5 MB) e
  `pdfjs-wasm/**` — baixados só quando o aluno abre a peça, e aí ficam
  disponíveis offline.
- **NetworkOnly**: chamadas ao Supabase (auth, nuvem, backing tracks remotas).
  Sem cache de dados privados; sem rede, o app abre e pratica, e os dados
  voltam quando a conexão volta.
- **Navigation fallback**: qualquer navegação cai no `index.html` (SPA).
- Escopo: `registerSW` guardado para produção; em dev o SW é desligado.

### Atualização

`registerType: 'prompt'`. Quando o Workbox encontra versão nova, aparece um
aviso discreto e não bloqueante ("Nova versão disponível · Atualizar") com
botão que chama `updateSW(true)`. Nada recarrega sozinho. Verificação extra
quando a aba volta ao foco (`visibilitychange`).

### Instalação

Componente pequeno e dispensável (`InstallHint`) no menu/perfil:

- Em Chrome/Android: captura `beforeinstallprompt`, mostra botão "Instalar app".
- Em iOS Safari: texto "Compartilhar → Adicionar à Tela de Início", com ícone.
- Escondido quando já está em `display-mode: standalone`; dispensado fica
  lembrado em `localStorage` (usa o helper existente `src/lib/storage.js`).

### Ajustes de tela cheia

Com `viewport-fit=cover` e modo standalone: padding com `env(safe-area-inset-*)`
no shell (topo e base), `100dvh` onde hoje há altura de viewport, e sem
seleção acidental de texto em controles. O app já usa `min-h-screen`; a
revisão é pontual.

### Testes

- `node --test` cobrindo: manifest válido (campos obrigatórios, `start_url`,
  ícones declarados existem em disco), e a função pura que decide mostrar o
  `InstallHint` (standalone/plataforma/dispensado).
- Verificação manual no celular (Safari iOS e Chrome Android): instalar,
  abrir offline, atualizar.
- `npm test` e `npm run build` devem continuar passando; o build precisa
  gerar `sw.js` e o precache.

## Decisões minhas (para você conferir)

- `vite-plugin-pwa` em vez de service worker manual.
- Precaches áudio, mas deixa partituras para cache sob demanda.
- Supabase sempre em rede, nunca em cache.
- Aviso de atualização manual, não `autoUpdate`.
- Dica de instalação dentro do app, dispensável, em vez de banner automático.

## O que fica para o plano

Ordem dos passos, arquivos exatos, ajustes do `vite.config.js`, geração dos
ícones e os casos de teste.
