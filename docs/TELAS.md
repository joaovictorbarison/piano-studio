# 12 Notas — Mapa de Telas (documento vivo)

> **Objetivo:** descrever o app tela por tela **antes** de programar, para evitar retrabalho.
> **Status:** rascunho para revisão.
> **Princípio:** mobile-first (celular/tablet primeiro), mas funcionando bem no desktop.

---

## 1. Navegação principal

### Mobile (celular/tablet)
Barra inferior fixa, no máximo 5 itens:

```
[ Hoje ] [ Praticar ] [ Progresso ] [ Biblioteca ] [ Mais ]
```

- **Hoje:** resumo do dia e atalho para começar.
- **Praticar:** rotinas e sessão.
- **Progresso:** gráficos, ofensiva, histórico.
- **Biblioteca:** partituras, backing tracks, aulas, teoria.
- **Mais:** MIDI (em breve), comunidade (em breve), professor (em breve), configurações/backup.

### Desktop
Mesma estrutura, com uma barra lateral (sidebar) à esquerda e conteúdo à direita. A barra inferior desaparece.

> **Por que “Mais”?** Para não lotar a barra inferior. No celular, cada item precisa de área de toque confortável.

## 2. Mapa geral

```
Hoje
 ├─ Iniciar rotina ─────────────► Sessão de prática
 ├─ Ver progresso ──────────────► Progresso
 └─ Continuar de onde parou ────► Sessão / Repertório

Praticar
 ├─ Lista de rotinas
 │   ├─ Criar rotina ───────────► Editor de rotina
 │   ├─ Editar rotina ──────────► Editor de rotina
 │   └─ Iniciar ────────────────► Sessão de prática
 └─ Prática livre ──────────────► Sessão de prática

Progresso
 ├─ Resumo (ofensiva, horas, sessões)
 ├─ Gráfico semanal
 └─ Histórico ──────────────────► Detalhe da sessão

Biblioteca
 ├─ Catálogo de peças ───────────► Lista de peças / adicionar ao repertório
 ├─ Meu repertório ──────────────► Lista de músicas
 │   └─ Música ─────────────────► Detalhe / anexo local / link legal / tocar MIDI
 ├─ Levadas ─────────────────────► Lista de padrões / prática com metrônomo
 ├─ Partituras ──────────────────► Lista tocável (motor + MIDI importado)
 ├─ Abrir MIDI ──────────────────► Escolher do dispositivo → peça criada com anexo
 ├─ Backing tracks ──────────────► Player
 ├─ Teoria ──────────────────────► Ciclo das quintas / campos / escalas
 └─ Aulas ───────────────────────► Lista de vídeos / player

Mais
 ├─ MIDI (em breve)
 ├─ Comunidade (em breve)
 ├─ Professor (em breve)
 └─ Configurações
     ├─ Perfil
     ├─ Backup (exportar/importar)
     └─ Sobre
```

## 3. Telas — Fase 1 (P0)

### 3.1 Hoje (Dashboard)
**Objetivo:** responder “o que eu faço agora?” em 5 segundos.

**Elementos:**
- saudação com o nome;
- cartão de ofensiva (dias seguidos);
- cartão de minutos da semana;
- cartão de sessões concluídas;
- gráfico semanal (barras);
- cartão “Rotina sugerida” com botão **Iniciar**;
- último treino (data + rotina + minutos).

**Ações:** iniciar rotina, ver progresso, abrir última sessão.
**Dados:** sessões reais + rotinas.
**Estado vazio:** “Você ainda não treinou. Comece com uma rotina de 10 minutos.”
**Prioridade:** P0.

### 3.2 Praticar (lista de rotinas)
**Objetivo:** escolher o que praticar.

**Elementos:**
- botão **+ Nova rotina**;
- cartões de rotina: título, nº de exercícios, duração estimada, últimos usos;
- menu por rotina: editar, duplicar, arquivar, excluir;
- atalho **Prática livre**.

