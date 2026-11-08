# 12 Notas — Backlog da Fase 1 (Núcleo Pessoal)

> **Objetivo da Fase 1:** ter um app pessoal que **registra treinos de verdade**, mostra progresso real e guarda backup — funcionando no celular e no computador, sem nuvem e sem login.
> **Regra de ouro:** cada tarefa termina com o app funcionando, um commit e um teste manual.

---

## 1. Definição de pronto (DoD)

Uma tarefa só é considerada pronta quando:

- [ ] funciona no celular (largura ~390 px) e no desktop;
- [ ] os dados continuam após recarregar a página;
- [ ] não há erro no console do navegador;
- [ ] os estados vazio/erro/sucesso estão tratados;
- [ ] foi testada manualmente com um roteiro curto;
- [ ] foi commitada com mensagem clara;
- [ ] o conceito novo foi explicado (para o objetivo de aprendizagem).

## 2. Fora do escopo da Fase 1

> A numeração das fases mudou em 06/11/2026. O mapa atual está em
> `docs/PLANO-DESENVOLVIMENTO.md`.

- partituras e backing tracks (hoje Fases 2 e 3);
- teoria completa (Fase 3);
- MIDI (Fase 6);
- login, nuvem e sincronização (Fase 7);
- professor e comunidade (Fase 7);
- upload de vídeo (fase futura, sem data).

---

## Sprint 1 — Fundação e dados

**Meta:** o app tem uma base organizada, salva e recupera dados, e a navegação já mostra o que é futuro.

### F1-01 — Modelo de dados
- **O que:** definir as “formas” dos dados: `Routine`, `RoutineItem`, `PracticeSession`, `Settings`.
- **Aceite:** um arquivo `src/domain.js` (ou pasta `src/domain/`) com comentários explicando cada campo e exemplos.
- **Conceito:** objeto, array, tipos de dados, `id` único.
- **Tamanho:** P.

### F1-02 — Camada de armazenamento
- **O que:** criar `src/lib/storage.js` com `loadState()` e `saveState(state)`.
- **Aceite:** salva e lê um JSON no navegador; versão do formato (`version: 1`); trata JSON corrompido sem quebrar o app.
- **Conceito:** `localStorage`, JSON (`JSON.stringify`/`JSON.parse`), `try/catch`.
- **Tamanho:** P.

### F1-03 — Navegação e “em breve”
- **O que:** barra inferior no celular e lateral no desktop; esconder Comunidade/Professor/MIDI atrás de “em breve”.
- **Aceite:** 5 destinos principais; telas futuras mostram aviso, sem dados falsos.
- **Conceito:** componente, estado de navegação, responsividade (CSS).
- **Tamanho:** M.

### F1-04 — Primeiro uso (onboarding)
- **O que:** na primeira abertura, pedir o nome e criar uma rotina de exemplo; permitir pular.
- **Aceite:** nome aparece no “Hoje”; rotina de exemplo pode ser editada/excluída.
- **Conceito:** estado inicial, formulário, condicional de primeira execução.
- **Tamanho:** P.

**Demonstração do sprint:** abrir o app, informar o nome, ver a rotina de exemplo e recarregar a página sem perder nada.

---

## Sprint 2 — Rotinas

**Meta:** criar, editar e organizar rotinas de treino.

### F1-05 — Lista de rotinas
- **O que:** tela “Praticar” com cartões de rotina e estado vazio.
- **Aceite:** mostra título, nº de exercícios, duração total; botão “Nova rotina”; estado vazio com sugestão.
- **Conceito:** `map` de array para componentes, props, estado vazio.
- **Tamanho:** P.

### F1-06 — Criar/editar rotina
- **O que:** formulário com título, descrição e exercícios.
- **Aceite:** valida título e pelo menos 1 exercício; soma a duração; salva e volta para a lista.
- **Conceito:** formulário controlado, validação, imutabilidade de arrays.
- **Decisão de projeto:** o exercício pode ser **digitado** ou **escolhido de um catálogo**
  (ver `docs/IDEIAS-FUTURO.md`, Camada 1). Mesmo que o catálogo visual só entre depois,
  o item de rotina já nasce com `exerciseId` e `category` opcionais, para não migrar dados depois.
- **Tamanho:** M.

### F1-07 — Duplicar, arquivar e excluir
- **O que:** menu de ações por rotina.
- **Aceite:** duplicar copia itens; excluir pede confirmação; arquivar some da lista principal.
- **Conceito:** `filter`, `map`, confirmação, cópia profunda.
- **Tamanho:** P.

