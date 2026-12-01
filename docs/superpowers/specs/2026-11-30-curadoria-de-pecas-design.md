# Curadoria de peças pelo professor — desenho

Data: 2026-11-30
Status: aprovado pelo João
Abordagem escolhida: **A — camada de curadoria por peça, aplicada na leitura**

## Intenção

O professor da escola (o grupo de alunos vinculados diretamente a ele) passa a
curar cada peça do catálogo: o texto de apresentação, os vídeos de referência
(inclusive qual abre no player) e as partituras/fotos. O aluno vinculado vê
essa curadoria na peça do repertório dele **sem precisar refazer nada**, e quem
adicionar a peça depois também vê.

O catálogo original e o backup do aluno continuam intactos: a curadoria é uma
camada que o app aplica na hora de mostrar a peça.

## Estado atual

- O vínculo professor↔aluno é direto (`professor_students`, um professor por
  aluno). Não existe entidade "escola" separada; a interface chama esse grupo de
  Escola.
- `PIECE_CATALOG` é somente leitura. Ao adicionar uma peça, o aluno recebe um
  snapshot (`createPieceFromCatalog`, em `src/data/pieceCatalog.js`), com o
  `catalogId` guardado.
- A descrição exibida é `piece.description` (texto copiado do catálogo).
- Os vídeos vêm de `videoRefsForPiece(piece)` (`src/data/videoRefs.js`), com a
  primeira entrada virando o player embutido (`ReferenceVideos.jsx`).
- Anexos do aluno ficam no IndexedDB e sobem para o bucket `attachments` em
  `attachments/<userId>/<attachmentId>`. Os metadados ficam no estado local.
- Já existe um canal professor→aluno (`materials`, mostrado em Aulas), mas é um
  mural sem vínculo com a peça.
- Não há nada hoje que leve uma edição do professor para dentro da peça do
  aluno.

## Objetivos

1. O professor edita, para qualquer peça do catálogo: descrição, lista de
   vídeos (com a escolha de qual abre no player) e arquivos (PDF, imagem ou
   MIDI).
2. O aluno vinculado vê essas edições na peça que já tem e nas que adicionar
   depois.
3. Funciona offline com o último estado sincronizado; arquivos baixam sob
   demanda.
4. Nada disso altera o catálogo, o snapshot da peça nem o backup JSON.

## Não-objetivos

- Faixas de backing track e quiz (fatias seguintes, já combinadas nessa ordem).
- Exercícios/padrões (`PartituraScreen`, levadas): outra tela e outro modelo.
- Empurrar peças para o repertório do aluno. O professor cura peças que o aluno
  já tem ou venha a ter; não "atribui" peças nesta fatia.
- Escola com vários professores, turmas, papéis ou permissões além do vínculo
  direto atual.
- Histórico/versionamento da curadoria: guarda o último estado.
- Vídeo hospedado no app: continuam links do YouTube.
- Edição do texto do catálogo em si (o catálogo continua sendo a referência).

## Anti-objetivos

O trabalho falha, mesmo que funcione, se:

- o aluno precisar "importar" a curadoria para vê-la;
- a curadoria sobrescrever anotações, estágio, prática ou arquivos do aluno;
- a curadoria de um professor aparecer para aluno de outro;
- o catálogo ou o backup do aluno mudarem por causa dela.

## Restrições

- Supabase Free: 1 GB de storage e 5 GB de egress/mês. Limite por arquivo: 10 MB
  (o mesmo `ATTACHMENT_MAX_BYTES` dos anexos).
- Tudo passa por RLS; bucket privado.
- App local-first: nenhuma chamada de rede pode bloquear a abertura da peça.
- `schema.sql` precisa continuar reaplicável (teste de guarda de políticas).
- Manter a identidade visual atual (cards, badges, slate/amber).
- Sem commit, push ou PR sem consentimento explícito.

## Abordagens consideradas

### A — Camada de curadoria por peça (escolhida)

Uma tabela na nuvem por professor + peça do catálogo. O app do aluno baixa as
curadorias do professor dele e o detalhe da peça aplica por cima do snapshot.
Vídeos e arquivos viajam na mesma curadoria; arquivos num bucket privado com
leitura para os alunos vinculados.

- **Prós:** a edição aparece sozinha na peça do aluno; retroativa para quem já
  tem a peça; catálogo intacto; uma única fonte de verdade.
- **Contras:** schema, bucket e políticas novos; exige regra de mesclagem e
  cache offline.

### B — Material da peça na aba Aulas

O professor publica um material "para a peça X" no mural existente; o aluno vê
em Aulas e anexa à peça se quiser.

