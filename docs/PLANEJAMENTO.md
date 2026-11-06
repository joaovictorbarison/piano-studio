# 12 Notas — Piano Studio
## Mapa Geral do Produto (documento vivo)

> **Status:** revisão 3 — decisões iniciais em 03/11/2026; roadmap detalhado
> atualizado em 06/11/2026 (ver `docs/PLANO-DESENVOLVIMENTO.md`).
> **Objetivo deste documento:** planejar o app inteiro antes de programar, para evitar retrabalho.
> **Como ler as prioridades:**
> - **P0 (essencial):** sem isso o app não cumpre o propósito.
> - **P1 (importante):** alto valor, vem logo depois do P0.
> - **P2 (desejável):** comunidade, conteúdo e polimento.
> - **P3 (futuro):** ideias para não esquecer, mas fora do escopo agora.

---

## 0. Decisões já tomadas

| Data | Decisão |
|---|---|
| 03/11/2026 | **Público inicial: apenas o João.** O app nasce como ferramenta pessoal de estudo. |
| 03/11/2026 | **Segundo objetivo: aprender a usar IA de forma avançada** durante o desenvolvimento. |
| 03/11/2026 | **Comunidade: fechada para a turma**, implementada só depois. |
| 03/11/2026 | **Vídeos: começar com links** (YouTube/Drive). Upload dentro do app é desejável, mas será resolvido depois. |
| 03/11/2026 | **Mobile-first:** celular e tablet são prioridade; desktop também deve funcionar. |
| 03/11/2026 | **Podem existir alunos menores de idade** no futuro → privacidade e LGPD entram no projeto desde o design. |
| 03/11/2026 | **Professor Wilson ainda não foi convidado**; o módulo de professor é futuro. |
| 03/11/2026 | **Partituras:** PDF/imagem bastam no início. MusicXML/partitura interativa fica para P3. |
| 03/11/2026 | **Backing tracks:** não há arquivos ainda. O app terá uma biblioteca inicial de loops livres + upload de faixas pelo usuário. |
| 03/11/2026 | **MIDI:** fica para fase futura, com tela “em breve”. No futuro: teclado USB e reconhecimento por microfone. |
| 03/11/2026 | **Vídeo:** o usuário escolhe entre colar link ou enviar arquivo (upload para o Google Drive). Link primeiro; upload depois. |
| 03/11/2026 | **Backup:** exportar/importar arquivo no P0; nuvem só na Fase 7 (antes chamada Fase 5). |
| 04/11/2026 | **Rotinas inteligentes (registrado, não implementado):** exercícios virão de um catálogo selecionável (além de texto livre); depois, geração de rotina por tempo/nível e sugestão de exercícios a partir da tonalidade da música. Detalhes em `docs/IDEIAS-FUTURO.md`. |
| 06/11/2026 | **Prioridade do próximo ciclo: repertório e levadas.** O piloto terá "Ode à Alegria" (domínio público, partitura embutida) e "Yesterday" (metadados + link legal + arquivo pessoal), 3 levadas e 5 exercícios. Detalhes em `docs/PLANO-DESENVOLVIMENTO.md`. |
| 06/11/2026 | **Conteúdo protegido não é embutido.** Partitura ou áudio de obra com direitos entra só por link ou arquivo pessoal do aluno; arranjos próprios e domínio público podem ser embutidos. |

## 1. Visão em uma frase

Um **estúdio pessoal de piano** que reúne, em um só lugar: planejamento e registro da prática, partituras, backing tracks com metrônomo, teoria musical e aprendizado guiado por MIDI — e que, no futuro, vira uma plataforma fechada para a turma do professor.

## 2. Problemas que resolve (o “porquê”)

**Para o João (hoje):**
- não registrar/lembrar o que praticou na semana e no mês;
- não ter um lugar único para guardar as partituras das músicas em estudo e das que já sabe tocar;
- não ter uma rotina guiada de treino;
- aprender teoria musical de forma dispersa;
- praticar com backing tracks/bateria sem um lugar integrado;
- aprender músicas novas sem uma ferramenta visual estilo Synthesia;
- (futuro) compartilhar progresso e receber conteúdo do professor.

**Para a turma (futuro):**
- o professor não enxerga a prática semanal dos alunos;
- a turma não tem um espaço privado para trocar ideias e se motivar;
- materiais e aulas ficam espalhados em links e grupos.

## 3. Objetivos e métricas

