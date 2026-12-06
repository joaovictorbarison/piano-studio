# 12 Notas — Plano de Desenvolvimento

> **Status:** aprovado em 06/11/2026 pelo João.
> **Plano de implementação:** `docs/superpowers/plans/2026-11-06-repertorio-e-levadas.md`
> (tarefas F2-01 a F2-09, com testes e passos).
> **Substitui:** o roadmap da seção 12 do `docs/PLANEJAMENTO.md`.
> **Fontes:** `docs/PLANEJAMENTO.md`, `docs/IDEIAS-FUTURO.md`, `docs/BACKLOG.md`,
> código atual em `src/`.
>
> **Documento vivo:** as fases podem mudar de ordem quando a prática mostrar
> que outra coisa é mais urgente. O que não muda sem decisão explícita são os
> princípios e as restrições legais.

---

## 1. Como ler este plano

- **Fase:** um bloco grande de trabalho com um objetivo claro.
- **Etapa:** uma entrega concreta dentro da fase, pequena o bastante para virar
  uma tarefa do backlog.
- **P/M/G:** tamanho relativo de esforço (pequeno, médio, grande). Não é prazo.
- **P0 a P3:** prioridade. P0 é essencial; P3 é futuro/experimental.
- Cada fase deve entregar valor sozinha. Se a fase seguinte nunca acontecer, o
  app continua útil.

---

## 2. Princípios do plano

1. **Primeiro o app pessoal, depois a turma.** O público atual é o João. A
   turma do professor só entra quando o uso pessoal estiver estável.
2. **Conteúdo legal desde o início.** Nada de partitura ou áudio protegido
   distribuído dentro do app. Metadados e links são sempre permitidos; arquivos
   próprios ficam no aparelho do aluno.
3. **Piloto antes de catálogo grande.** Primeiro 2 peças, 3 levadas e 5
   exercícios funcionando de ponta a ponta; depois escalar.
4. **Regras determinísticas antes de IA.** O gerador de rotina e as sugestões
   explicam o porquê. IA generativa não entra no produto nesta fase.
5. **Mobile-first e offline-first.** Tudo precisa funcionar em 390 px, sem
   internet, com alvos de toque de pelo menos 44 px.
6. **Campos novos são opcionais.** Dados antigos continuam legíveis. Toda
   mudança de formato passa por migração e teste.
7. **Sem dependência nova sem necessidade.** Cada biblioteca precisa resolver
   um problema real e ter plano de saída.

---

## 3. Onde estamos

**Fase 1 — Núcleo pessoal: concluída.**

Já existe e está commitado:

- rotinas com catálogo de exercícios e texto livre;
- sessões com cronômetro, checklist e anotações;
- painel, ofensiva e gráfico semanal;
- metrônomo com BPM, compasso, volume e memória por rotina;
- backup manual em JSON;
- responsividade, estados vazios, confirmações e testes;
- 555 testes automatizados passando (`npm test`, `node --test`; verificado nesta rodada).

**Fase 2 — Repertório e levadas: concluída em 07/11/2026.**

O app agora tem catálogo de peças, repertório pessoal, anexos locais em
IndexedDB, catálogo de 30 levadas, prática de levada com metrônomo, vínculo de
peças com rotina e sessão, e tempo por peça no Progresso. A migração da versão 1
para a versão 2 é testada, e o backup avisa que arquivos não entram no JSON.
O detalhamento está em `docs/superpowers/plans/2026-11-06-repertorio-e-levadas.md`.

**Fase 3 — Prática e teoria: concluída em 09/11/2026.** (executada 08–09/11; F3-01/F3-02 fechadas 18/11; F3-07/F3-10 entregues 19/11; F3-09 descartada; tap tempo rejeitado; plano em `docs/superpowers/plans/2026-11-08-fase-3-pratica-e-teoria.md`.) Backing tracks + bateria CC0 + upload, ciclo das quintes 12, campos harmônicos maior+menor, escalas/acordes no teclado com som (F3-07), quiz + jogo de teoria + desafio diário + revisão, F3-10 quiz→rotina.

**Fase 4 — Rotinas inteligentes: parcial.** Não concluída. Já existe `Settings.level`, `Routine.targetMinutes`, `pieceIds`, F3-10 e jogo de teoria (09/11). **Pendente F4-01..F4-05** (ver §8).

**Fase 5 — Visualização musical: parcial.** F5-01 **VexFlow 5 escolhido**; partitura renderizada `ScoreView`; motor tocável **Pattern → 4 vistas**; notas caindo `FallingNotes`; F5-04 curadoria de vídeos **finalizada**; partituras eruditas + Módulo B; visualizador PDF; **F5-05 a verificar**; **não está 100%**. Ver §9 + §20.

**Fase 6 — MIDI e Synthesia: código implementado** (esta seção estava "planejada"). Parser SMF próprio, MIDI→Pattern, notas caindo, teclado virtual + som, play/pause/velocidade/loop/mãos, **Web MIDI USB** (F6-06, P3 no plano). **Não está 100%** — ver §10 + §20.

**Fase 7 — Nuvem, professor e comunidade: código concluído.** Pendente operacional: aplicar `supabase/schema.sql`, smoke 2 contas, bucket `attachments`, push, denúncia, consentimento, LGPD menores; **`ChatScreen` (professor-aluno) vs "chat real-time não entra"** revisar. Ver §11.

**Limites atuais que este plano resolve:**

| Limite | Consequência | Fase que resolve |
|---|---|---|
| Rotina não aponta para uma música | Resolvido na Fase 2: tempo por peça no histórico | — |
| Não há catálogo de peças nem levadas | Resolvido na Fase 2: catálogos prontos | — |
| Não há nível no perfil | O gerador não sabe distribuir o tempo | 4 |
| Teoria é só uma lista | Falta prática e feedback | 3 |
| Exercício é só texto | Falta partitura e visualização | 5 |
| Nada toca arquivo `.mid` | Falta o estilo Synthesia | 6 |

---

## 4. Decisões estruturantes