### F1-08 — Detalhe da rotina
- **O que:** tela com itens, duração e botão iniciar.
- **Aceite:** visualizar antes de praticar; voltar sem perder estado.
- **Conceito:** rotas/estado de tela, parâmetros.
- **Tamanho:** P.

**Demonstração:** criar “Aquecimento 15 min” com 3 exercícios, duplicar, editar e excluir.

---

## Sprint 3 — Sessão de prática

**Meta:** cronometrar e salvar uma sessão completa.

### F1-09 — Iniciar sessão
- **O que:** botão “Iniciar” cria uma sessão em memória a partir da rotina.
- **Aceite:** mostra exercício 1, tempo 00:00, botões iniciar/pausar.
- **Conceito:** estado derivado, `useState`, `useRef`.
- **Tamanho:** P.

### F1-10 — Cronômetro por exercício
- **O que:** contar segundos, pausar/retomar, avançar exercício, concluir.
- **Aceite:** o tempo não “pula” ao pausar; ao avançar, registra o tempo do exercício anterior.
- **Conceito:** `useEffect` + `setInterval`, limpeza de efeitos, datas.
- **Tamanho:** M.

### F1-11 — Salvar sessão
- **O que:** ao concluir, gravar `PracticeSession` no armazenamento.
- **Aceite:** sessão aparece no histórico e nos totais; duração mínima de 1 minuto; data correta.
- **Conceito:** persistência, `Date`, arredondamento, atualização de estado.
- **Tamanho:** M.

### F1-12 — Anotações da sessão
- **O que:** campo de texto antes de concluir (“o que travou, o que melhorou”).
- **Aceite:** anotação salva e visível no detalhe da sessão.
- **Conceito:** textarea controlada, opcional vs obrigatório.
- **Tamanho:** P.

### F1-13 — Sair sem perder (ou avisar)
- **O que:** se o usuário sair no meio, pedir confirmação e oferecer descartar.
- **Aceite:** não salva sessão vazia; aviso claro.
- **Conceito:** confirmação, navegação segura.
- **Tamanho:** P.

**Demonstração:** iniciar rotina, praticar 2 minutos, pausar, avançar, anotar e concluir; recarregar e ver a sessão no histórico.

---

## Sprint 4 — Progresso real

**Meta:** o painel reflete os dados salvos, não números fixos.

### F1-14 — Métricas do “Hoje”
- **O que:** calcular minutos da semana, total de sessões e última sessão.
- **Aceite:** números batem com o histórico; atualizam ao concluir sessão.
- **Conceito:** `reduce`, filtros por data, derivação de estado.
- **Tamanho:** M.

### F1-15 — Ofensiva (streak)
- **O que:** contar dias consecutivos com pelo menos uma sessão.
- **Aceite:** regra clara (ex.: conta o dia de hoje ou ontem); mostra recorde.
- **Conceito:** datas, comparação de dias, lógica de borda.
- **Tamanho:** M.

### F1-16 — Gráfico semanal
- **O que:** barras de minutos por dia da semana, a partir dos dados reais.
- **Aceite:** semana atual; dias sem prática aparecem como 0; tooltip com minutos.
- **Conceito:** agregação, biblioteca de gráfico (recharts), acessibilidade.
- **Tamanho:** M.

### F1-17 — Histórico e detalhe
- **O que:** lista de sessões com data, rotina, minutos e nota; abrir detalhe.
- **Aceite:** ordenado do mais recente; filtro por período; estado vazio; clicar na sessão abre o detalhe.
- **Detalhe da sessão (implementado em 04/11/2026):** mostrar rotina, data, horário de início/fim,
  tempo total, anotação e **cada exercício com seu tempo**.
- **Requisito de dados (atendido):** a sessão guarda `completedItems` (só nomes, formato antigo)
  e `items: [{ name, seconds, completed }]`, para o tempo por exercício não se perder.
  Sessões antigas mostram “tempo por exercício não registrado”.
- **Decisão:** o arredondamento do total para minutos inteiros **permanece** (não guardar `seconds`
  no total). O detalhe usa o tempo por exercício apenas como informação.
- **Conceito:** ordenação, filtros, navegação, dados retrocompatíveis.
- **Tamanho:** M.

**Demonstração:** praticar em dois dias diferentes e ver ofensiva, gráfico e histórico coerentes.

---

## Sprint 5 — Metrônomo, backup e polimento

**Meta:** o app fica útil no dia a dia e seguro contra perda de dados.