**Objetivo 1 — produto:** transformar a prática diária em um hábito visível, organizado e mensurável.

**Objetivo 2 — aprendizagem:** usar o desenvolvimento do app como laboratório para aprender IA de forma avançada (planejamento, código, revisão, testes, automação).

**Métricas pessoais:**
- dias consecutivos de prática (ofensiva);
- minutos por semana/mês;
- % de rotinas concluídas;
- músicas no repertório por estágio (aprendendo / polindo / memorizada);
- teoria: tópicos estudados/quiz acertados.

**Métricas futuras (turma):**
- % de alunos com 3+ sessões/semana;
- adesão às rotinas atribuídas;
- posts/comentários por semana;
- retenção de alunos.

## 4. Personas

### 4.1 João — aluno-fundador (público atual)
- Quer praticar melhor e registrar tudo.
- Quer partituras, backing tracks e MIDI no mesmo lugar.
- Quer aprender teoria sem depender de vários sites.
- Vai usar principalmente celular/tablet ao lado do piano.
- Está aprendendo a programar com IA.

### 4.2 Professor Wilson (futuro)
- Ainda não foi convidado; provavelmente contribuirá com ideias.
- Quer atribuir rotinas, ver progresso, dar feedback e publicar aulas.

### 4.3 Alunos da turma (futuro)
- Possivelmente menores de idade.
- Precisam de comunidade fechada, privacidade e consentimento dos responsáveis.

### 4.4 Administrador (futuro, se o app crescer)
- Gerencia turmas, permissões, privacidade e custos.

## 5. Jornadas principais

### 5.1 Prática diária
1. Abre o app e vê o resumo (ofensiva, minutos, rotina do dia).
2. Escolhe uma rotina (ou prática livre).
3. Pratica com cronômetro e metrônomo, exercício por exercício.
4. Registra minutos, exercícios concluídos e uma anotação.
5. Vê o progresso atualizado.

### 5.2 Repertório e partituras
1. Adiciona uma música ao repertório.
2. Anexa a partitura (PDF/imagem) ou link.
3. Marca o estágio: aprendendo / polindo / memorizada.
4. Abre a partitura durante o treino.

### 5.3 Backing tracks
1. Escolhe uma faixa (base de bateria, playback, metrônomo).
2. Define BPM e compasso.
3. Toca junto, com metrônomo embutido.
4. (Futuro) sobe novas faixas pelo app.

### 5.4 Aprendizado MIDI (estilo Synthesia)
1. Abre um arquivo `.mid`.
2. Vê as notas caindo sobre um teclado virtual.
3. Escolhe mãos separadas, velocidade e loop de trecho.
4. (Futuro) conecta um teclado MIDI via USB e recebe feedback.

### 5.5 Teoria
1. Escolhe uma tonalidade no ciclo das quintas.
2. Vê campo harmônico, escalas e acordes.
3. Faz um quiz curto.

### 5.6 Professor (futuro)
1. Vê alunos e prática da semana.
2. Atribui rotina com prazo.
3. Lê anotações e deixa feedback.
4. Publica aula/material exclusivo.

### 5.7 Comunidade (futuro)
1. Aluno publica texto + vídeo.
2. Colegas curtem e comentam.
3. Professor fixa avisos e modera.

## 6. Mapa de módulos

### 6.1 Prática (coração do app)
| Função | Prioridade | Observações |
|---|---|---|
| Rotinas (criar, editar, duplicar, arquivar) | P0 | Título, itens, duração |
| Cronômetro por exercício | P0 | Já existe visualmente; falta salvar |
| Registro de sessão | P0 | Data, minutos, rotina, notas |
| Anotações da sessão | P0 | O que funcionou/travou |
| Metrônomo | P0 | BPM, compasso, som |
| Checklist de exercícios | P0 | Dentro da sessão |
| Prática livre (sem rotina) | P1 | Timer simples |
| Metas semanais/mensais | P1 | Ex.: 5 dias, 150 min |
| Pausa/descanso | P1 | |
| Histórico com filtros | P1 | |

### 6.2 Progresso
| Função | Prioridade | Observações |
|---|---|---|
| Painel com ofensiva, horas, sessões | P0 | Dados reais |
| Gráfico semanal | P0 | Derivado das sessões |
| Calendário/heatmap de prática | P1 | Estilo GitHub |
| Comparação com metas | P1 | |
| Relatório semanal/mensal | P2 | |
| Exportar CSV/PDF | P2 | |