### 4.1 Três caminhos de conteúdo

| Caminho | Quando usar | O que o app guarda |
|---|---|---|
| **Domínio público / arranjo próprio** | Obra livre ou arranjo feito por nós | Partitura ou notação embutida no app (na Fase 2, em texto; renderizada a partir da Fase 5) |
| **Link legal** | Obra protegida (ex.: "Yesterday") | Título, compositor, tom, BPM, nível e link |
| **Arquivo pessoal** | O aluno já tem o PDF/foto | Arquivo no aparelho, fora da biblioteca distribuída |

O piloto testa os três: "Ode à Alegria" no primeiro caminho, "Yesterday" no
segundo e no terceiro.

### 4.2 Identidade e snapshot

Seguir a regra que já existe no catálogo de exercícios: o item da rotina guarda
o **id** do catálogo **e uma cópia do nome**. Se o catálogo mudar, a rotina e o
histórico continuam legíveis.

### 4.3 Nível

O nível é **escolhido pelo aluno**, não inferido. Valores: iniciante, básico,
intermediário, avançado. Inferir pelo uso é frágil e pode frustrar.

### 4.4 Conteúdo e direitos autorais

- Partituras de obras protegidas **não** entram no app.
- Áudio de gravações comerciais **não** entra no app.
- Vídeos entram por link, com fonte e crédito.
- Cada conteúdo da biblioteca registra licença e fonte em `docs/LICENCAS.md`.
- Arranjos próprios precisam ser identificados como tais.

### 4.5 Arquivos locais

PDFs, imagens e áudios do aluno ficam no **IndexedDB** do navegador, não no
`localStorage` (que é pequeno). O backup JSON continua cobrindo os dados, mas
**não** inclui os arquivos; isso precisa ficar visível na tela de backup.

---

## 5. Visão geral das fases

| Fase | Nome | Prioridade | Tamanho | Depende de |
|---|---|---|---|---|
| 1 | Núcleo pessoal | P0 | — | concluída |
| 2 | Repertório e levadas | P1 | M | concluída |
| 3 | Prática e teoria | P1/P2 | M/G | concluída |
| 4 | Rotinas inteligentes | P1/P2 | M | parcial (F4-01..F4-05 pendentes) |
| 5 | Visualização musical | P2 | G | parcial |
| 6 | MIDI e Synthesia | P2 | G | código implementado; **não está 100%** (ver §10) |
| 7 | Nuvem, professor e comunidade | P1/P2 (turma) | G | código concluído; SQL/smoke pendentes |
| 8 | Polimento e futuro | P2/P3 | M | não iniciada; **ver nova fase proposta §20** |

---

## 6. Fase 2 — Repertório e levadas

> **Concluída em 07/11/2026.** As etapas F2-01 a F2-09 estão marcadas no
> `docs/BACKLOG.md`, e o registro de execução está em
> `docs/superpowers/plans/2026-11-06-repertorio-e-levadas.md`.

**Objetivo:** trazer música real para dentro da rotina e validar os três caminhos
de conteúdo com um piloto pequeno.

**Prioridade:** P1. **Tamanho:** M.

### Etapas

| Etapa | O que entrega | Tamanho |
|---|---|---|
| **F2-01** | Modelo de peças, levadas e vínculos, com migração e testes | P |
| **F2-02** | Catálogo inicial de peças com metadados, busca e filtros | P/M |
| **F2-03** | Meu repertório: adicionar, editar, estágio e anotações | M |
| **F2-04** | Anexar PDF/imagem local e visualizar dentro do app | M |
| **F2-05** | Vincular peça à rotina, à sessão e ao tempo por peça | M |
| **F2-06** | Catálogo de levadas com os 30 padrões em dados | P/M |
| **F2-07** | Prática de levada com BPM sugerido e contador de repetições | M |
| **F2-08** | Piloto de conteúdo: 2 peças, 3 levadas e 5 exercícios | P |
| **F2-09** | Testes, responsividade, backup e documentação | P |

### F2-01 — Modelo de dados

Adicionar, sem quebrar dados antigos:

```text
AppState
  └─ pieces: Piece[]
  └─ settings.level?: "iniciante" | "basico" | "intermediario" | "avancado"

Piece
  id, catalogId?, title, composer, genre, level, key, bpm, timeSignature,
  source: "public-domain" | "link" | "user-file",
  externalUrl?, license, stage, notes, attachment?, createdAt, updatedAt

RoutineItem
  + pieceIds: string[]
  + levadaId?: string | null

PracticeSession.items[]
  + pieceIds?: string[]

Routine
  + level?: string
  + targetMinutes?: number
```

- Subir `APP_VERSION` para 2.
- Migração: estados antigos ganham `pieces: []` e campos opcionais vazios.
- Testes: estado antigo continua válido; peça nova é normalizada; rotina antiga
  sem `pieceIds` continua funcionando.

### F2-02 — Catálogo de peças

- Catálogo estático em `src/data/pieceCatalog.js`, somente leitura.
- 10 peças iniciais com metadados; 2 farão parte do piloto.
- Filtros por gênero, nível e tom; busca por título/compositor.
- Cada card mostra: título, compositor, nível, tom, tipo de conteúdo e estágio.
- Peças protegidas aparecem com o selo "link externo".

### F2-03 — Meu repertório

- Adicionar do catálogo ou criar peça própria.
- Estágio: aprendendo, polindo, memorizada.
- Anotações livres por peça.
- Editar e remover com confirmação.
- O repertório pessoal guarda um snapshot do título e do compositor.

### F2-04 — Anexo local

- Anexar PDF ou imagem à peça.
- Guardar o arquivo no IndexedDB, com limite inicial de 10 MB por arquivo.
- Visualizar PDF/imagem dentro do app.
- Aviso claro: o backup JSON não inclui arquivos; oferecer download individual.
- Tratar erro de espaço e arquivo grande sem quebrar a tela.

### F2-05 — Vínculo com a rotina e a sessão