**Estado vazio:** “Crie sua primeira rotina” com modelo sugerido (aquecimento, técnica, repertório).
**Prioridade:** P0.

### 3.3 Editor de rotina
**Objetivo:** montar/editar uma rotina.

**Elementos:**
- campo título;
- descrição (opcional);
- lista ordenável de exercícios;
- **seletor de exercícios do catálogo** (com opção de digitar um livre);
- adicionar/remover exercício;
- total calculado automaticamente;
- botões Salvar / Cancelar.

**Validações:** título obrigatório; pelo menos 1 exercício; duração > 0.
**Futuro (ver `docs/IDEIAS-FUTURO.md`):** gerador por tempo/nível, vínculo com músicas
do repertório e sugestão de exercícios auxiliares pela tonalidade.
**Prioridade:** P0 (catálogo simples) / P1 (gerador e vínculos).

### 3.4 Sessão de prática
**Objetivo:** praticar com foco e registrar.

**Elementos:**
- nome da rotina e exercício atual (X de Y);
- cronômetro grande (mm:ss);
- botões Iniciar/Pausar, Próximo, Concluir;
- checklist de exercícios;
- campo de anotação;
- metrônomo (abrir/fechar): BPM de 40 a 220, compassos 2/4, 3/4 e 4/4,
  volume e acento no primeiro tempo;
- aviso ao sair sem concluir (“Descartar sessão?”).

**Ao concluir:** salvar data, duração, rotina, exercícios concluídos (com o tempo de cada um) e anotação; abrir o detalhe da sessão salva.
**Prioridade:** P0.

### 3.5 Progresso
**Objetivo:** mostrar evolução real.

**Elementos:**
- ofensiva atual e recorde;
- total de horas/minutos;
- média semanal;
- gráfico semanal (7 dias);
- gráfico mensal (opcional);
- histórico de sessões (data, rotina, minutos, nota);
- filtro por período (7 dias, 30 dias ou tudo);
- abrir o detalhe de uma sessão.

### 3.6 Detalhe da sessão
**Objetivo:** rever o que foi feito em um treino.

**Elementos:**
- rotina, data por extenso e horário de início/fim;
- duração total e exercícios concluídos;
- anotação da sessão;
- cada exercício com o tempo dedicado;
- metrônomo usado (BPM e compasso), quando houver;
- aviso “tempo não registrado” para sessões antigas.

**Prioridade:** P0.

**Estado vazio:** “Sem dados ainda. Seu primeiro treino aparece aqui.”
**Prioridade:** P0.

### 3.7 Configurações
**Objetivo:** identidade e segurança dos dados.

**Elementos:**
- nome do usuário;
- tema (claro/escuro/sistema);
- **Exportar backup** (arquivo `.json`);
- **Importar backup** (com confirmação);
- versão do app;
- “Em breve”: conta/nuvem.

**Prioridade:** P0 (exportar/importar), P1 (tema).

## 4. Telas — Fase 2 (P1): Repertório e levadas

### 4.1 Catálogo de peças
- lista de peças com título, compositor, gênero, nível, tom e tipo de conteúdo;
- filtros por gênero, nível e tom; busca por título/compositor;
- selo “domínio público”, “link externo” ou “arquivo pessoal”;
- botão **Adicionar ao meu repertório**.

### 4.2 Meu repertório
- lista de músicas: título, compositor, estágio (aprendendo/polindo/memorizada), última prática;
- filtros por estágio;
- botão **+ Música** (do catálogo ou criada do zero);
- detalhe: metadados, anexo, link legal, anotações, histórico e tempo dedicado.

### 4.3 Detalhe da peça e anexo local
- metadados: tom, BPM, compasso, nível, compositor, licença;
- para obra protegida: link para fonte legal, sem partitura embutida;
- anexar PDF ou imagem do próprio aparelho (IndexedDB, limite de 10 MB);
- leitor com zoom, arrastar e página anterior/próxima;
- aviso visível: o backup JSON não inclui arquivos; download individual.