### 6.3 Teoria
| Função | Prioridade | Observações |
|---|---|---|
| Ciclo das quintas (12 tonalidades) | P0 | Hoje só 3 campos |
| Campo harmônico maior | P0 | |
| Campo harmônico menor | P1 | |
| Escalas maiores/menores | P1 | Visual no teclado |
| Formação de acordes | P1 | Tríades e sétimas |
| Quiz de teoria | P2 | |
| Dicionário de termos | P2 | |

### 6.4 Partituras (novo)
| Função | Prioridade | Observações |
|---|---|---|
| Biblioteca de músicas/repertório | P1 | Título, compositor, estágio |
| Anexar partitura (PDF/imagem) | P1 | No início, arquivo local ou link |
| Visualizar partitura no app | P1 | Leitor de PDF/imagem |
| Marcar página/trecho de estudo | P2 | |
| Partitura interativa (MusicXML) | P3 | Muito mais complexo que PDF |
| Backup/exportação | P1 | |

**O que mais pode existir em partituras (evolução futura):**
- **MusicXML** — partitura “viva” (dá para transpor, mudar instrumento, tocar junto);
- **partitura sincronizada com MIDI** — o cursor acompanha a música (base do estilo Synthesia);
- **anotações** — dedilhado, marcações, caneta/highlight;
- **modo de leitura** — tela cheia, fundo escuro, meia página, virar página;
- **transposição** — mudar o tom sem mudar a partitura;
- **metrônomo e loop por trecho** — estudar um compasso específico;
- **biblioteca rica** — compositor, tonalidade, BPM, nível, tags, versões;
- **setlist** — lista de músicas para uma apresentação;
- **OCR musical** — converter foto em partitura editável (muito complexo);
- **virada de página por pedal Bluetooth** — acessório físico;
- **partituras públicas/domínio público** — sugestões legais dentro do app.

> **Direitos autorais:** partituras de músicas protegidas não devem ser publicadas na comunidade. Para uso pessoal é uma coisa; para distribuir, é outra.

### 6.5 Backing tracks e bateria (novo)
| Função | Prioridade | Observações |
|---|---|---|
| Player de áudio | P1 | MP3/WAV |
| Metrônomo embutido/sincronizado | P1 | BPM informado pelo usuário |
| Biblioteca de faixas | P1 | Pastas/tags |
| Upload de faixas pelo app | P1 | Arquivo local primeiro |
| Loop de trecho | P2 | |
| Controle de velocidade sem mudar tom | P2 | Complexo (time-stretch) |
| Base de bateria gerada | P3 | Síntese/sequenciador |
| Compartilhar faixas na turma | P3 | Direitos autorais |

**Biblioteca inicial e direitos autorais:**
- **Não podemos baixar backing tracks comerciais** (versões de músicas famosas) e redistribuí-las no app: isso viola direitos autorais.
- Caminho legal e gratuito:
  1. **loops CC0/domínio público** (ex.: Freesound com filtro CC0, Musopen para clássicos, Internet Archive para gravações antigas);
  2. **faixas royalty-free** com licença que permita uso no app (guardar o comprovante/licença);
  3. **faixas geradas pelo próprio app** (padrões simples de bateria/metrônomo sintetizados — sem copyright);
  4. **uploads do usuário** (suas próprias gravações ou faixas que você tem direito de usar).
- Toda faixa da biblioteca deve ter: título, BPM, compasso, tonalidade (se houver), licença e fonte. Criar um arquivo `docs/LICENCAS.md` com os créditos.

> **Custo:** áudio ocupa espaço. No início, armazenar no dispositivo (IndexedDB) e não na nuvem.

### 6.6 Aprendizado MIDI estilo Synthesia (novo)
| Função | Prioridade | Observações |
|---|---|---|
| Ler arquivo `.mid` | P2 | Biblioteca JavaScript consegue |
| Teclado virtual + notas caindo | P2 | Canvas/WebGL |
| Play/pause/velocidade/loop | P2 | Motor de tempo |
| Mãos separadas | P2 | |
| Som de piano | P2 | Amostras leves (SoundFont) |
| Conectar teclado MIDI USB | P3 | Web MIDI; limitações no iOS |
| Feedback de acertos/erros | P3 | Muito complexo |
| Partitura sincronizada | P3 | MusicXML + MIDI |