- Ao criar um bloco de repertório, escolher uma peça. Várias peças no mesmo
  bloco ficam para a Fase 4, quando o gerador de rotinas entrar.
- A rotina mostra o nome da peça e um atalho para abrir.
- Durante a sessão, a peça aparece no exercício atual.
- Ao concluir, o tempo por peça é somado no histórico.
- O Progresso passa a responder "quanto tempo dediquei a esta música?".

### F2-06 — Catálogo de levadas

- `src/data/levadaCatalog.js` com os 30 padrões do `IDEIAS-FUTURO.md`.
- Campos: nome, estilo, nível, tom, compasso, BPM mínimo/máximo, mão esquerda,
  mão direita, padrão rítmico, duração sugerida, descrição e `handsTogether`.
- Filtros por estilo e nível.
- No piloto, 3 levadas iniciantes ficam completas; as demais entram como dados.

### F2-07 — Prática de levada

- Escolher uma levada e abrir o metrônomo com o BPM sugerido.
- Mostrar mão esquerda, mão direita e padrão rítmico em texto organizado.
- Contador de repetições ("toque 4x seguidas").
- Registrar a levada como exercício da rotina e o BPM usado na sessão.
- Sem partitura e sem notas caindo nesta fase; isso é Fase 5.

### F2-08 — Piloto de conteúdo

| Item | Conteúdo | Caminho |
|---|---|---|
| Peça 1 | **Ode à Alegria** (Beethoven) | Domínio público, notação em texto (nomes das notas e ritmo) |
| Peça 2 | **Yesterday** (Lennon/McCartney) | Metadados + link legal + arquivo pessoal |
| Levada 1 | Pulsos de semínima (Pop/Rock, Dó maior, 70–90 BPM) | Catálogo próprio |
| Levada 2 | Baixo e acorde / oom-pah (Pop/Folk, Sol maior, 80–100 BPM) | Catálogo próprio |
| Levada 3 | Blues básico de 12 compassos (Blues, Dó maior, 70–100 BPM) | Catálogo próprio |
| Exercícios | Alongamento; Escala maior; Arpejo de tríade; Leitura à primeira vista; Trecho da música em estudo | Catálogo atual |

- Criar `docs/LICENCAS.md` com fonte e licença de cada item.
- "Yesterday" não terá partitura nem áudio embutidos.
- A "Ode à Alegria" terá uma melodia simplificada descrita em texto, com
  orientação de estudo. A partitura renderizada só chega na Fase 5.

### F2-09 — Qualidade e fecho da fase

- Testes unitários para normalização, migração, filtros e cálculo de tempo por peça.
- Roteiro manual em 390 px, 768 px e desktop.
- Nenhuma rolagem horizontal; alvos de 44 px.
- Backup/importação continuam funcionando com o novo formato.
- Atualizar `BACKLOG.md`, `TELAS.md`, `LICENCAS.md` e `DIARIO.md`.

### Critérios de aceite da Fase 2

- Consigo adicionar "Ode à Alegria" e "Yesterday" ao meu repertório.
- Consigo anexar meu PDF de "Yesterday" e abrir dentro do app.
- Consigo vincular uma peça a um bloco de rotina.
- Ao concluir a sessão, o tempo por peça aparece no histórico.
- Consigo praticar as 3 levadas com o metrônomo no BPM sugerido.
- Dados antigos continuam abrindo sem erro.
- O backup avisa que arquivos não estão incluídos.

### O que não entra na Fase 2

- Partitura renderizada (VexFlow/ABCjs).
- Notas caindo.
- Vídeos.
- Análise automática de tonalidade.
- Catálogo grande de músicas.

---

## 7. Fase 3 — Prática e teoria

> **Fase executada em 08/11/2026 e fechada em 09/11/2026**, depois do fecho da Fase 2.
>
> Entrega: F3-03, F3-04, F3-05, F3-06 e F3-08 concluídas. A F3-01 fechada
> em 18/11/2026 (subdivisões, sons e tela cheia; sem tap tempo — rejeitado
> pelo dono) e a F3-02 fechada em 18/11/2026 (memória de BPM por exercício,
> automática, `settings.bpmByExercise`). A F3-07 entregue em 19/11/2026
> (aba "Teclado" na Teoria: escala/acorde acendendo o teclado, com som)
> e a F3-10 entregue em 19/11/2026 (sugestões de prática a partir dos
> erros do quiz — a rotina é montada pré-preenchida e o aluno revisa).
> F3-09 descartado por não interessar. Fase 3 concluída.

**Objetivo:** melhorar as ferramentas de prática e criar a base de teoria,
quiz e treino de ouvido.

**Prioridade:** P1/P2. **Tamanho:** M/G.

### 3A — Ferramentas de prática

| Etapa | Entrega | Status |
|---|---|---|
| **F3-01** | Metrônomo avançado: tap tempo (rejeitado), subdivisões, contagem de entrada, sons e tela cheia | Concluída — 18/11/2026 |
| **F3-02** | Memória de BPM por exercício, além da memória por rotina | Concluída — 18/11/2026 |
| **F3-03** | Backing tracks: player local, loop, volume e biblioteca CC0/domínio público | Concluída |
| **F3-04** | Upload local de áudio no IndexedDB, com limite e aviso de backup | Concluída |

### 3B — Teoria, quiz e ouvido

| Etapa | Entrega | Status |
|---|---|---|
| **F3-05** | Ciclo das quintas completo (12 tonalidades) | Concluída |
| **F3-06** | Campos harmônicos maior e menor | Concluída |
| **F3-07** | Escalas e acordes no teclado visual | Concluída — 19/11/2026 |
| **F3-08** | Quiz de teoria com temas, níveis, explicação e desafio diário | Base concluída; evolução do jogo entregue em 09/11/2026 |
| **F3-09** | Treino de ouvido: nota, intervalo, acorde, progressão e ritmo | Descartada — não interessa ao dono |
| **F3-10** | Ligação entre erro no quiz/ouvido e exercício sugerido | Concluída — 19/11/2026 |

### Critérios de aceite