### 4.4 Levadas
- lista de padrões: nome, estilo, nível, tom, compasso e BPM sugerido;
- filtros por estilo e nível;
- detalhe com mão esquerda, mão direita, padrão rítmico em texto e orientação de estudo.

### 4.5 Prática de levada
- abrir o metrônomo já no BPM sugerido;
- contador de repetições (“toque 4x seguidas”);
- registrar a levada como exercício da rotina e o BPM usado na sessão;
- sem partitura e sem notas caindo nesta fase.

## 5. Telas — Fase 3 (P1/P2): Prática avançada e teoria

### 5.1 Backing tracks
- transporte único no topo: play/pause, BPM de 40 a 220, compasso 4/4,
  volume do clique e da bateria, contagem de entrada de 1 compasso e loop;
- seis baterias prontas (Jazz, Blues, Bossa, Rock, Pop e Balada) com botão
  **Ouvir**; amostras CC0 em 4/4;
- **Minhas faixas**: upload local de MP3, M4A, WAV, OGG, AAC ou FLAC (até
  25 MB), com nome, BPM original e modo “tempo original” ou “seguir o
  metrônomo” com tom preservado;
- faixa em loop, volume e aviso de que o áudio fica neste aparelho e não entra
  no backup JSON;
- faixa vinda de backup sem o Blob mostra o aviso e o botão **Enviar
  novamente**;
- créditos CC0 no rodapé.

### 5.2 Teoria
- três abas: **Ciclo**, **Campos** e **Quiz**;
- ciclo das quintas com 12 botões de 48 px, tonalidade maior e relativa menor,
  navegável por setas, Home e End; abaixo de 360 px vira uma grade de chips;
