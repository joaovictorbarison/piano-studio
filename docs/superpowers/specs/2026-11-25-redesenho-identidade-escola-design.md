# Redesenho — identidade, escola e novidades

**Data:** 2026-11-25
**Status:** aguardando aprovação do João.

## Intent

O 12 Notas cresceu em funcionalidades, mas o aluno ainda tem que procurar
coisas que deveriam estar à vista: quem ele é no app, como entrar na escola
do professor e o que chegou de novo. Este redesenho reorganiza a navegação e
a tela inicial para que essas três respostas apareçam sem esforço, **sem
remover nenhuma funcionalidade já implementada**.

## Goals

- Identidade clara: o nome usado no app continua valendo offline e, na nuvem,
  passa a ser o nome do perfil — que é o nome que o professor vê.
- Escola com casa própria: uma aba “Escola” com turma, aulas/materiais,
  comunidade, professor e entrada em turma.
- Novidades visíveis no “Hoje”: turma, contador, última publicação/material e
  próxima entrega.
- “Aulas” deixa de ser placeholder e passa a mostrar os materiais reais já
  vindos do Supabase, incluindo os vídeos por link da F7D.
- Manter o padrão `{ ok, error }` em toda operação de nuvem: nenhuma função de
  `cloudSync` lança exceção para o chamador.
- `npm test`, `npm run lint` (0 erros) e `npm run build` continuam passando.
- App continua servindo em `http://localhost:5173/` e
  `http://192.168.15.18:5173/`.

## Non-goals / anti-goals

- Não é uma reformulação visual completa (cores, tipografia, ícones): o tema
  `slate` com acento `amber` fica como está.
- Não criar canal da escola, upload de vídeo, upload de material ou hotfix de
  F7D. O smoke ponta a ponta da F7D continua como tarefa separada, registrada
  em `docs/ROTEIRO-TESTE.md`.
- Não fundir os dois modelos de vínculo que hoje coexistem
  (`professor_students`/convites e `classrooms`/`classroom_members`). Ambos
  continuam funcionando como hoje.
- Não apagar rotinas, sessões, repertório, partituras, faixas, quiz, backup
  manual, sincronização, Comunidade, Professor ou “Entrar em turma”.
- Falha que tornaria o redesenho um fracasso: esconder uma função existente
  atrás de um placeholder, quebrar o “Abrir MIDI” real da Biblioteca ou fazer
  o nome do aluno sumir no painel do professor.

## Constraints e estado atual

- `src/App.jsx` define `MAIN_NAV` (`hoje`, `praticar`, `progresso`,
  `biblioteca`, `mais`) e `SCREEN_TO_TAB`. A navegação inferior do celular tem
  5 slots; a lateral do desktop usa a mesma lista.
- Badge de notificações não lidas hoje fica no item “Mais”
  (`notificationCount` em `App.jsx`, vindo de `contarNotificacoesNaoLidas()`).
- `src/screens/MoreScreen.jsx` lista MIDI (placeholder `soon: true`),
  Comunidade, Professor, Entrar em turma, Configurações, Sobre e Privacidade.
  Tem teste SSR em `src/screens/MoreScreen.ssr.test.mjs`.
- “Abrir MIDI” é real e está em `src/screens/LibraryScreen.jsx`:
  `.mid/.midi` → `parseSmf` → `onAddMidiPiece`. O item `midi` do “Mais” só
  leva a um `SOON_SCREENS.midi`.
- `aulas` está em `SCREEN_TO_TAB` como `biblioteca` e cai em
  `SOON_SCREENS.aulas` (`src/screens/soonData.js`). Os dados reais já existem:
  `listarMateriaisAlunoDireto()` e `listarMateriaisProfessorDireto()` em
  `src/lib/cloudSync.js`; links canônicos de vídeo vêm da F7D.