- Consigo praticar uma levada com subdivisão e contagem de entrada.
- Consigo ouvir uma faixa e tocar junto com o metrônomo.
- Consigo estudar as 12 tonalidades e ver o campo harmônico.
- Consigo responder 10 perguntas de quiz e receber explicação do erro.
- Consigo ver escalas e acordes acendendo o teclado e tocar ouvindo.
- Consigo montar uma rotina pré-preenchida a partir dos erros do quiz.

### O que não entra

- Geração de perguntas por IA.
- Correção de áudio em tempo real.
- Ranking público.

---

## 8. Fase 4 — Rotinas inteligentes

> **Jogo de teoria (evolução da F3-08) entregue em 09/11/2026.** A trilha de
> domínio, o desafio diário congelado, a revisão de erros e o cartão no Hoje
> estão implementados. O escopo abaixo (F4-01 a F4-05) segue como estava.
>
> **Status real (não concluída):** já existe `Settings.level`, `Routine.targetMinutes`,
> `pieceIds`, F3-10 (quiz→rotina) e `src/data/exerciseCatalog.js`. **Não encontrado em `src/`:**
> F4-01 "meus exercícios" com dedup; F4-03 gerador de rotina por tempo/nível (só
> `targetMinutes`); F4-04 sugestão por tom informado; F4-05 explicação "por quê".

**Objetivo:** ajudar o aluno a montar a rotina sem depender de conhecimento
prévio, mantendo o controle nas mãos dele.

**Prioridade:** P1/P2. **Tamanho:** M.

| Etapa | Entrega |
|---|---|
| **F4-01** | "Meus exercícios": exercícios digitados viram reutilizáveis, com deduplicação |
| **F4-02** | Nível no perfil e `targetMinutes` na rotina |
| **F4-03** | Gerador de rotina por tempo e nível, com prévia editável |
| **F4-04** | Sugestão de exercícios a partir do tom da peça |
| **F4-05** | Explicação do "por quê" de cada sugestão |

### Como o gerador funciona

- Tabela de proporções por nível (a mesma do `IDEIAS-FUTURO.md`).
- O aluno informa tempo e nível; o app distribui entre aquecimento, técnica,
  leitura, repertório e teoria.
- A sugestão **nunca salva sozinha**: o aluno revisa, ajusta e confirma.
- A explicação é textual: "9 min de técnica porque o nível básico reserva 25%".

### Sugestão por tonalidade

```text
Peça em Mi menor
  → escala de Mi menor (natural e harmônica)
  → arpejo de Mi menor
  → cadência i–iv–V–i
  → cartão de teoria: relativa maior (Sol maior), 1 sustenido
```

- A sugestão usa a tonalidade **informada**, não inferida.
- A tela mostra "com base na tonalidade informada" e permite corrigir.

### Critérios de aceite

- Consigo gerar uma rotina de 30 min para nível iniciante e editar antes de salvar.
- Consigo ver de onde veio cada sugestão.
- Consigo reaproveitar um exercício digitado sem duplicar.
- Uma peça em Dó maior sugere escala e arpejo de Dó maior.

---

## 9. Fase 5 — Visualização musical

**Objetivo:** transformar exercício e levada em algo que o aluno consegue
executar olhando para a tela.

**Prioridade:** P2. **Tamanho:** G.

| Etapa | Entrega |
|---|---|
| **F5-01** | Comparar VexFlow e ABCjs com um spike pequeno e escolher um |
| **F5-02** | Partitura estática para escalas, arpejos, acordes e levadas |
| **F5-03** | Notas caindo estilo Synthesia, sincronizadas com o metrônomo |
| **F5-04** | Redesenho do navegamento: "Catálogo de peças" (músicas, com chips Todas as peças/Meu repertório) e "Exercícios" (chips por família que recolhem/expandem: Escalas, Arpejos, Técnica, Levadas, Progressões, Leitura — musicais saíram para o Catálogo) — sugestões por padrão aberto, peça e levada, com player embutido do YouTube |
| **F5-05** | Tela unificada: partitura, notas caindo ou vídeo |

> **Status real (parcial):** F5-01 **VexFlow 5 escolhido**; `ScoreView` renderiza pentagrama;
> motor tocável `Pattern`; `FallingNotes`; **F5-04 Curadoria finalizada**; `PartituraScreen`;
> partituras eruditas + Módulo B. **Pendente:** confirmar F5-05, zoom/legibilidade 390px,
> robustez de geração de pentagrama. **Não está 100%.**
> ⚠ `abcjs@^6.7.3` em `package.json` mas **nada em `src` importa `abcjs`** → remover.

### Decisões técnicas

- A partitura precisa ser legível em 390 px e permitir zoom.
- O teclado de notas caindo deve funcionar sem Web MIDI.
- O motor de tempo reaproveita o metrônomo existente.
- O vídeo é sempre link; não há upload nesta fase.
- A escolha entre VexFlow e ABCjs será feita com um spike, não no chute.

### Critérios de aceite

- Consigo ver a partitura da escala de Dó maior no celular.
- Consigo ver a levada com mão esquerda e direita.
- Consigo acompanhar as notas caindo no BPM escolhido.
- Consigo abrir um vídeo curto de referência, quando existir.

#### F5-04 — Curadoria de vídeos de referência (finalizada)

- Sucesso: consigo abrir um vídeo curto de referência, quando existente, para cada peça, exercício e levada.
- Peças do catálogo (18): ode-a-alegria, yesterday, fur-elise, greensleeves, minueto-em-sol, clair-de-lune, the-entertainer, imagine, garota-de-ipanema, brilha-brilha, carinhoso, choros-no-1, marina.
- Patterns do Exercícios (60): esc-c-maior, tec-arpejo, tec-arpejo-setima, tec-acordes-quebrados, tec-dedilhado-triades, tec-baixo-alberti, tec-escala-menor, tec-cromatica, tec-saltos, tec-valsa-34, tec-voice-leading, tec-shell-voicing, tec-rootless-voicing, tec-acorde-quebrado-pedal, tec-passing-chord, lei-ritmo, lei-claves, pat-brasil ×5 e, via `VIDEO_REFERENCES_BY_LEVADA`, os `lev-levada-01..30` (mesmos vídeos das levadas) — exceto `prog-p-2-5-1-6` (II–V–I–VI): nenhum tutorial exclusivo de YouTube encontrado.
- Levadas do catálogo (29): `levada-01..29` em `VIDEO_REFERENCES_BY_LEVADA`; `levada-30` (estrato completo) sem sugestão.
- Todas as URLs verificadas HTTP 200 + título/crédito oficiais por oEmbed; `src/data/videoRefs.js`, `ReferenceVideos.jsx` + `YouTubePlayer.jsx`.

