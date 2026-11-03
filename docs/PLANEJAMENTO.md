# 12 Notas — Piano Studio
## Mapa Geral do Produto (documento vivo)

> **Status:** rascunho para discussão — nada aqui é definitivo.
> **Objetivo deste documento:** planejar o app inteiro antes de programar, para evitar retrabalho.
> **Como ler as prioridades:**
> - **P0 (essencial):** sem isso o app não cumpre o propósito.
> - **P1 (importante):** faz parte da plataforma da turma, mas vem depois do P0.
> - **P2 (desejável):** conteúdo, comunidade e polimento.
> - **P3 (futuro):** ideias para não esquecer, mas fora do escopo agora.

---

## 1. Visão em uma frase

Um caderno de prática de piano que **planeja o treino, cronometra a prática, registra o progresso e conecta aluno e professor** — começando como app pessoal e evoluindo para uma plataforma de turma.

## 2. Problema que resolve

Quem estuda piano precisa de constância, mas:

- não sabe **o que** praticar em cada dia;
- perde a noção de **quanto** e **como** praticou;
- esquece dúvidas e conquistas entre uma aula e outra;
- o professor não enxerga a prática da semana;
- a turma não tem um lugar para compartilhar progresso e se motivar.

## 3. Objetivo e métricas de sucesso

**Objetivo de produto:** transformar a prática diária em um hábito visível e compartilhável.

**Métricas (como saber se está funcionando):**
- dias consecutivos de prática (ofensiva);
- minutos praticados por semana;
- % de rotinas concluídas;
- frequência de registro de sessões;
- (fase turma) % de alunos com pelo menos 3 sessões/semana;
- (fase comunidade) posts e comentários por semana.

## 4. Personas (quem usa o app)

### 4.1 Aluno
- Quer saber o que praticar hoje.
- Quer registrar o treino sem burocracia.
- Quer ver evolução e se sentir motivado.
- Quer tirar dúvidas e compartilhar conquistas.

### 4.2 Professor
- Quer atribuir rotinas e acompanhar a prática.
- Quer dar feedback sem precisar perguntar.
- Quer compartilhar materiais e vídeos.
- Quer moderar a comunidade da turma.

### 4.3 Administrador (futuro)
- Gerencia alunos, professores, turmas e permissões.
- Cuida de privacidade, backups e cobrança (se houver).

> **Decisão pendente:** o app é para uso pessoal do João, para a turma do Prof. Wilson, ou aberto ao público? Isso muda a prioridade de quase tudo.

## 5. Jornadas principais (o caminho do usuário)

### Jornada do aluno — prática diária
1. Abre o app e vê o resumo (ofensiva, minutos, próxima rotina).
2. Escolhe uma rotina (ou o professor já atribuiu uma).
3. Pratica exercício por exercício com cronômetro e metrônomo.
4. Ao concluir, registra uma anotação (“o trecho X ainda trava em 90 BPM”).
5. Vê o progresso atualizado no painel.
6. Opcionalmente, publica a conquista na comunidade.

### Jornada do aluno — teoria
1. Abre a sala de referência.
2. Escolhe uma tonalidade no ciclo das quintas.
3. Vê o campo harmônico, escalas e acordes.
4. (P2) Faz um quiz curto para fixar.

### Jornada do professor
1. Entra e vê a lista de alunos e a prática da semana.
2. Cria/edita uma rotina e atribui a um aluno ou à turma.
3. Lê as anotações das sessões e deixa um feedback.
4. Publica um vídeo/material na biblioteca.
5. Modera posts da comunidade.

### Jornada da comunidade (P2)
1. Aluno publica texto + link de vídeo.
2. Colegas curtem e comentam.
3. Professor fixa um aviso importante.
4. Conteúdo inadequado pode ser removido.

## 6. Mapa de módulos e funcionalidades

### 6.1 Conta e acesso
| Função | Prioridade | Observações |
|---|---|---|
| Perfil simples (nome, avatar, papel) | P1 | No P0 pode ser só “seu nome” local |
| Login com e-mail (magic link) | P1 | Supabase Auth; sem senha para simplificar |
| Papéis: aluno / professor | P1 | Controle de permissões |
| Turma / convite por código | P1 | Professor gera código, aluno entra |
| Exclusão de conta e exportação de dados | P1 | LGPD |