- `settings.userName` vive em `localStorage` (`12notas:state`) e alimenta a
  saudação do “Hoje”, o avatar da lateral, o onboarding e Configurações.
  `saveName()` hoje só grava local.
- `supabase/schema.sql`: `profiles` tem `user_id`, `type`, `created_at` — sem
  nome. `classroom_members.display_name` existe e é o que
  `listarAlunosDaTurma()` devolve. `listarAlunosDoProfessor()` (fluxo
  `professor_students`) devolve `display_name: null` fixo e hoje só seleciona
  `user_id, type` de `profiles`.
- O script `schema.sql` precisa continuar reaplicável: `DROP POLICY IF EXISTS`
  antes de cada política, `DROP FUNCTION IF EXISTS` antes de trocar
  assinatura de RPC.

## Approaches consideradas

### Navegação

1. **A — “Escola” no lugar do “Mais” (escolhida).** Cinco abas com nomes
   inequívocos; a vida escolar ganha uma casa. Configurações/Sobre/Privacidade
   saem do caminho principal e o MIDI placeholder é removido em favor do
   “Abrir MIDI” real da Biblioteca. Custo: é a maior mudança de rotas.
2. **B — “Escola” como card no “Hoje”.** Navegação intacta, risco menor, mas
   sem atalho persistente: para ir à escola o aluno sempre passa pelo “Hoje”.
3. **C — “Escola” como 5ª aba e “Mais” no avatar.** Separa estudo de
   ferramentas, mas empurra Comunidade e Professor para dois cliques — ruim
   para quem usa o feed todo dia.

### Card da Escola no “Hoje”

1. **A — só turma + contador.** Discreto, mas não diz *o que* é novo.
2. **B — resumo de novidades (escolhida).** Mostra a última publicação/material
   e as entregas pendentes antes do clique. Custo: exige tratar bem os estados
   vazios (sem turma, sem nuvem, offline).
3. **C — dois cartões lado a lado.** Mais escaneável, porém sem hierarquia e
   apertado em telas estreitas.

A escolha foi A + B, confirmada no navegador e no texto.

## Como vai ser (decisões tomadas)

### Navegação

- `MAIN_NAV` passa a ser: `hoje`, `praticar`, `progresso`, `biblioteca`,
  `escola`. Rótulo “Escola”, ícone `GraduationCap` (já usado em “Mais”).
- `SCREEN_TO_TAB`: `aulas`, `comunidade`, `professor`, `entrar-turma` passam a
  apontar para `escola`. `midi` aponta para `biblioteca` (rota de
  compatibilidade; o fluxo real é o botão “Abrir MIDI”). `mais`, `config`,
  `sobre` e `privacidade` não pertencem a nenhuma aba e devem resultar em
  **nenhum** item aceso — ajustar `SidebarNavButton` e `MobileNav` para
  aceitar `activeTab === null`.
- Badge de `notificationCount` sai de `mais` e vai para `escola` na lateral e
  na barra inferior, com `aria-label` atualizado (“Escola, N notificações não
  lidas”).

### Nova tela `EscolaScreen.jsx`

- Cabeçalho “Escola” com o nome da turma quando houver vínculo
  (`listarTurmasDoAluno()` / `listarTurmasDoProfessor()`). Como o fluxo atual
  de “Entrar em turma” usa `professor_students` (sem nome de turma), o fallback
  é “Minha escola” — nunca um nome inventado. Decisão minha: consultar os dois
  modelos de vínculo sem fundi-los.
- Atalhos em cards: **Aulas**, **Comunidade** (com badge de não lidas),
  **Professor** e **Entrar em turma**. Cada atalho navega para a rota
  existente — nenhuma lógica de negócio é duplicada aqui.
- Sem sessão na nuvem, a tela mostra um card explicativo com botão para
  Configurações; as ações locais continuam acessíveis pela Biblioteca e pelo
  avatar.