### O que não entra

- Partitura rolando sincronizada com áudio.
- Correção de notas por microfone.
- OMR de PDF/imagem.

---

## 10. Fase 6 — MIDI e Synthesia

**Objetivo:** tocar arquivos `.mid` com teclado visual e controles de estudo.

**Prioridade:** P2. **Tamanho:** G.

| Etapa | Entrega |
|---|---|
| **F6-01** | Ler arquivo `.mid` e extrair notas, tempo e faixas |
| **F6-02** | Teclado virtual com notas caindo, reaproveitando a Fase 5 |
| **F6-03** | Play, pause, velocidade, loop e mãos separadas |
| **F6-04** | Som de piano leve |
| **F6-05** | Partitura sincronizada (P3) |
| **F6-06** | Teclado MIDI USB (P3, Web MIDI) |

> **Status real (código implementado; doc estava "planejada"):** `midiFile.js` (parser SMF
> próprio), `midiToPattern.js`, `midiInput.js` (**Web MIDI USB** + aviso de suporte),
> `patternPlayer.js`, `FallingNotes`, `PianoKeyboard`, `pianoPlayer`/`pianoSynth`, `ScoreView`;
> "Abrir MIDI" na Biblioteca/Partitura; testes `midiFile/midiToPattern/midiInput/patternPlayer`.
> **Porém NÃO está 100%** (relato do dono): robustez da parte **MIDI + notas caindo + piano
> virtual + geração de pentagrama**. Entra na fase de **apresentável/sem partes pela metade**
> (§20). **F6-05 partitura sincronizada** segue P3/não implementado; correção tempo real não entra.

### Critérios de aceite

- Consigo abrir um `.mid` e ver as notas caindo.
- Consigo diminuir a velocidade e repetir um trecho.
- Consigo escolher mão esquerda, direita ou ambas.
- O app avisa quando o navegador não suporta Web MIDI.

### O que não entra

- Tutor com correção em tempo real.
- Detecção de notas por microfone.
- Funcionar em todos os navegadores.

---

## 11. Fase 7 — Nuvem, professor e comunidade

**Objetivo:** levar o app para a turma, com contas, professor e comunidade
fechada.

**Prioridade:** P1/P2 da turma. **Tamanho:** G.

### 7A — Nuvem e contas

- Supabase: autenticação, banco e RLS.
- Perfis de aluno e professor.
- Sincronização e migração dos dados locais.
- Tratamento de conflito entre aparelhos.
- Backup na nuvem.

### 7B — Professor

- Turma por convite.
- Professor vê progresso e sessões.
- Atribuir rotinas com prazo.
- Feedback por sessão.
- Aulas e materiais.

#### F7B fatia 1 — Turma por convite + painel do professor (concluída, depois redesenhada)

- **Schema:** `classrooms`, `classroom_members`, `invites` (com RLS — aluno vê apenas os próprios dados; professor vê apenas os alunos da própria turma; + política "professor lê backup dos alunos da turma" na tabela `backup`).
- **cloudSync:** `gerarCodigoConvite`, `criarTurma`, `listarTurmasDoProfessor`, `listarTurmasDoAluno`, `criarConvite`, `entrarNaTurma`, `listarAlunosDaTurma`, `buscarProgressoAluno`.
- **UI:** `ProfessorScreen` (criar turma, gerar convite, ver alunos + progresso), `EntrarTurmaScreen` (código de convite → entrar), MoreScreen sem "soon" para Professor + card "Entrar em turma".
- **Testes:** 1 novo em `cloudSync.test.js` (gerarCodigoConvite: 6 chars, sem ambíguos).
- **Status:** concluída; o modelo de turma foi redesenhado na fatia 2 (ver abaixo).

#### F7B fatia 2 — Vínculo direto, atribuições, feedback e materiais (concluída)

- **Redesign:** sem turma — o aluno vincula-se a um professor por código
  (`professor_students`, `professor_invites`); apenas um professor por aluno.
- **Schema:** `assignments` (rotina atribuída como snapshot, sem prazo),
  `feedback`, `materiais` (por aluno específico ou para todos).
- **cloudSync:** convites, vínculo, atribuição, aceite (cópia editável),
  conclusão manual, feedback e materiais por link/texto.
- **UI:** `ProfessorScreen` e `EntrarTurmaScreen` adaptadas; atribuições em
  "Praticar" com "Aceitar" e "Concluir".
- **Pendente:** anexo de arquivo no envio de materiais (bucket `attachments`).

### 7C — Comunidade (concluída no código; SQL pendente de aplicação no Supabase)

- Feed fechado por professor: posts, comentários e curtidas.
- Moderação apenas do professor (o autor também remove o próprio conteúdo);
  denúncia ficou para depois.
- Notificações in-app com badge e contador; web push best-effort adiado
  (sem HTTPS/VAPID neste uso local).
- Política de privacidade em linguagem simples e exclusão de conta via RPC
  `apagar_minha_conta()`; consentimento de responsável adiado (alunos maiores).
- Tabelas: `posts`, `post_comments`, `post_likes`, `notifications`,
  `push_subscriptions`.

### Critérios de aceite