> **Expectativa realista:** um “Synthesia completo” é um projeto grande. A primeira versão deve ser um **player visual de MIDI**, não um tutor com correção em tempo real.

**Sobre reconhecer notas pelo microfone:** é um problema de **transcrição musical automática** (o app precisa separar várias notas tocadas ao mesmo tempo, com ruído da sala, pedal e harmônicos). É pesquisa de ponta; mesmo apps comerciais erram. Fica como **P3/experimento**, sem promessa de prazo. O teclado MIDI USB é bem mais confiável — mas também fica para depois.

### 6.7 Aulas e conteúdo
| Função | Prioridade | Observações |
|---|---|---|
| Biblioteca de vídeos (YouTube embed) | P1 | |
| Links do Google Drive | P1 | Para vídeos pessoais |
| Upload dentro do app | P2 | Requer integração/armazenamento |
| Busca e categorias | P1 | |
| Aulas exclusivas do professor | P2 | Só na fase da turma |
| Materiais em PDF | P2 | Direitos autorais |

### 6.8 Comunidade (futuro)
| Função | Prioridade | Observações |
|---|---|---|
| Feed de posts | P2 | |
| Curtidas/comentários | P2 | |
| Fixar post (professor) | P2 | |
| Moderação/denúncia | P2 | Obrigatório com menores |
| Privacidade: só turma | P2 | Fechada por padrão |
| Notificações | P2 | |

### 6.9 Conta, professor e administração
| Função | Prioridade | Observações |
|---|---|---|
| Perfil local (nome) | P0 | Sem login no início |
| Login (magic link) | P1 | Fase nuvem |
| Papéis aluno/professor | P1 | |
| Turma por convite | P1 | |
| Professor vê progresso | P1 | |
| Atribuir rotinas | P1 | |
| Feedback | P1 | |
| LGPD/consentimento | P1 | Antes de abrir para menores |
| Backup/exportação | P1 | |
| PWA/offline | P2 | |
| Analítica | P2 | |

## 7. O que o protótipo tem × o que falta

**Já tem (visual):** login fictício, painel do aluno, rotinas com timer, ciclo das quintas, feed da comunidade, aba de aulas vazia, painel do professor mínimo.

**Falta para o app pessoal:**
- persistência real (hoje tudo é exemplo fixo);
- dashboard e gráfico calculados;
- cadastro/edição de rotinas;
- metrônomo;
- biblioteca de partituras;
- player de backing tracks com metrônomo;
- player MIDI visual;
- busca de aulas;
- backup/exportação;
- deploy/PWA.

**Falta para a turma (depois):**
- autenticação e permissões;
- banco compartilhado;
- módulo do professor;
- comunidade fechada e moderação;
- consentimento/LGPD para menores.

## 8. Modelo de dados (as “planilhas” do app)

> **Conceito:** banco de dados = conjunto de tabelas (planilhas) relacionadas. Cada linha tem um **ID** (identificador único); para ligar uma tabela a outra, usamos o ID como **chave estrangeira**.

| Tabela | O que guarda | Campos principais |
|---|---|---|
| `profiles` | pessoas | id, nome, papel, avatar, professor_id |
| `routines` | rotinas | id, dono_id, título, descrição, minutos, visibilidade, nível, tempo_alvo |
| `routine_items` | exercícios | id, rotina_id, ordem, nome, duração, tipo, exercício_id, categoria, músicas |
| `exercises` | catálogo de exercícios | id, nome, categoria, duração_sugerida, orientação, origem (oficial/usuario), nível |
| `practice_sessions` | sessões | id, aluno_id, rotina_id, início, fim, segundos, notas |
| `session_items` | detalhe | id, sessão_id, item_id, segundos, concluído |
| `pieces` | repertório | id, aluno_id, título, compositor, estágio, partitura_id |
| `goals` | metas | id, aluno_id, título, alvo, período, status |
| `assignments` | rotinas atribuídas | id, professor_id, aluno_id, rotina_id, prazo, status |
| `feedback` | feedback do professor | id, professor_id, aluno_id, sessão_id, texto |
| `sheet_music` | partituras | id, aluno_id, título, arquivo_url, tipo (pdf/imagem), páginas |
| `backing_tracks` | faixas | id, aluno_id, título, arquivo_url, bpm, compasso, tonalidade |
| `midi_songs` | músicas MIDI | id, aluno_id, título, arquivo_url, duração, faixas |
| `lessons` | aulas | id, título, descrição, vídeo_url, categoria, nível, professor_id |
| `posts` | comunidade | id, autor_id, texto, vídeo_url, fixado, visibilidade |
| `comments` | comentários | id, post_id, autor_id, texto |
| `likes` | curtidas | post_id, usuário_id |
| `consents` | consentimentos LGPD | id, responsável_id, aluno_id, data, versão_termo |
| `notifications` | avisos | id, usuário_id, tipo, lido_em |