### F1-18 — Metrônomo
- **O que:** BPM ajustável, compasso (2/4, 3/4, 4/4), iniciar/parar, volume.
- **Aceite:** som estável; acento no primeiro tempo; funciona no celular.
- **Conceito:** Web Audio API, tempo/agendamento, `AudioContext`.
- **Tamanho:** M/G.

### F1-19 — Exportar backup
- **O que:** baixar um arquivo `.json` com todos os dados.
- **Aceite:** arquivo abre e contém rotinas, sessões e configurações.
- **Conceito:** `Blob`, `URL.createObjectURL`, download.
- **Tamanho:** P.

### F1-20 — Importar backup
- **O que:** escolher arquivo e restaurar dados, com confirmação.
- **Aceite:** valida formato/versão; avisa que substituirá os dados atuais.
- **Conceito:** `FileReader`, validação, migração de versão.
- **Tamanho:** M.

### F1-21 — Responsividade e toque
- **O que:** ajustar espaçamentos, botões e navegação para celular/tablet.
- **Aceite:** sem rolagem horizontal; botões ≥ 44 px; funciona em retrato e paisagem.
- **Conceito:** CSS responsivo, unidades, breakpoints.
- **Tamanho:** M.

### F1-22 — Estados e avisos
- **O que:** toasts de sucesso/erro, estados vazios, confirmações.
- **Aceite:** nenhuma ação silenciosa; erros explicam o que fazer.
- **Conceito:** feedback de interface, acessibilidade.
- **Tamanho:** P/M.

### F1-23 — Checklist final e commit
- **O que:** rodar o roteiro de teste, corrigir pendências, commitar.
- **Aceite:** DoD completo; app demonstrável.
- **Conceito:** revisão, teste manual, Git.
- **Tamanho:** P.

### F1-24 — Diário de aprendizagem
- **O que:** registrar em `docs/DIARIO.md` o que aprendeu em cada sprint.
- **Aceite:** uma entrada por sprint com conceitos, dúvidas e próximos passos.
- **Conceito:** documentação, metacognição.
- **Tamanho:** P.

---

## 3. Ordem de execução e dependências

```
F1-01 → F1-02 → F1-03 → F1-04
                     ↓
F1-05 → F1-06 → F1-07 → F1-08
                     ↓
F1-09 → F1-10 → F1-11 → F1-12 → F1-13
                     ↓
F1-14 → F1-15 → F1-16 → F1-17
                     ↓
F1-18 → F1-19 → F1-20 → F1-21 → F1-22 → F1-23 → F1-24
```

## 4. Riscos da Fase 1

| Risco | Mitigação |
|---|---|
| Perder dados ao recarregar | Testar persistência em toda tarefa |
| Cronômetro impreciso | Usar timestamps reais, não só contador |
| Escopo crescer (partitura, MIDI, etc.) | Seguir o “fora do escopo” |
| UI bonita e código confuso | Commits pequenos + explicação |
| Dependência de biblioteca | Preferir recursos nativos quando possível |
| Não aprender, só copiar | Diário + explicação por tarefa |

## 5. Progresso da implementação (04–05/11/2026)

**Concluído:**
- [x] **F1-01** — modelo de dados em `src/domain.js`, com comentários e exemplos.
- [x] **F1-02** — armazenamento em `src/lib/storage.js`, com versão, cópia de dados corrompidos e testes.
- [x] **F1-03** — navegação mobile (barra inferior) e desktop (barra lateral), com áreas futuras em “em breve”.
- [x] **F1-04** — primeiro uso com nome e rotina inicial; opção de pular.
- [x] **F1-05** — lista de rotinas com criar, editar e excluir; estado vazio com opções.
- [x] **F1-06** — editor de rotina com catálogo de 27 exercícios, busca, filtro por categoria,
  minutos ajustáveis, reordenação e exercício livre. Validação de título e exercícios.
- [x] **F1-07** — duplicar, arquivar/desarquivar e excluir rotinas, com menu de ações por rotina
  e seção separada para as arquivadas.
- [x] **F1-08** — detalhe da rotina com exercícios na ordem, orientações, duração, categoria,
  data de criação e ações (iniciar, editar, duplicar, arquivar).

**Sprint 3 — Sessão de prática (concluído):**
- [x] **F1-09** — iniciar sessão a partir da rotina ou em prática livre.
- [x] **F1-10** — cronômetro por exercício com pausa/retomada; o tempo de cada
  exercício é salvo em `items` ao avançar ou concluir.
