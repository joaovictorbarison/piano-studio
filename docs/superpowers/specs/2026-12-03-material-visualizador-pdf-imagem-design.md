# Design — Visualizador embutido de materiais (PDF/imagem) na aba Aulas

- Data: 2026-12-03
- Tema: materiais enviados por upload com visualização embutida

## Intent

Quando o professor publica, na aba "Materiais" do ProfessorScreen, um
material como **anexo** (não apenas link), o aluno (e o professor, que usa a
mesma tela) devem conseguir **ver o conteúdo** do arquivo — PDF ou imagem —
e não apenas baixá-lo.

## Goals

- Material com `storage_path` e conteúdo PDF → card da aba Aulas mostra
  botão **Baixar** + botão **Ver**.
- Material com `storage_path` e conteúdo imagem → mesmas ações.
- Botão **Ver** carrega o blob (via `downloadCurationFile`) e abre o visualizador.
- Após aberto, o card oferece **Visualizar em tela cheia**, que abre overlay
  fullscreen com o mesmo visualizador.

## Non-goals

- Visualização de áudio/vídeo anexados (fora do escopo pedido).
- Gravação de tipo/MIME no banco (detecção por conteúdo, ver abaixo).

## Constraints

- Sem migration no Supabase (tabela `materials` continua igual).
- Sem nova dependência de renderização de PDF.
- Funciona para professor e aluno (mesmo `MaterialCard`).

## Approaches

1. **Reutilizar o `ScoreViewer` existente + detecção por tipo (escolhida).**
   - O repo já tinha `src/components/ScoreViewer.jsx`: pdf.js desenha PDF em
     canvas, imagem direto via blob URL, overlay fullscreen com botão "Tela
     cheia" e fechamento por Escape — exatamente o comportamento pedido.
   - Basta plugar o `ScoreViewer` no `MaterialCard` da aba Aulas com um loader
     customizado por `storage_path` (bucket `curadoria`).
   - Detecção de tipo: helper `detectarTipoMaterial({ blob, type, name })`.
2. **Construir viewer novo (iframe nativo para PDF + `<img>`).** Mais código,
   duplicaria o que o `ScoreViewer` já faz bem.
3. **Gravar `mime_type` na tabela `materials`.** Mais metadata, mas exige SQL novo
   no Supabase e mais código de RPC/UI.

## Decisão

**Abordagem 1**: reutilizar `ScoreViewer` com loader por path + helper de
detecção de tipo.

- Detecção: helper `detectarTipoMaterial({ blob, type, name }) -> "pdf" | "image" | "outro"`.
- Download mantido (`downloadCurationFile`).
- UI em `MaterialCard` (AulasScreen): estado `abrirVer`; botão "Ver" quando
  `storage_path`; render do `ScoreViewer` com loader customizado; o próprio
  `ScoreViewer` já oferece "Tela cheia" e fechamento.

## What’s left to the builder

- Helper de detecção no `src/lib/attachments.js`.
- Integrar `ScoreViewer` no `MaterialCard` (aba Aulas) com loader por path.
- Botão "Ver" e fullscreen (via ScoreViewer).
- Testes SSR (botão "Ver" com/sem `storage_path`, detecção de tipo).
- Commit + merge + push.