- Aluno entra com convite e vê apenas os próprios dados.
- Professor vê apenas os alunos vinculados a ele.
- Nenhum dado de menor fica visível fora do vínculo.
- Aluno de um professor não vê o feed de outro professor.
- Post/comentário só é removido pelo autor ou pelo professor da comunidade.
- Notificações in-app chegam ao destinatário correto.
- Usuário consegue ler a privacidade e apagar a própria conta.

### Verificação atual

`npm test` → 453/453; `npm run lint` → 0 erros (avisos pré-existentes);
`npm run build` → ✓. Smoke local: Mais → Comunidade e Privacidade renderizam
sem erros no console. Falta o smoke ponta a ponta com duas contas reais
(professor e aluno) depois de reaplicar `supabase/schema.sql` no Supabase.

#### F7D — Vídeos na comunidade por link (concluída)

- **Decisão:** o aluno publica o vídeo no próprio YouTube/Instagram e cola o
  link; o app guarda **apenas a URL canônica** (`posts.video_url`). Sem upload
  para o Supabase Storage, sem canal da escola no YouTube. Motivo: **cota e
  privacidade** — o plano Free tem 1 GB de storage e 5 GB de egress/mês, e a
  API do YouTube exigiria inserções em público/unlisted/privado (a
  visibilidade fica com o aluno quando o vídeo está no perfil dele).
- **Links aceitos:** YouTube `watch`, `youtu.be`, `shorts`, `embed`, `live`;
  Instagram `/p/`, `/reel/`, `/reels/`. Normalizador puro em
  `src/lib/videoLinks.js`, usado pelo composer e pelo card; `CHECK` no banco
  também valida o formato canônico (a política de INSERT direto continua
  permitindo escrita pelo autor).
- **RPC:** `criar_post(UUID, TEXT, TEXT, TEXT)` com `p_video_url`;
  `cloudSync.criarPost(professorId, content, imageUrl, videoUrl)`. Post só com
  vídeo vira notificação "Compartilhou um vídeo".
- **Player:** YouTube embutido + link "Abrir no YouTube"; Instagram via oEmbed
  oficial com fallback "Abrir no Instagram" (contas privadas, Stories e embeds
  desativados não são embutíveis — não é erro do app). Nada do HTML/metadados
  do oEmbed é persistido: só o estado efêmero do componente, nunca Supabase ou
  `localStorage`.
- **Privacidade:** a tela "Seus dados" explica que o arquivo continua na
  plataforma do aluno, que YouTube/Instagram recebem a visita e podem usar
  cookies próprios, e que o app não guarda o conteúdo devolvido pelo Instagram.
- **Testes:** normalizador, `cloudSync`, `schema.sql`, helper embed/fallback e
  fumaça SSR — sem novas dependências (esbuild já era usado nos testes SSR).
  A fumaça SSR da Privacidade exige no HTML "guarda apenas o link" e
  "YouTube ou Instagram"; vermelho antes do texto, verde depois.

#### Redesenho identidade/escola (fatia de 25/11/2026)

Reorganização de navegação e do Hoje para o aluno ver quem é, onde está a
escola do professor e o que chegou de novo — **sem remover funcionalidade
existente**. Plano e spec:
`docs/superpowers/plans/2026-11-25-redesenho-identidade-escola.md` e
`docs/superpowers/specs/2026-11-25-redesenho-identidade-escola-design.md`.

- **Navegação A + card B (escolhidas entre três opções cada).** A: a aba
  “Escola” substitui o “Mais” na barra principal (Hoje, Praticar, Progresso,
  Biblioteca, Escola), com o badge de não lidas migrado para ela; a antiga
  tela “Mais” fica só no avatar (Configurações, Sobre, Privacidade) e o MIDI
  placeholder saiu — o “Abrir MIDI” real continua na Biblioteca. B: card da
  Escola no “Hoje” com turma, novidades (não lidas + entregas pendentes),
  última publicação/material e entregas pendentes; offline ou sem turma ele
  fica discreto (“Escola disponível na nuvem”), nunca um 0 inventado.
- **Nome privado na nuvem (decisão do João).** `profiles.display_name` não é
  público: só o próprio aluno e o professor dos vínculos leem o nome. O nome
  local continua valendo offline; conectado, o nome da nuvem prevalece; na
  primeira conexão com perfil vazio, o nome local semeia a nuvem (a nuvem
  nunca apaga o nome escolhido). Escrita pela RPC `definir_meu_nome`;
  `saveName(nome, { sincronizar })` grava local primeiro e falha de nuvem só
  mostra toast — o nome local não é desfeito.
- **Sem prazo de entrega (decisão do João).** `assignments` segue sem
  `due_date` e a tela do professor não ganha campo de prazo; o card mostra
  “N entregas pendentes” sem dia da semana.
- **Entregas da fatia:** `navMap`/`SCREEN_TO_TAB` e badge em `escola`;
  `EscolaScreen` (atalhos Aulas, Comunidade, Professor, Entrar em turma) e
  `AulasScreen` com materiais reais; `MoreScreen` sem MIDI/escolas; card do
  Hoje (`resumoEscola` montado em `App.jsx` a partir de
  `montarResumoEscola`); identidade híbrida em `App.jsx`
  (`nomeIdentity`: `nomeEfetivo`, `deveSemearPerfil`, `deveGravarNuvem`).
  **Verificação:** `npm test` 479/479; `npm run lint` 0 erros; `npm run build` ✓.
- **Documentação:** `docs/TELAS.md` (Escola no lugar de Mais, “em breve”
  removido de Comunidade/Professor/MIDI, card do Hoje descrito) e
  `docs/ROTEIRO-TESTE.md` (novo smoke do card e do nome; os 5 passos da F7D
  seguem intactos).

### O que não entra

- Comunidade aberta.
- Chat em tempo real.
- Ranking público.

---

## 12. Fase 8 — Polimento e futuro

**Objetivo:** deixar o app confiável, instalável e preparado para experimentos.

**Prioridade:** P2/P3. **Tamanho:** M.

### Polimento

- PWA e funcionamento offline.
- Acessibilidade: teclado, foco, contraste, movimento reduzido.
- Performance em celular.
- Deploy, domínio e analítica respeitosa.
- CI com testes e lint.
- Rotina de backup e restauração testada.