> No início (app pessoal), muitas dessas tabelas vivem no próprio navegador (IndexedDB). Na fase da turma, migram para o Supabase.

## 9. Arquitetura e conexões

**Fase pessoal (P0/P1, custo R$ 0):**
```
[Navegador]
  └─ App React
       ├─ localStorage  → preferências e dados pequenos
       ├─ IndexedDB     → partituras, áudios, MIDI (arquivos maiores)
       └─ Web Audio API → metrônomo, playback, síntese
```

> **localStorage** = caderninho pequeno do navegador (poucos MB).
> **IndexedDB** = banco de dados maior do navegador, para arquivos.
> **Web Audio API** = recurso nativo do navegador para gerar/processar som.

**Fase turma (P1/P2):**
```
[Navegador do aluno/professor]
        │ HTTPS
        ▼
[Vercel] ── hospeda o site
        │
        ▼
[Supabase] ── login + banco + arquivos
        │
        ├─ [YouTube/Drive] ── vídeos por link
        └─ [Storage] ── arquivos enviados (com limite)
```

**Peças, para leigo:**
- **Frontend (React):** parte visível no navegador.
- **Backend (Supabase):** “cérebro” na nuvem; guarda dados e aplica permissões.
- **Hospedagem (Vercel):** publica o site.
- **Postgres:** banco de dados relacional dentro do Supabase.
- **RLS (Row Level Security):** regras por linha; ex.: aluno só vê as próprias sessões.
- **OAuth:** “entrar com Google” e autorizar o app a agir em seu nome (ex.: enviar vídeo ao Drive).
- **API:** “balcão de atendimento” de outro serviço; você pede, ele responde (com limites/cotas).

## 10. Integrações, custos e limites

| Serviço | Para quê | Custo inicial | Limitação importante |
|---|---|---|---|
| GitHub | código na nuvem | Grátis | — |
| Vercel | publicar o site | Grátis (hobby) | Uso pessoal |
| Supabase | login + banco + arquivos | Grátis até certo uso | Storage/banda limitados |
| YouTube | vídeos | Grátis (embed) | Upload via API tem cota e regras |
| Google Drive | vídeos pessoais | 15 GB grátis | Compartilhamento/embed |
| Web Audio/MIDI | som e teclado | Grátis | Web MIDI não funciona em todo navegador |
| Domínio | endereço próprio | ~R$ 40–60/ano | Opcional |

**Vídeo: o ponto mais delicado do “tudo grátis”.**
- **Link é barato e simples.** Bom para começar.
- **Upload dentro do app** é possível, mas exige:
  - **YouTube:** OAuth + cota diária de upload + app verificado para vídeos públicos;
  - **Drive:** OAuth + espaço da sua conta;
  - **Supabase Storage:** simples, mas storage/banda gratuitos acabam rápido com vídeo.
- **Recomendação:** começar com link + player embutido; depois criar uma tela única de “adicionar vídeo” que aceita link ou arquivo e, nos bastidores, envia para o Drive. Não prometer upload nativo no YouTube na primeira versão.

**Áudio/partituras:** arquivos grandes. No app pessoal, guardar no dispositivo (IndexedDB) evita custo. Na turma, definir limite por aluno.

**Direitos autorais:** backing tracks, partituras e vídeos de músicas protegidas não podem ser redistribuídos sem licença. Para a comunidade, usar conteúdo próprio, domínio público ou links oficiais.

**Onde buscar áudio livre (com verificação de licença):**
- **Freesound** — samples/loops; filtrar por **CC0** para uso sem restrições;
- **Musopen** — gravações clássicas em domínio público;
- **Internet Archive** — acervo histórico, checar licença item por item;
- **YouTube Audio Library** — faixas para vídeos; ler os termos antes de usar dentro de um app;
- **ccMixter / Free Music Archive** — licenças Creative Commons; exigem crédito em alguns casos.
- **Sempre** guardar link, autor, licença e data de acesso em `docs/LICENCAS.md`.