- **Prós:** reaproveita `materials`, sem tabela nova; custo baixo.
- **Contras:** não é o pedido ao pé da letra — a edição não aparece na peça
  sozinha e o aluno precisa agir; não há garantia de que a peça receba o
  conteúdo.

### C — Catálogo da escola

O professor cria a própria versão da peça e o aluno adiciona essa versão.

- **Prós:** separação limpa; permissões simples.
- **Contras:** duplica o catálogo; não edita a peça que o aluno já tem; dois
  catálogos para manter.

**Por que A:** é a única em que a edição do professor chega à peça do aluno sem
ação do aluno, que é o pedido, e mantém o catálogo como referência imutável.

## Desenho

### 1. Dados na nuvem

Uma linha por professor + peça do catálogo. Os campos variáveis são pequenos e
sempre salvos em bloco, então `videos` e `attachments` ficam em `JSONB` em vez
de tabelas separadas (menos joins, uma escrita atômica).

```sql
CREATE TABLE IF NOT EXISTS piece_curations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  professor_id UUID NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  catalog_id TEXT NOT NULL,
  description TEXT,
  videos JSONB,
  attachments JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (professor_id, catalog_id)
);
```

Formatos e semântica:

- `description`: `NULL` ou vazio = herda o catálogo; com texto = substitui.
- `videos`: `NULL` = herda `videoRefsForPiece`; `[]` = o professor decidiu que a
  peça não tem vídeos; com itens = substitui. Cada item é
  `[{ id, title, url, credit, source }]`, o mesmo formato de `videoRefs.js`.
  A **ordem é a prioridade**: o primeiro abre no player. O professor marca qual
  é o principal e o app o coloca em primeiro ao salvar.
- `attachments`: `[{ id, name, type, size, path }]`, onde `path` é o caminho no
  bucket (`<professorId>/<catalogId>/<attachmentId>`). É sempre aditivo: a lista
  vazia significa "o professor não enviou arquivo".

`videos` é anulável justamente para distinguir "não mexi nos vídeos" (`NULL`) de
"esta peça não deve ter vídeos" (`[]`). Com `NOT NULL DEFAULT '[]'`, remover o
último vídeo faria o catálogo voltar e o professor nunca conseguiria tirar um
vídeo ruim.

RLS (mesmo padrão de `materials`):

- `SELECT`: `professor_id = auth.uid()` **ou** `professor_id IN (SELECT
  professor_id FROM professor_students WHERE student_id = auth.uid())`.
- `INSERT`, `UPDATE`, `DELETE`: `professor_id = auth.uid()`.

Sem RPC: o cliente faz `select` e `upsert` direto na tabela
(`onConflict: "professor_id,catalog_id"`), sob RLS. `GRANT SELECT, INSERT,
UPDATE, DELETE ... TO anon`, como as demais tabelas.

### 2. Arquivos

Bucket novo `curadoria`, **privado**:

- Caminho: `<professorId>/<catalogId>/<attachmentId>`.
- Políticas em `storage.objects`:
  - professor lê/escreve/apaga somente a própria pasta (`(storage.foldername(name))[1] = auth.uid()::text`);
  - aluno lê objetos cuja primeira pasta seja o `professor_id` do vínculo dele.
- Validação com `validateAttachmentFile` (PDF, imagem ou MIDI, até 10 MB).
- Upload **no salvar** do editor: para cada arquivo novo, sobe e só então faz o
  upsert da linha. Se um upload falhar, desfaz os uploads daquela tentativa e
  mantém o rascunho com erro — nada de linha apontando para arquivo inexistente.
- Remover um arquivo: sai do rascunho e, depois do upsert bem-sucedido, o objeto
  é apagado do bucket. "Voltar ao padrão" apaga os objetos e a linha.
- Download no aluno: tenta o IndexedDB (cache por `id`) e, se não houver, baixa
  do bucket pelo `path`, guarda no IndexedDB e devolve o blob.

### 3. Cache e sincronização no aluno

- Chave de cache separada do estado: `12notas:curadoria:v1`, com
  `{ studentId, professorId, updatedAt, byCatalogId }`.
- O cache é **do aluno**, não do aparelho: só é usado quando `studentId` bate
  com `cloudUserId()` (lido da sessão local, funciona offline). Sem sessão ou
  com id diferente, o cache é ignorado e limpo. Isso impede que a curadoria de
  um professor apareça para outra conta no mesmo navegador.
- Limpar em: entrar com outra conta (`nuvemEntrar`), sair (`nuvemSair`), apagar
  a conta (`nuvemApagarConta`), desvincular do professor, importar backup ou
  apagar tudo. A limpeza é best-effort e nunca bloqueia o fluxo principal.