### 6.2 Prática (o coração do app)
| Função | Prioridade | Observações |
|---|---|---|
| Rotinas (título, itens, duração) | P0 | Criar, editar, duplicar, arquivar |
| Cronômetro por exercício | P0 | Já existe no protótipo; falta salvar |
| Registro de sessão (data, minutos, rotina) | P0 | Persistir de verdade |
| Anotações da sessão | P0 | “O que funcionou / o que travou” |
| Metrônomo (BPM, compasso, som) | P0 | Web Audio API; sem custo |
| Checklist de exercícios concluídos | P0 | Dentro da sessão |
| Pausa / descanso | P1 | Evitar lesões e fadiga |
| Metas semanais/mensais | P1 | Ex.: 5 dias, 150 min |
| Histórico de sessões com filtros | P1 | Por data, rotina, aluno |
| Timer de prática livre | P1 | Sem rotina definida |
| Repertório (músicas em estudo) | P1 | Status: aprendendo / polindo / memorizada |
| Exercícios de técnica (escalas, Hanon, arpejos) | P1 | Biblioteca reutilizável |
| Gravação de áudio da prática | P3 | Custo de armazenamento e privacidade |

### 6.3 Progresso
| Função | Prioridade | Observações |
|---|---|---|
| Painel com ofensiva, total de horas, sessões | P0 | Dados reais, não fixos |
| Gráfico semanal de minutos | P0 | Derivado das sessões |
| Calendário de prática (heatmap) | P1 | Estilo GitHub; motiva |
| Relatório semanal/mensal | P2 | Resumo para o aluno/professor |
| Comparação com metas | P1 | “3 de 5 dias” |
| Exportar histórico (CSV/PDF) | P2 | Backup e transparência |

### 6.4 Teoria e referência
| Função | Prioridade | Observações |
|---|---|---|
| Ciclo das quintas interativo | P0 | Já existe; ampliar para 12 tonalidades |
| Campo harmônico maior | P0 | Hoje só C, G, F; completar |
| Campo harmônico menor | P1 | |
| Escalas maiores/menores | P1 | Visual no teclado |
| Formação de acordes (tríades, sétimas) | P1 | |
| Quiz de teoria | P2 | Fixação com feedback |
| Dicionário de termos musicais | P2 | |

### 6.5 Aulas e conteúdo
| Função | Prioridade | Observações |
|---|---|---|
| Biblioteca de vídeos (YouTube embutido) | P1 | Evita custo de hospedagem |
| Busca por título/tema/nível | P1 | Pode ser busca local no início |
| Categorias (técnica, repertório, teoria, bossa nova) | P1 | |
| Materiais do professor (PDF/links) | P2 | Cuidado com direitos autorais |
| Player integrado | P1 | iframe do YouTube |
| Trilhas de estudo | P2 | Sequência sugerida |

### 6.6 Comunidade
| Função | Prioridade | Observações |
|---|---|---|
| Feed de posts (texto + link de vídeo) | P2 | Já existe visualmente |
| Curtidas | P2 | |
| Comentários | P2 | |
| Fixar post (professor) | P2 | |
| Moderação / denúncia | P2 | Necessário se aberto |
| Privacidade: só turma ou público | P2 | Decisão importante |
| Notificações de interação | P2 | |

### 6.7 Professor / gestão da turma
| Função | Prioridade | Observações |
|---|---|---|
| Lista de alunos | P1 | |
| Ver progresso e sessões do aluno | P1 | Privacidade: só o professor |
| Atribuir rotina com prazo | P1 | |
| Feedback em sessão/post | P1 | |
| Criar rotinas-modelo | P1 | Reutilizáveis |
| Relatório da turma | P2 | |
| Agenda de aulas | P3 | Integração com calendário |
| Cobrança/mensalidade | P3 | Fora de escopo agora |

### 6.8 Administração e qualidade
| Função | Prioridade | Observações |
|---|---|---|
| Backup/exportação dos dados | P1 | |
| Modo offline (PWA) | P2 | Instalável no celular |
| Acessibilidade (contraste, teclado) | P1 | |
| Analítica de uso | P2 | Privacidade primeiro |
| Domínio próprio | P2 | Opcional |

## 7. O que o protótipo já tem × o que falta