## 11. Privacidade, LGPD e menores

> **LGPD** = Lei Geral de Proteção de Dados: regras sobre coletar, guardar, usar e excluir dados pessoais no Brasil.

Se houver alunos menores:
- comunidade **fechada por convite**, nunca pública;
- **consentimento dos responsáveis** registrado (tabela `consents`);
- coletar o mínimo (nome, e-mail, progresso) — nada sensível;
- não expor ranking público nem perfil aberto;
- moderação e canal de denúncia;
- direito de exportar e excluir dados;
- política de privacidade em linguagem simples;
- cuidado com vídeos de menores: visibilidade restrita e autorização.

**Decisão de design:** mesmo no app pessoal, já modelar `consents` e visibilidade privada, para não ter que refazer tudo.

## 12. Roadmap

O roadmap detalhado, com fases, etapas, dependências, critérios de aceite e
decisões em aberto, vive em **`docs/PLANO-DESENVOLVIMENTO.md`**.

Resumo das fases:

| Fase | Nome | Prioridade | Situação |
|---|---|---|---|
| 1 | Núcleo pessoal | P0 | **concluída** |
| 2 | Repertório e levadas | P1 | próxima |
| 3 | Prática e teoria | P1/P2 | planejada |
| 4 | Rotinas inteligentes | P1/P2 | planejada |
| 5 | Visualização musical | P2 | planejada |
| 6 | MIDI e Synthesia | P2 | planejada |
| 7 | Nuvem, professor e comunidade | P1/P2 (turma) | planejada |
| 8 | Polimento e futuro | P2/P3 | planejada |

> **Por que mudou:** o roadmap antigo tratava "biblioteca pessoal", "teoria" e
> "MIDI" como blocos isolados. O novo plano coloca **repertório e levadas**
> primeiro, porque é o que conecta a prática diária à música que o João quer
> tocar. Teoria e rotinas inteligentes vêm depois, apoiadas nesse conteúdo.
>
> **Regra:** cada fase termina com o app funcionando, testado no celular e com
> backup íntegro. Se não terminar assim, a fase não acabou.

## 13. Tamanho relativo de cada módulo

> Não é prazo; é noção de esforço para planejar.

| Módulo | Tamanho | Por quê |
|---|---|---|
| Núcleo de prática + progresso | Médio | Estado, datas, gráficos |
| Partituras (PDF/imagem) | Médio | Arquivos + leitor |
| Backing tracks + metrônomo | Médio/Grande | Áudio, BPM, sincronização |
| Teoria completa | Médio | Lógica musical |
| MIDI estilo Synthesia | Grande | Parsing, animação, tempo, áudio |
| Nuvem/contas | Grande | Auth, banco, RLS, migração |
| Professor | Grande | Permissões + fluxos |
| Comunidade com menores | Grande | Moderação + LGPD |
| Vídeo upload “dentro do app” | Grande | OAuth, cotas, storage |

## 14. Backlog inicial (épicos)

> Os épicos continuam válidos como mapa de alto nível. A execução detalhada
> está em `docs/PLANO-DESENVOLVIMENTO.md` (fases e etapas) e em
> `docs/BACKLOG.md` (tarefas executáveis).

- **EP-01 Fundação:** Git, organização, deploy, padrões. *(concluído na Fase 1)*
- **EP-02 Prática:** rotinas, timer, sessões, metrônomo, notas. *(concluído)*
- **EP-03 Progresso:** dashboard, ofensiva, gráficos, metas. *(concluído)*
- **EP-04 Repertório:** catálogo de peças, meu repertório, anexos locais, tempo por peça. *(Fase 2)*
- **EP-05 Levadas:** catálogo de padrões, prática com BPM e repetições. *(Fase 2)*
- **EP-06 Prática avançada:** metrônomo avançado, backing tracks, áudio local. *(Fase 3)*
- **EP-07 Teoria:** ciclo, campos, escalas, quiz, treino de ouvido. *(Fase 3)*
- **EP-08 Rotinas inteligentes:** meus exercícios, nível, gerador e sugestão por tom. *(Fase 4)*
- **EP-09 Visualização:** partitura, notas caindo, vídeos. *(Fase 5)*
- **EP-10 MIDI:** parser, player visual, loop/mãos. *(Fase 6)*
- **EP-11 Conta/nuvem:** auth, banco, sync. *(Fase 7)*
- **EP-12 Professor:** alunos, atribuições, feedback, aulas. *(Fase 7)*
- **EP-13 Comunidade:** feed, interações, moderação, LGPD. *(Fase 7)*
- **EP-14 Qualidade:** backup, offline, PWA, acessibilidade, testes. *(contínuo + Fase 8)*