- centro da roda mostra a tonalidade, a relativa e os acidentes
  (“2 sustenidos: F#, C#”);
- F#/Gb alterna a grafia, e o campo harmônico usa a grafia escolhida;
- campos maior e menor natural, com sete cards de grau romano, cifra, notas e
  qualidade; V e vi (ou III no menor) ganham destaque;
- **jogo de teoria** com lobby que mostra nível, barra de XP, sequência de quiz
  e total de estrelas (de 25);
- **desafio do dia** de 10 perguntas mistas, com plano congelado no primeiro
  clique e bônus de XP uma vez por dia;
- **trilha de cinco assuntos** (Armações, Relativas, Quintas, Campos e
  Qualidades), cada um com 5 estrelas, dificuldade em três níveis e cadeado
  com o requisito por extenso; assunto aberto nunca fecha;
- **revisão de erros** com fila de até 30 perguntas; acertar remove, errar
  mantém;
- **rodada** com barra de progresso, combo de acertos, feedback imediato e
  explicação;
- **resultado** com XP ganho, bônus do dia, subida de nível, estrelas que
  mudaram e lista das erradas;
- **cartão no Hoje** com nível, XP, estrelas, sequência e estado do desafio,
  com botão **Jogar** que abre a Teoria na aba Quiz;
- escalas/acordes no teclado entregues em F3-07 (aba Teclado na Teoria);
  treino de ouvido descartado (F3-09) — não interessou ao dono.

### 5.3 Aulas
- lista de vídeos (YouTube/Drive);
- busca e categorias;
- player embutido;
- “Adicionar vídeo”: **colar link** (upload fica para fase futura).

## 6. Telas “Em breve” (P2/P3)

### 5.1 MIDI
- tela explicativa;
- botão “Avise-me” (futuro);
- descrição: teclado USB + reconhecimento por microfone (experimental).

### 5.2 Comunidade
- tela explicativa: “fechada para a turma, em breve”;
- sem feed falso.

### 5.3 Professor
- tela explicativa: “área do professor, em breve”;
- sem dados fictícios.

## 7. Componentes reutilizáveis

- **Cartão de métrica** (ofensiva, minutos, sessões).
- **Cartão de rotina**.
- **Botão principal** (âmbar) e secundário (cinza).
- **Barra de navegação** (mobile/desktop).
- **Modal de confirmação** (excluir, descartar).
- **Campo de formulário** com rótulo e erro.
- **Toast** (aviso rápido de sucesso/erro).
- **Confirmação em janela própria** (substitui o `window.confirm` do navegador).
- **Estado vazio** (ícone + frase + ação).
- **Chip/tag** (estágio, categoria).
- **Player de áudio** e **metrônomo**.

> **Componente** = uma peça de interface reutilizável (ex.: o mesmo cartão de métrica em telas diferentes). Evita copiar e colar código.

## 8. Regras de experiência (UX)

- **Toque confortável:** botões com pelo menos 44×44 px no celular. Auditado em
  390 px (celular), 768 px (tablet) e 844×390 (paisagem), em 04/11/2026:
  nenhum alvo menor que 44 px e nenhuma rolagem horizontal.
- **Rolagem horizontal** só dentro de listas de chips (categorias do editor),
  nunca na página inteira.
- **Uma ação principal por tela.**
- **Sempre mostrar o estado:** carregando, vazio, erro, sucesso.
- **Nunca perder dados sem avisar** (ex.: sair da sessão, cancelar o editor com
  alterações, excluir rotina, apagar tudo, importar backup).
- **Avisos padronizados:** todo toast tem ícone, título e explicação; verde é
  sucesso, azul é informação e vermelho é erro. O erro fica mais tempo e diz o
  próximo passo.
- **Confirmação com opção segura:** o foco começa em “Cancelar”, Esc fecha e a
  ação destrutiva aparece em vermelho.
- **Funcionar sem internet** no núcleo (Fase 1).
- **Textos em português claro**, sem jargão.
- **Acessibilidade:** contraste, foco visível, navegação por teclado no desktop.

## 9. Prioridade das telas

| Tela | Fase | Status no app (07/11/2026) |
|---|---|---|
| Hoje | P0 | Implementada com dados reais |
| Praticar | P0 | Lista real com criar, editar, duplicar, arquivar e excluir |
| Detalhe da rotina | P0 | Exercícios na ordem, orientações e ações |
| Editor de rotina | P0 | Catálogo de exercícios, minutos, ordem e exercício livre |
| Sessão | P0 | Cronômetro, pausa, anotação, metrônomo e salvamento reais |
| Progresso | P0 | Métricas, gráfico, histórico com filtro de período |
| Detalhe da sessão | P0 | Horário, duração, anotação e tempo por exercício |
| Configurações | P0 | Nome, exportar/importar backup e apagar dados |
| Biblioteca | P0 | Menu com catálogo, repertório, levadas, backing tracks e teoria |
| Catálogo de peças | P1 (Fase 2) | Implementada — busca, filtros e adicionar ao repertório |
| Meu repertório | P1 (Fase 2) | Implementada — lista, estágio e anotações |
| Detalhe da peça / anexo | P1 (Fase 2) | Implementada — link legal, anexo local e tempo da peça |
| Levadas | P1 (Fase 2) | Implementada — 30 padrões com busca e filtros |
| Prática de levada | P1 (Fase 2) | Implementada — mãos, padrão, repetições e metrônomo |
| Backing tracks | P1 (Fase 3) | Implementada — baterias CC0, upload local e transporte |
| Teoria | P1 (Fase 3) | Implementada — ciclo, campos e quiz |
| Aulas | P1 (Fase 3) | Tela “em breve” |
| Partitura renderizada | P2 (Fase 5) | Tela “em breve” |
| MIDI | P2 (Fase 6) | Implementada — abrir .mid do dispositivo; peça com anexo tocável; mãos separadas; controle de andamento |
| Comunidade | P2 (Fase 7) | Tela “em breve”, sem dados falsos |
| Professor | P2 (Fase 7) | Tela “em breve”, sem dados falsos |