**Já tem (visual):** login fictício, painel do aluno, rotinas com timer, ciclo das quintas, feed da comunidade, aba de aulas (vazia), painel do professor (mínimo).

**Falta para virar produto:**
- persistência real dos dados (hoje tudo é exemplo fixo);
- cálculo real de ofensiva, gráfico e histórico;
- cadastro/edição de rotinas;
- metrônomo;
- autenticação e permissões;
- banco de dados compartilhado;
- biblioteca de vídeos funcional;
- moderação e privacidade da comunidade;
- backups e LGPD;
- publicação online.

## 8. Modelo de dados (as “planilhas” do app)

> **Conceito:** um banco de dados é um conjunto de tabelas (como planilhas) que se relacionam. Cada linha tem um **ID** (identificador único) e usa **IDs de outras tabelas** para se conectar (isso se chama chave estrangeira).

| Tabela | O que guarda | Campos principais |
|---|---|---|
| `profiles` | pessoas | id, nome, papel, avatar, professor_id |
| `routines` | rotinas | id, dono_id, título, descrição, minutos, visibilidade |
| `routine_items` | exercícios da rotina | id, rotina_id, ordem, nome, duração, tipo |
| `practice_sessions` | sessões realizadas | id, aluno_id, rotina_id, início, fim, segundos, notas |
| `session_items` | detalhe por exercício | id, sessão_id, item_id, segundos, concluído |
| `pieces` | repertório | id, aluno_id, título, compositor, status, link |
| `goals` | metas | id, aluno_id, título, alvo, período, status |
| `assignments` | rotinas atribuídas | id, professor_id, aluno_id, rotina_id, prazo, status |
| `feedback` | comentários do professor | id, professor_id, aluno_id, sessão_id, texto |
| `posts` | posts da comunidade | id, autor_id, texto, vídeo_url, fixado, visibilidade |
| `comments` | comentários | id, post_id, autor_id, texto |
| `likes` | curtidas | post_id, usuário_id |
| `lessons` | biblioteca de aulas | id, título, descrição, vídeo_url, categoria, nível |
| `notifications` | avisos | id, usuário_id, tipo, lido_em |

## 9. Arquitetura e conexões

**Versão simples (P0, gratuita):**
```
[Navegador]
  └─ App React (roda no seu computador)
       └─ localStorage (dados salvos no próprio navegador)
```

**Versão turma (P1):**
```
[Navegador do aluno/professor]
        │  (HTTPS)
        ▼
[Vercel]  ← hospeda o site (arquivos HTML/CSS/JS)
        │
        ▼
[Supabase] ← login + banco de dados + arquivos
        │
        └─ [YouTube] ← vídeos incorporados (só o player)
```

**O que cada peça faz (para leigo):**
- **Frontend (React):** a parte visível, que roda no navegador.
- **Backend (Supabase):** o “cérebro” na nuvem; guarda dados e verifica quem pode ver o quê.
- **Hospedagem (Vercel):** o “endereço” onde o site fica disponível.
- **Banco de dados (Postgres, dentro do Supabase):** as tabelas.
- **Autenticação:** login e senha (ou link mágico por e-mail).
- **RLS (Row Level Security):** regras por linha; ex.: aluno só vê as próprias sessões.

## 10. Integrações e custos

| Serviço | Para quê | Custo inicial |
|---|---|---|
| GitHub | guardar o código na nuvem | Grátis |
| Vercel | publicar o site | Grátis (plano hobby) |
| Supabase | login + banco + arquivos | Grátis até certo uso; depois pago |
| YouTube | vídeos | Grátis (embed); API de busca tem cota |
| Domínio próprio | endereço bonito | ~R$ 40–60/ano (opcional) |
| E-mail transacional | login/avisos | Grátis em volume baixo |
| Analítica | entender uso | Grátis em versão simples |

**Custo realista do MVP:** R$ 0, usando os planos gratuitos. Custos aparecem com muitos alunos, uploads de vídeo/áudio ou domínio próprio.

## 11. Requisitos não funcionais (qualidade)