### Futuro/P3 (experimental, sem prazo)

- OMR: ler partitura de PDF/imagem.
- Reconhecimento de notas por microfone.
- IA generativa para sugerir conteúdo.
- Pagamentos.
- Agenda de aulas.
- App nativo.
- Upload automatizado para YouTube/Drive.

Nada aqui entra sem um spike que prove viabilidade e custo.

---

## 13. Dependências entre fases

| Fase | Precisa de | Por quê |
|---|---|---|
| 2 | Fase 1 | Rotinas, sessões e backup já existem |
| 3 | Fase 2 | Vincular teoria e prática ao repertório |
| 4 | Fases 2 e 3 | Catálogo, peças e regras de teoria |
| 5 | Fases 2 e 3 | Conteúdo e metrônomo avançado |
| 6 | Fase 5 | Reaproveita o motor de notas caindo |
| 7 | Fases 1–6 estáveis | Migrar dados e abrir para a turma |
| 8 | Todas | Polir o que existe |

**Caminho crítico do piloto:** F2-01 → F2-02 → F2-03 → F2-05 → F2-06 → F2-07 → F2-08 → F2-09.

---

## 14. Conteúdo e licenças

### Regras

1. Obra em domínio público pode ser embutida, com fonte e data.
2. Obra protegida entra só como metadado + link.
3. Arquivo pessoal do aluno fica no aparelho e não é distribuído.
4. Arranjo próprio é identificado como arranjo próprio.
5. Vídeo é link, com crédito e fonte.
6. Áudio de backing track precisa ser CC0, domínio público ou gravado por nós.
7. Toda entrada nova atualiza `docs/LICENCAS.md`.

### Formato sugerido para `docs/LICENCAS.md`

| Conteúdo | Tipo | Fonte | Licença | Data de acesso |
|---|---|---|---|---|
| Ode à Alegria | Partitura simplificada | Obra de Beethoven (1824) | Domínio público | 06/11/2026 |
| Yesterday | Metadados + link | Fonte legal indicada pelo aluno | Uso pessoal | 06/11/2026 |
| Levada 1 | Padrão rítmico próprio | Descrição original | Autoral | 06/11/2026 |

### O que nunca fazer

- Copiar partitura de site sem licença.
- Embutir gravação comercial.
- Prometer que o app "ouve" um PDF.
- Distribuir arranjo de música protegida sem licença.

---

## 15. Modelo de dados — resumo das mudanças

| Onde | Campo novo | Obrigatório? | Observação |
|---|---|---|---|
| `AppState` | `pieces` | não (padrão `[]`) | Repertório pessoal |
| `Settings` | `level` | não | Iniciante a avançado |
| `Routine` | `level`, `targetMinutes` | não | Base do gerador |
| `RoutineItem` | `pieceIds`, `levadaId` | não | Vínculo com conteúdo |
| `PracticeSession.items[]` | `pieceIds` | não | Tempo por peça |
| `Piece` | vários | sim, ao criar | Snapshot do catálogo |
| `APP_VERSION` | 2 | sim | Migração automática |

**Regra de ouro:** campo opcional não quebra dados antigos. O app continua
lendo o que já está salvo.

---

## 16. Métricas de sucesso

### Prática

- dias consecutivos de prática;
- minutos por semana e por mês;
- % de rotinas concluídas;
- tempo por peça;
- peças por estágio (aprendendo/polindo/memorizada).

### Conteúdo

- peças com metadados completos;
- levadas com BPM e notação textual;
- exercícios com categoria e orientação;
- licenças registradas.

### Aprendizagem

- acertos no quiz por tema;
- nível no treino de ouvido;
- evolução de BPM em uma levada.

### Qualidade

- testes passando;
- nenhuma rolagem horizontal em 390 px;
- alvos de toque de 44 px;
- backup e restauração funcionando;
- dados antigos abrindo sem erro.

---

## 17. O que não prometer

- Que o app entende partitura em PDF ou imagem.
- Que o app ouve o piano pelo microfone e corrige notas.
- Que a sugestão substitui o professor.
- Que o gerador acerta o nível sem o aluno informar.
- Que Web MIDI funciona no Safari/iOS.
- Que todo conteúdo protegido estará disponível dentro do app.
- Prazos para OMR, IA ou reconhecimento de áudio.

---

## 18. Decisões em aberto

| # | Decisão | Padrão proposto | Quando decidir |
|---|---|---|---|
| 1 | Backup de arquivos anexados | Avisar que o JSON não inclui arquivos e oferecer download individual | F2-04 |
| 2 | Limite de PDF/imagem | 10 MB por arquivo; 50 MB no total | F2-04 |
| 3 | VexFlow ou ABCjs | **Decidido: VexFlow 5** (spike F5-01); `abcjs` não usado → remover de `package.json` | concluída |
| 4 | Tamanho do catálogo inicial | 10 peças e 10 levadas visíveis; 30 levadas em dados | F2-02/F2-06 |
| 5 | Convite do professor | Depois da Fase 6, com o app pessoal estável | Fase 7 |
| 6 | Comunidade e LGPD | Só com consentimento e moderação | Fase 7 |
| 7 | Nível inferido | Não inferir; o aluno escolhe | Fase 4 |
| 8 | Nome, logo e domínio | Manter "12 Notas" e link grátis por enquanto | Fase 8 |

---

## 19. Próximos passos

1. **Fase 2 concluída em 07/11/2026.** Repertório, levadas, anexos e tempo por
   peça estão implementados e testados.
2. **Fase 3 entregue em 09/11/2026.** Backing tracks com baterias CC0, upload
   local, ciclo das quintas, campos harmônicos e quiz estão prontos. O plano
   executado está em
   `docs/superpowers/plans/2026-11-08-fase-3-pratica-e-teoria.md`.
3. **Jogo de teoria entregue em 09/11/2026** como evolução da F3-08: trilha
   por assunto, estrelas, XP, desafio do dia, revisão e cartão no Hoje.