- [x] **F1-11** — sessão salva no histórico, com duração mínima e data local.
- [x] **F1-12** — anotação salva e exibida no detalhe da sessão.
- [x] **F1-13** — aviso ao sair funciona; desde a F1-22 usa a janela de
  confirmação própria do app, com foco em “Continuar praticando”.

**Sprint 4 — Progresso real (concluído):**
- [x] **F1-14** — métricas do “Hoje”: minutos da semana, sessões e último treino.
- [x] **F1-15** — ofensiva atual e recorde de sequência.
- [x] **F1-16** — gráfico semanal com dados reais e tooltip.
- [x] **F1-17** — histórico ordenado com filtro de 7/30 dias ou tudo, estado vazio,
  nota visível e tela de detalhe com horário, duração, anotação e tempo por
  exercício. Sessões antigas mostram “tempo não registrado”.

**Sprint 5 — Metrônomo, backup e polimento (concluído):**
- [x] **F1-19** — exportar backup: baixa um `.json` com rotinas, sessões e
  configurações, com dia e hora no nome do arquivo.
- [x] **F1-20** — importar backup: valida o JSON, recusa arquivo inválido ou de
  versão mais nova, pede confirmação e substitui os dados.
- [x] **F1-18** — metrônomo dentro da sessão: BPM de 40 a 220, presets,
  compassos 2/4, 3/4 e 4/4, volume, acento no primeiro tempo e destaque visual
  do tempo atual. Áudio agendado pela Web Audio API (som estável). Os ajustes
  ficam salvos na sessão e voltam na próxima vez da mesma rotina.
- [x] **F1-21** — responsividade e toque: auditoria em 390 px (celular),
  768 px (tablet) e 844×390 (paisagem). Nenhuma tela tem rolagem horizontal e
  todos os botões, filtros, chips e campos de toque têm pelo menos 44 px.
  Corrigidos: Configurações, filtros do Progresso, “Ver detalhe”, “Ver o que foi
  feito”, editor de rotina, presets do metrônomo, navegação lateral e onboarding.
- [x] **F1-22** — estados e avisos: confirmação própria do app no lugar do
  `window.confirm`, com foco em “Cancelar”, Esc, clique no fundo e Tab preso na
  janela. Cobre sair da sessão, sessão com menos de 1 minuto, excluir rotina,
  apagar dados e importar backup. Toasts padronizados com ícone, título,
  explicação, botão de fechar, erro em 8 s e anúncio por leitor de tela.
  Cancelar o editor com alterações também pede confirmação. Estados vazios de
  Hoje, Progresso e Praticar revisados.
- [x] **F1-23** — checklist final: roteiro completo executado no navegador
  (onboarding, rotinas, sessão com metrônomo, prática livre, filtros, sessão
  antiga, backup, importação e reset), em 390, 768 e 844×390. Corrigidos o
  exercício duplicado ao concluir, continuar e concluir de novo, e o aviso de
  “Dados apagados” que sumia na volta ao onboarding. Roteiro registrado em
  `docs/ROTEIRO-TESTE.md`.
- [x] **F1-24** — diário de aprendizagem em `docs/DIARIO.md`: uma entrada por
  sprint com o que foi construído, conceitos, dúvidas e próximos passos.

> Legenda: `[x]` concluída · `[~]` parcial (funciona, mas falta um critério de aceite).

**Ainda falta no Sprint 2:**
- Nada. O Sprint 2 está concluído.

**Pendências conhecidas (fora dos Sprints 1–4):**
- Nenhuma pendência funcional da Fase 1. O lint mantém um aviso técnico em
  `src/App.jsx` (`react(set-state-in-effect)`), sem impacto no uso.

## Correções depois da Fase 1

- **Volume do metrônomo no celular** — rolar a tela com o dedo sobre o slider
  podia zerar o volume sem querer. Os sliders de BPM e volume agora usam
  `touch-action: pan-y`, o volume aparece em percentual e o ícone virou botão
  de mudo, que restaura o último volume audível. Design e plano em
  `docs/superpowers/`. Falta confirmar o gesto no Chrome do Android.

## 6. Próximo passo

**Fase 1 concluída.** O app está demonstrável, com dados reais, backup e
metrônomo. A **Fase 2 — Repertório e levadas** também foi concluída em
07/11/2026, com o passo a passo registrado em
`docs/superpowers/plans/2026-11-06-repertorio-e-levadas.md`. O próximo ciclo é
a **Fase 3 — Prática e teoria**, detalhada em `docs/PLANO-DESENVOLVIMENTO.md`.