- **Mobile-first:** a maioria vai usar no celular durante a prática.
- **Offline:** registrar treino sem internet e sincronizar depois (P2).
- **Privacidade/LGPD:** dados de alunos, possivelmente menores; consentimento dos responsáveis; comunidade fechada; direito de excluir dados.
- **Segurança:** nunca colocar senhas/chaves no código do frontend; usar RLS.
- **Acessibilidade:** contraste, tamanho de toque, navegação por teclado.
- **Backup:** exportar dados; nunca depender de uma única cópia.
- **Direitos autorais:** não hospedar partituras/vídeos protegidos; usar links oficiais ou conteúdo próprio.

## 12. Roadmap por fases

### Fase 0 — Planejamento (agora)
- Fechar personas, escopo do MVP e prioridades.
- Decidir comunidade aberta/fechada e participação do professor.
- Desenhar o modelo de dados e as telas principais.
- **Entregável:** este documento aprovado.

### Fase 1 — App pessoal local (P0)
- Rotinas reais (criar/editar).
- Timer salvando sessões no `localStorage`.
- Painel e gráfico calculados dos dados reais.
- Metrônomo.
- Anotações por sessão.
- Exportar/importar backup.
- **Aprendizado:** estado no React, persistência, formulários, datas.

### Fase 2 — Nuvem e conta (P1)
- Supabase: login, tabelas, RLS.
- Sincronização dos dados entre dispositivos.
- Perfil de aluno/professor.
- **Aprendizado:** banco de dados, autenticação, segurança.

### Fase 3 — Turma (P1)
- Professor vê alunos e progresso.
- Atribuir rotinas e prazos.
- Feedback.
- **Aprendizado:** papéis/permissões, consultas, relacionamentos.

### Fase 4 — Comunidade e conteúdo (P2)
- Posts, curtidas, comentários, moderação.
- Biblioteca de vídeos e busca.
- **Aprendizado:** uploads/links, moderação, notificações.

### Fase 5 — Polimento e publicação (P2)
- PWA (instalável), offline, notificações.
- Domínio, analítica, acessibilidade.
- **Aprendizado:** deploy, performance, PWA.

### Fase 6 — Futuro (P3)
- MIDI, gravação, IA, pagamentos, agenda, app nativo.
- Só depois de validar o uso real.

## 13. Backlog inicial (épicos)

- **EP-01 Fundação:** organização do projeto, Git, padrões de código, deploy inicial.
- **EP-02 Prática:** rotinas, timer, sessões, metrônomo, anotações.
- **EP-03 Progresso:** dashboard, gráficos, ofensiva, metas, histórico.
- **EP-04 Teoria:** ciclo das quintas, campos harmônicos, escalas, quiz.
- **EP-05 Conta:** autenticação, perfis, papéis, turma.
- **EP-06 Professor:** alunos, atribuições, feedback, relatórios.
- **EP-07 Conteúdo:** biblioteca de vídeos, busca, categorias.
- **EP-08 Comunidade:** feed, curtidas, comentários, moderação.
- **EP-09 Qualidade:** offline, backups, LGPD, acessibilidade, testes.

## 14. Decisões pendentes (responder antes de codar)

1. **Público inicial:** só você, sua turma, ou público geral?
2. **Professor:** o Prof. Wilson vai usar o app? Ele participa das decisões?
3. **Comunidade:** fechada para a turma, aberta ao público, ou adiada?
4. **Vídeos:** só links do YouTube ou upload de arquivos?
5. **Dispositivo principal:** celular, computador, ou ambos?
6. **Offline:** é importante praticar sem internet?
7. **Monetização:** gratuito para sempre ou planos no futuro?
8. **Marca:** “12 Notas” está definido? Tem logo/cores?
9. **Menores de idade:** haverá alunos menores? (impacta LGPD)
10. **Conteúdo:** quem cria as rotinas e materiais — você, o professor, ou ambos?

## 15. O que NÃO fazer agora (para não travar)

- Upload de vídeo/áudio (custo e moderação).
- Chat em tempo real.
- App nativo (iOS/Android) antes de validar no navegador.
- IA generativa dentro do app.
- Pagamentos e assinaturas.
- Integração MIDI.
- Gamificação complexa (medalhas, ranking).

## 16. Próximos passos sugeridos

1. Responder às decisões pendentes da seção 14.
2. Aprovar/ajustar o mapa de módulos e prioridades.
3. Transformar os épicos P0 em tarefas pequenas (backlog).
4. Só então começar a Fase 1.