- **Não** entra no `AppState`, no backup JSON nem no merge de backups. Sem bump
  de `APP_VERSION`.
- Ao conectar (ou ao abrir o app com sessão), o app resolve o professor do aluno
  e baixa todas as curadorias dele (`listarCuradoriasDoAluno`). Sucesso substitui
  o cache; falha mantém o cache anterior em silêncio.
- O detalhe da peça lê o cache de forma síncrona; a atualização em segundo plano
  só re-renderiza.

### 4. Regra de mesclagem

Função pura, testável, em `src/lib/curation.js`:

```js
curationForPiece(piece, curation) -> {
  description,             // texto do professor, senão piece.description
  descriptionFromTeacher,  // true quando o texto veio da curadoria
  videos,                  // lista do professor (pode ser vazia), senão a do catálogo
  videosFromTeacher,       // true quando a lista veio da curadoria
  attachments,             // arquivos do professor (somente leitura)
}
```

Regras:

- Peça sem `catalogId` (arquivo próprio) nunca recebe curadoria.
- Curadoria sem linha devolve exatamente o comportamento de hoje.
- Se o salvamento não deixa nada para substituir (texto vazio, vídeos herdados e
  nenhum arquivo), a linha é removida em vez de ficar uma curadoria vazia —
  assim o selo "Com curadoria" não mente.
- `curation.videos === null` ou ausente = herda o catálogo; `videos: []` = sem
  vídeos (o card some, sem voltar para o catálogo); lista com itens = substitui.
- `description` vazia ou só espaços = herda o catálogo.
- Estágio, anotações, arquivos e prática do aluno **não** entram na função: são
  campos do aluno e continuam só dele.

### 5. Vídeos

No editor:

- Interruptor **"Substituir os vídeos do catálogo"**, desligado por padrão. Com
  ele desligado, o professor vê a lista atual só como referência e o salvamento
  grava `videos: null` (herda). Ao ligar, a lista é semeada com a curadoria
  existente ou, se não houver, com os vídeos do catálogo — e passa a ser
  editável.
- Com o interruptor ligado, remover todos os vídeos é permitido: salva `[]` e o
  aluno fica sem o card, sem o catálogo voltar.
- Campo de URL; normalização por `normalizarLinkVideo`
  (`src/lib/videoLinks.js`); só YouTube é aceito nesta tela (o player é do
  YouTube). Instagram é recusado com mensagem clara.
- Título e canal preenchidos por oEmbed oficial
  (`https://www.youtube.com/oembed?url=...&format=json`) como melhor esforço;
  se falhar, o professor digita título e canal. Salvar nunca depende do oEmbed.
- Um vídeo marcado como "abre no player". Ao salvar, ele vai para a posição 0.
- Reordenar e remover são edições do rascunho.

No aluno:

- `ReferenceVideos` continua recebendo `videos`; ganha um selo opcional ("Do seu
  professor") quando a lista vem da curadoria. O player continua no primeiro.

### 6. Telas do professor

- **`ProfessorScreen`**: nova aba "Curadoria" (ícone de livro/partitura),
  listando as peças do catálogo com busca e um selo "Com curadoria" + data da
  última edição. Tocar numa peça abre o editor.
- **`CuradoriaEditorScreen`** (nova, view `"curadoria-peca"` no `App.jsx`):
  - cabeçalho com título/compositor e o texto atual do catálogo como referência;
  - textarea "Texto para a escola" (até 600 caracteres; vazio = usa o catálogo);
  - editor de vídeos (adicionar, editar título/canal, marcar principal, remover);
  - editor de arquivos (adicionar, listar, remover);
  - "Salvar curadoria" (desabilitado sem mudanças) e "Voltar ao padrão do
    catálogo" (com confirmação);
  - estados de carregando, erro de rede e "salvo — os alunos veem na próxima
    sincronização".
- O professor pode abrir a curadoria de uma peça sem tê-la no próprio
  repertório.

### 7. Telas do aluno

`PieceDetailScreen` ganha a prop `curation`:

- descrição: a da curadoria quando `descriptionFromTeacher`, com selo "Do seu
  professor";
- vídeos: os da curadoria quando `videosFromTeacher` (mesmo que a lista esteja
  vazia, e aí o card não aparece), com o mesmo selo;
- novo card "Partituras do professor", acima do card de arquivos do aluno, com
  nome, tipo, tamanho e download;
- PDF e imagem abrem no visualizador embutido; MIDI ganha "Tocar esta
  partitura", reaproveitando o mesmo caminho do MIDI do aluno
  (`load` → `parseSmf` → `midiToPattern` → `onOpenPatternDraft`), sem duplicar
  a lógica;
- card de arquivos do aluno e o botão de excluir peça ficam como estão.

`ScoreViewer` ganha uma prop opcional `load` (padrão `loadAttachment`) para
conseguir abrir os arquivos da curadoria pelo `path` do bucket.

### 8. Casos de borda

| Caso | Comportamento |
|---|---|
| Aluno sem professor | Nada muda; cache vazio. |
| Aluno desvinculado | Cache limpo; volta ao catálogo. |
| Curadoria removida | Volta ao texto e vídeos do catálogo. |
| Peça sem `catalogId` | Sem curadoria. |
| Aluno já tinha a peça | Vê a curadoria na hora (merge na leitura). |
| Aluno adiciona depois | Vê a curadoria também. |
| Professor offline ao salvar | Erro claro; nada é salvo pela metade. |
| Aluno offline | Vê o último cache; arquivo não baixado mostra "conecte-se para baixar". |
| Arquivo > 10 MB ou tipo inválido | Recusado com a mensagem dos anexos. |
| Link não-YouTube | Recusado no editor. |
| Texto do professor vazio | Usa o texto do catálogo. |
| Professor tira todos os vídeos | Aluno fica sem o card de vídeos (não volta ao catálogo). |
| Outra conta no mesmo navegador | Cache não bate com o `studentId`; é ignorado e limpo. |
| Professor apaga a conta | Linhas somem por cascade; os objetos do bucket podem ficar órfãos (limitação conhecida, igual ao bucket `attachments`). |

### 9. Segurança e privacidade

- Aluno só lê curadorias e arquivos do professor ao qual está vinculado.
- Aluno não escreve em `piece_curations` nem no bucket `curadoria`.
- Bucket privado; nenhum arquivo vira URL pública.
- O cache local só é aceito quando o `studentId` gravado é o da sessão atual.
- A curadoria não expõe nome de aluno nem dados de prática.

### 10. Testes

- `src/lib/curation.test.js` (novo): mesclagem (texto, vídeos, anexos), fallback
  sem curadoria, peça sem `catalogId`, `videos: null` versus `videos: []`,
  ordenação do vídeo principal, normalização de linha inválida, recusa de link
  não-YouTube e cache de outro `studentId` sendo ignorado.
- `supabase/schema.test.mjs`: tabela, `UNIQUE (professor_id, catalog_id)`,
  coluna `videos` anulável, políticas com `DROP` prévio, grants e bucket
  `curadoria` privado com as políticas de Storage.
- Manual, com duas contas (professor + aluno): editar, sincronizar, abrir a
  peça, baixar arquivo, remover curadoria.
- `npm test`, `npm run lint`, `npm run build`.

### 11. Migração e rollout

- Sem mudança de `APP_VERSION` e sem mudança no formato do `AppState`.
- Aplicar o trecho novo no SQL Editor do Supabase (tabela + políticas + bucket);
  o script continua reaplicável.
- O cache novo se autoinvalida: se o JSON não bater com o formato, é descartado.
- Limpeza dos objetos do bucket quando o professor apaga a conta fica fora desta
  fatia: o bucket `attachments` já tem a mesma lacuna. Registrar como follow-up
  de manutenção, junto com uma revisão de cota.
- Rollout: aplicar o schema, testar com as duas contas e só então liberar.

## Critérios de aceite

1. O professor edita o texto da "Ode à Alegria" e o aluno vinculado vê o texto
   novo na peça, sem re-adicionar nada.
2. O professor troca qual vídeo abre no player e o aluno vê o player com o novo
   vídeo.
3. O professor envia um PDF e o aluno baixa e visualiza dentro do app.
4. O professor volta ao padrão e o aluno volta a ver texto e vídeos do catálogo.
5. As anotações, o estágio e os arquivos do aluno continuam intactos.
6. Aluno de outro professor não vê a curadoria.
7. Offline, o aluno vê o último estado sincronizado.
8. O professor tira todos os vídeos e o aluno fica sem o card de vídeos, sem o
   catálogo voltar.
9. O professor envia um MIDI e o aluno consegue tocá-lo pela peça.
10. `npm test`, `npm run lint` e `npm run build` passam.

## Decisões deixadas ao implementador

- Textos exatos dos selos, botões e mensagens, mantendo a identidade atual.
- Divisão interna de `curation.js` (cache, rede e regra pura) se o arquivo
  crescer; a regra pura precisa continuar testável sem rede.
- Limite de quantidade de arquivos por peça (sugestão: avisar acima de 6, sem
  bloquear) e o texto do aviso de cota.
- Quando exatamente refrescar o cache além da conexão (ex.: ao abrir a peça com
  cache velho) e como mostrar que há novidade.
- Detalhes do fallback manual de título/canal quando o oEmbed falhar.