## 15. Decisões pendentes

**Já decididas:**

- partituras PDF/imagem (P1) e anexos locais no aparelho;
- backing tracks com biblioteca livre + upload (Fase 3);
- MIDI futuro (Fase 6), com tela "em breve" até lá;
- vídeo por link (sem upload nativo nesta fase);
- backup manual no P0 e nuvem na Fase 7;
- prioridade do próximo ciclo: **repertório e levadas**;
- conteúdo protegido não é embutido (só metadados, link ou arquivo pessoal).

Ainda precisamos definir (detalhes em `docs/PLANO-DESENVOLVIMENTO.md`, seção 18):

1. **Backup de anexos:** o JSON avisa que não inclui arquivos e oferece download individual? *(Sugiro que sim.)*
2. **Limite de PDF/imagem:** 10 MB por arquivo e 50 MB no total? *(Sugiro esses valores.)*
3. **Partitura renderizada:** VexFlow ou ABCjs? *(Decidir com um spike na F5-01, não no chute.)*
4. **Tamanho do catálogo inicial:** 10 peças e 10 levadas visíveis, com 30 levadas em dados? *(Sugiro esse recorte.)*
5. **Professor:** convidar depois da Fase 6, com o app pessoal estável? *(Sugiro que sim.)*
6. **Comunidade e LGPD:** só com consentimento de responsáveis e moderação? *(Sugiro que sim.)*
7. **Nível:** o aluno escolhe, sem inferência automática? *(Sugiro que sim.)*
8. **Identidade:** "12 Notas" continua como nome e o link grátis como endereço por enquanto? *(Sugiro que sim.)*

## 16. O que NÃO fazer agora

- Upload nativo de vídeo no YouTube (cotas/OAuth).
- Streaming de vídeo próprio (custo alto).
- Partitura interativa MusicXML.
- Tutor MIDI com correção em tempo real.
- Comunidade aberta.
- Chat em tempo real.
- App nativo.
- IA generativa dentro do app.
- Pagamentos.
- Gamificação complexa.

## 17. Trilha de aprendizagem de IA (objetivo 2)

**Princípio:** a IA escreve, mas você **entende, testa e decide**. O objetivo não é terceirizar o app; é aprender o processo.

**Ritual por tarefa:**
1. **Planejar:** pedir opções e trade-offs antes de código.
2. **Implementar:** pedir a menor mudança possível.
3. **Revisar:** usar a aba Diff e pedir explicação linha a linha.
4. **Testar:** pedir um roteiro de teste manual e/ou testes automatizados.
5. **Registrar:** commit com mensagem clara.
6. **Explicar:** pedir um resumo do que mudou e por quê.

**Níveis:**
- **Nível 1:** pedir código e explicações; usar `/models`; commits.
- **Nível 2:** escrever prompts com contexto; pedir revisão de código; usar `AGENTS.md`.
- **Nível 3:** usar comandos personalizados, skills e MCP; automatizar testes/deploy.
- **Nível 4:** usar subagentes, revisão automatizada e integração contínua.

**Artefatos de aprendizagem:**
- `docs/PLANEJAMENTO.md` (este documento);
- `docs/DIARIO.md` (o que aprendeu a cada sessão);
- `AGENTS.md` (regras do projeto para a IA);
- commits pequenos e descritivos.

## 18. Próximos passos

1. **Aprovar `docs/PLANO-DESENVOLVIMENTO.md`.** Sem aprovação, a Fase 2 não começa.
2. Transformar a Fase 2 em tarefas executáveis no `docs/BACKLOG.md` (`F2-01` a `F2-09`).
3. Começar por **F2-01** (modelo de peças e levadas + migração + testes).
4. Criar o piloto de conteúdo (**F2-08**) em paralelo à interface: "Ode à Alegria", "Yesterday", 3 levadas e 5 exercícios.
5. Testar no celular, em 390 px, com o PDF pessoal de "Yesterday".
6. Registrar o que funcionou e o que travou no `docs/DIARIO.md`.

> A Fase 1 (núcleo pessoal) está concluída e commitada. O foco agora é
> **repertório e levadas**, não mais a fundação do app.