- `App.jsx` ganha o `case "escola"`. `ComunidadeScreen`, `ProfessorScreen` e
  `EntrarTurmaScreen` continuam com `onBack={back}`, que agora volta para a
  Escola.

### Nova tela `AulasScreen.jsx`

- Substitui o `SOON_SCREENS.aulas`. Lista **somente os materiais reais** de
  `materials` com título, descrição, data e link externo para `url` quando
  presente (`target="_blank" rel="noopener noreferrer"`). Não há upload,
  player próprio nem busca de posts: os vídeos por link da F7D continuam no
  feed da Comunidade, que não é alterado. Decisão minha: corrigir o escopo
  aqui — `listarMateriaisAlunoDireto()` e `listarMateriaisProfessorDireto()`
  leem `materials`, não `posts.video_url`.
- Aluno usa `listarMateriaisAlunoDireto()`; professor usa
  `listarMateriaisProfessorDireto()`; a escolha vem de `cloud.type`.
- Estados: carregando, vazio (“Seu professor ainda não publicou materiais”),
  erro de nuvem (mensagem curta + botão tentar de novo). Nunca renderiza
  número fixo.

### “Mais” e o menu do avatar

- `MoreScreen.jsx` é mantido (e seu teste SSR), mas sai de `MAIN_NAV`. Passa a
  ser a tela de áreas e ajustes aberta pelo avatar: remove o item MIDI
  placeholder e os atalhos escolares (que agora estão na Escola), ficando com
  Configurações, Sobre e Privacidade mais o card de privacidade existente.
- No celular, o avatar no cabeçalho abre `mais`; o botão de engrenagem
  continua indo direto a `config` (preserva o atalho atual e a acessibilidade).
- No desktop, o botão do rodapé com nome/inicial abre `mais` em vez de ir
  direto a `config`.
- Rota `mais` continua existindo para links antigos; apenas não aparece na
  navegação principal.

### Card do “Hoje”

- Novo card, acima do resumo de “Dedicação semanal”, com:
  `Minha turma · <nome ou Minha escola>` + badge `<N> novidades`, a última
  publicação/material e `N entregas pendentes` (atribuições sem
  `completed_at`) — **sem dia da semana**, porque `assignments` não tem prazo
  (decisão do João: não acrescentar coluna `due_date` nem campo na tela do
  professor). Decisão minha: usar o rótulo “Seu professor publicou” quando não
  houver nome do autor disponível, em vez de criar uma RPC só para isso.
- Dados: reaproveitar `notificationCount` (já buscado em `App.jsx`) e buscar
  posts/atribuições/materiais em `App.jsx`, passando um objeto
  `resumoEscola` para `HomeScreen` — `HomeScreen` continua sem importar
  `cloudSync`, mantendo o padrão atual de props.
- Contagem de novidades = notificações não lidas + entregas pendentes. Se
  não houver turma, nuvem desconectada ou falha de rede, o card mostra uma
  versão discreta (“Escola disponível na nuvem” com link para abrir a aba),
  nunca um cartão vazio ou um número `0` inventado.
- O card inteiro é um botão para `navigate("escola")`; o link da última
  publicação leva direto à Comunidade.

### Identidade (decisão híbrida)

- `supabase/schema.sql`: `ALTER TABLE profiles ADD COLUMN IF NOT EXISTS
  display_name TEXT;` (reaplicável).
- **Privacidade (decisão do João): o nome não é público.** Substituir a política
  `tipo visível para qualquer pessoa` (`SELECT USING (true)` em toda a tabela)
  por:
  - `perfil próprio visível`: `SELECT USING (auth.uid() = user_id)`;
  - `professor vê perfil dos próprios alunos`: `SELECT USING (EXISTS (...))
    FROM professor_students WHERE professor_id = auth.uid() AND student_id =
    profiles.user_id` **ou** `EXISTS (...) FROM classroom_members` com o mesmo
    vínculo via `classrooms.owner_id`.
  Para não perder a leitura do tipo fora da sessão, acrescentar a RPC pública
  `public.tipo_da_conta(p_user_id UUID) RETURNS TEXT SECURITY DEFINER`, que
  devolve somente `type` (decisão minha: preserva o comportamento descrito no
  comentário antigo do schema sem expor nome).