Antes de começar, use o app por alguns dias e anote o que funciona e o que
incomoda. As ideias de partitura, teclado estilo Synthesia, MIDI, professor e
comunidade continuam guardadas em `docs/IDEIAS-FUTURO.md` para depois.

---

# Fase 2 — Repertório e levadas

> **Concluída em 07/11/2026.** O passo a passo técnico, com testes e arquivos,
> está em `docs/superpowers/plans/2026-11-06-repertorio-e-levadas.md`.
> Cada tarefa só foi marcada depois de `npm test`, `npm run lint` e
> `npm run build` passarem e do roteiro manual em 390 px, 768 px e desktop.
> Uma revisão de código posterior acrescentou “Criar peça própria”, download do
> anexo, limpeza de anexos órfãos na importação/“Apagar tudo” e normalização dos
> vínculos com peças.

## 7. Definição de pronto da Fase 2

- [x] dados da versão 1 abrem e migram para a versão 2 sem perda;
- [x] “Ode à Alegria” e “Yesterday” no repertório, com os três caminhos de
      conteúdo funcionando;
- [x] anexo local de PDF/imagem com limite de 10 MB e aviso de backup;
- [x] peça vinculada à rotina e tempo por peça no histórico;
- [x] 3 levadas praticáveis com metrônomo no BPM sugerido;
- [x] nenhuma rolagem horizontal em 390 px e alvos de 44 px;
- [x] backup/importação íntegros;
- [x] documentação atualizada (`TELAS.md`, `LICENCAS.md`, `DIARIO.md`).

## 8. Tarefas

- [x] **F2-01 — Modelo de dados e migração**
  - `AppState.pieces`, `Settings.level`, `Routine.level/targetMinutes`,
    `RoutineItem.pieceIds/levadaId`, `PracticeSession.items[].pieceIds`.
  - `APP_VERSION` para 2; dados antigos continuam válidos.
  - Backup passa a incluir `pieces`.

- [x] **F2-02 — Catálogo de peças**
  - `src/data/pieceCatalog.js` com 10 peças, filtros e busca sem acento.
  - “Ode à Alegria” (domínio público) e “Yesterday” (link).

- [x] **F2-03 — Meu repertório**
  - telas de catálogo, repertório e detalhe;
  - adicionar, editar estágio/anotações, excluir com confirmação.

- [x] **F2-04 — Anexo local**
  - PDF/imagem no IndexedDB, limite de 10 MB;
  - visualizar e remover dentro do app;
  - aviso de que o backup JSON não inclui arquivos.

- [x] **F2-05 — Vínculo com rotina, sessão e tempo por peça**
  - adicionar peça/levada no editor de rotina;
  - sessão grava `pieceIds`;
  - Progresso mostra “Tempo por peça”.

- [x] **F2-06 — Catálogo de levadas**
  - `src/data/levadaCatalog.js` com 30 padrões;
  - 3 completas no piloto.

- [x] **F2-07 — Prática de levada**
  - tela de detalhe com mão esquerda, direita e padrão rítmico;
  - metrônomo no BPM sugerido e contador de repetições;
  - prática registrada no histórico.

- [x] **F2-08 — Piloto de conteúdo e licenças**
  - 2 peças, 3 levadas e 5 exercícios;
  - `docs/LICENCAS.md` com fonte e licença;
  - “Yesterday” sem notação embutida.

- [x] **F2-09 — Qualidade e fecho**
  - testes, lint e build;
  - roteiro manual em 390 px, 768 px e desktop;
  - backup/importação testados;
  - documentação atualizada.

## 9. Fora da Fase 2

Ficaram para as próximas fases, de propósito:

- partitura renderizada (VexFlow/ABCjs);
- notas caindo estilo Synthesia;
- vídeos e backing tracks;
- análise automática de tonalidade;
- catálogo grande de músicas;
- IA generativa.

O detalhamento de cada entrega e os testes estão em
`docs/superpowers/plans/2026-11-06-repertorio-e-levadas.md`.

## 10. Riscos da Fase 2

| Risco | Mitigação |
|---|---|
| Direitos autorais | Só metadados/link/arquivo pessoal; `LICENCAS.md` |
| Anexo grande ou tipo errado | Validação antes de gravar; limite de 10 MB |
| Dados antigos quebrarem | Migração explícita e testes com versão 1 |
| Backup perder anexos | Aviso visível + download individual |
| IndexedDB indisponível | Mensagem clara; núcleo continua funcionando |
| Tela apertada em 390 px | Roteiro manual em três tamanhos |