4. **F3-07 (escalas/acordes no teclado) e F3-10 concluídas em 19/11/2026.**
   F3-09 descartada; tap tempo não entra (decisão do dono). (Corrigida a
   contradição com §7.)
5. Repetir o roteiro manual no Samsung, em 390 px, antes de publicar.
6. Registrar o que funcionou e o que travou no `docs/DIARIO.md`.
7. **Remover `abcjs` não usado** e corrigir docs desatualizados.
8. **Próxima grande frente proposta: §20 (apresentável/sem falhas).**

> **Regra de ouro do plano:** cada fase termina com o app funcionando, testado
> no celular e com backup íntegro. Se não terminar assim, a fase não acabou.

---

## 20. PROPOSTA (não aprovada): Fase 8A — Apresentável, sem falhas, sem textos estranhos

> Entrada pelo dono: "agora entramos numa fase de tornar o app apresentável, sem
> falhas, sem textos estranhos (perdidos ao longo do processo de desenvolvimento),
> amigável ao usuário, sem partes que funcionam mais ou menos (como a do MIDI)."
> **Prioridade sobre Fase 4?** (pergunta em aberto). Não iniciar sem aprovação.

**Objetivo:** app demonstrável sem bugs visíveis, sem texto residual/idioma misturado,
sem estados quebrados, sem subsistemas "meio funcionando".

**Subtrilha A — Estabilizar visualização musical + MIDI** (prioridade explícita do dono):

> **Definição de "módulo MIDI" (dono):** tudo que envolve **Pentagrama**, **Partitura completa
> (gerada a partir do MIDI)**, **Notas Caindo**, **Grade**, **Loop** e **Teclado virtual**.
> **Diferente da partitura PDF** (`ScoreViewer`, `pdf.js`, PDF/imagem; Fase 5 separada).
> Arquitetura atual: `.mid`→`midiFile.parseSmf`→`midiToPattern`→**`Pattern`** canônico→
> `patternToStaff`/`patternToGrid`/`patternToFalling`/`patternToEvents` + `patternPlayer`
> transport + `ScoreView`(VexFlow pentagrama) + `FallingNotes` + `PatternGrid` + `PianoKeyboard`
> + `pianoPlayer`(samples)/`pianoSynth`(fallback) + `midiInput`(Web MIDI USB).

**Melhorias necessárias já identificadas pelo dono (5 itens):**
1. **Próxima nota laranja no Pentagrama:** a próxima nota a ser tocada (ou notas na mesma
   posição, acorde) deve ficar **laranja**. *(Código já tenta `highlight=pending` +
   `highlightStep` + `HIGHLIGHT_COLOR #f59e0b`; verificar em qual modo/aba falha.)*
2. **Linha laranja de avanço no Pentagrama com velocidade constante:** não acelerar nem
   desacelerar. *(Causa provável: `currentStep` arredondado + `stepX` inteiro + transição CSS
   fixa 0.16s + passos de duração variável/swing; `progress` fallback; pausa no checkpoint.)*
3. **Modo Esperar + nota caindo chegando ao ponto de ataque NÃO deve emitir som** no piano
   virtual uma vez; é o aluno que toca. *(Causa provável em `patternPlayer.tick()` modo `wait`:
   `tocar()` no evento do checkpoint antes de `pausar()`. `pressMidi`/aluno sempre soa.)*
4. **Teclado virtual largura cresce com a tela, sem teto** (hoje cresce até `max-w-5xl` 1024px;
   `w-full` + `flex-1` + `keyboardGeometry`, `octavesTeclado`). *(Causa provável:
   `main mx-auto max-w-5xl` + `Card`.)* Manter alinhamento com notas caindo.
5. **Som do piano virtual sem "estouro" (clipping).** *(Causa provável: `pianoSynth` parciais
   1+0.35+0.12=1.47×velocity sem teto; `pianoPlayer.scheduleSample` gain=velocity; sem master
   gain/limiter/`DynamicsCompressor`; `VELOCIDADE_ALUNO=0.8`, `DEFAULT_VELOCITY=0.8`, `note.vel`,
   acordes/notas sobrepostas.)*

- **Geração de pentagrama:** acidentes/armadura, clave, compasso, ligaduras, divisão de mãos,
  notas sem altura, legibilidade 390px, zoom; testes de render. 
- **Notas caindo:** sincronização BPM/metrônomo/áudio, latência, loop, mãos, pitchless, `PLAYHEAD`.
- **Grade:** `PatternGrid`. **Loop:** `patternPlayer`. 
- **MIDI USB** `midiInput`; aviso de suporte. **MIDI→Pattern** quantização + relatório.
- **Decisão pendente:** consertar vs. reescrever; remover qualquer estado "meio funcionando";
  **`systematic-debugging`** + **reprodução real** + **teste antes/depois** (`test-driven-development`).
- F6-05 partitura sincronizada / correção tempo real / OMR **não** entram.

**Subtrilha B — Textos e UX:** varrer strings (pt-BR consistente; sem "em breve" sobrando;
sem placeholder/debug/TODO; sem texto perdido de desenvolvimento); `docs`/`AGENTS` reais;
estados vazios/erro/loading; mensagens claras. ⚠ `ChatScreen`, `SoonScreen`, `MoreScreen`
"em breve", `react(set-state-in-effect)`, `abcjs` não usado. 

**Subtrilha C — Qualidade & acabamento:** acessibilidade (teclado/foco/contraste/movimento
reduzido/44px); responsivo 390/768/desktop; `npm run lint` 0 erros; `npm test` verde;
`npm run build`; **CI**; smoke manual **Android + iOS + 2 contas Supabase**; PWA/offline;
deploy. 

**Subtrilha D — Pendências Fase 7** (operacional): aplicar `supabase/schema.sql`, smoke 2
contas, bucket `attachments`, push, denúncia, consentimento/LGPD, `ChatScreen`. 

**Fase 4 (rotinas inteligentes) e Fase 8 original** entram **depois** da apresentável,
a confirmar com o dono.