- Nova RPC `public.definir_meu_nome(p_nome TEXT) RETURNS JSONB`, `SECURITY
  DEFINER`, que valida nome aparado de 1 a 60 caracteres, grava
  `profiles.display_name` de `auth.uid()` e atualiza
  `classroom_members.display_name` nas turmas em que ele está. `GRANT EXECUTE`
  seguindo o padrão existente do arquivo.
- `src/lib/cloudSync.js`: nova `definirNomeNuvem(nome)` e nova
  `buscarNomePerfil()`, ambas sempre devolvendo `{ ok, error }` (ou
  `{ ok: true, nome }`). Nenhuma lança. `cloudUserType()` continua lendo a
  própria linha — coberta pela nova política — e não precisa de RPC nova.
- `listarAlunosDoProfessor()` passa a selecionar `user_id, type,
  display_name` de `profiles` e preenche `display_name` com o nome do perfil;
  fallback continua sendo o ID abreviado se o nome estiver vazio. A nova
  política de professor permite essa leitura. `listarAlunosDaTurma()` continua
  cobrindo o fluxo `classrooms`.
- `App.jsx`:
  - `saveName(nome, { sincronizar = true } = {})` continua gravando
    `settings.userName` no estado/localStorage primeiro. Se conectado e
    `sincronizar`, chama `definirNomeNuvem`; falha não desfaz o nome local e
    mostra toast curto com `{ error }`.
  - Ao entrar/sincronizar com a nuvem, `buscarNomePerfil()` hidrata o nome
    local com `sincronizar: false` (evita loop de escrita). Sem nuvem, o nome
    local permanece intacto. Decisão minha: se `profiles.display_name` estiver
    vazio na primeira conexão, semear o perfil com o nome local em vez de
    apagar o nome que o aluno já escolheu; com nome na nuvem, ele prevalece.
  - `completeOnboarding` e Configurações continuam usando o mesmo `saveName`.
- `entrarNaTurma(code, displayName)` e o vínculo com o professor continuam
  passando o nome quando o aluno entra em uma turma; após a RPC, o nome do
  perfil é a fonte da verdade.

### Documentação e testes

- Atualizar `docs/TELAS.md` (hoje marca Comunidade/Professor/MIDI como “em
  breve”), `docs/PLANO-DESENVOLVIMENTO.md` e `docs/ROTEIRO-TESTE.md` com o
  novo mapa de telas e o smoke F7D pendente.
- Testes novos/ajustados: mapeamento de `SCREEN_TO_TAB`, render de
  `EscolaScreen` e `AulasScreen` (SSR, como os existentes), `MoreScreen` sem
  item MIDI, e `saveName` com nuvem indisponível mantendo o nome local.
- Verificação obrigatória antes de declarar pronto: `npm test`, `npm run lint`
  (0 erros), `npm run build` e checagem manual nas duas URLs do app.

## O que fica para o builder

- Nomes de arquivos, ordem de implementação e divisão em tarefas.
- Detalhes visuais de espaçamento, ícones e estados de carregamento, desde que
  o tema atual seja preservado.
- A decisão de manter `MoreScreen` como tela do avatar (em vez de popover) é
  minha, para reaproveitar o componente e seu teste e reduzir risco.
- A escolha de `overview`/`resumoEscola` como prop de `HomeScreen` é minha,
  para não introduzir import de `cloudSync` na tela.

## Fora do escopo desta fatia

- Executar o smoke ponta a ponta da F7D (`docs/ROTEIRO-TESTE.md`): fica como
  tarefa separada, sem mixar com o redesenho.
- Commit, push ou PR: nenhum sem consentimento explícito do João.
