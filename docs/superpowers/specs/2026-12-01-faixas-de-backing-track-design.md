# Faixas de backing track compartilhadas pelo professor — desenho

Data: 2026-12-01
Status: aprovado pelo João
Abordagem escolhida: **espelho da curadoria** (cache separado, download sob demanda)

## Intenção

O professor envia faixas de áudio (backing tracks) para a escola e os alunos
vinculados passam a vê-las em "Minhas faixas", com selo "Do professor", podendo
tocá-las com o metrônomo. O áudio fica disponível offline após o primeiro uso.

## Decisões

- Biblioteca geral: as faixas não são ligadas a uma peça específica.
- Mescladas em "Minhas faixas" com selo "Do professor" (opção B).
- Professor define nome, BPM original, compasso e modo ao enviar; aluno pode
  ajustar o BPM ao tocar (transporte já existente).
- Faixas do professor são read-only para o aluno (sem renomear, apagar,
  reenviar).
- Professor envia por dois lugares conectados: a tela "Minhas faixas" (com
  interruptor "Compartilhar com a escola") e a aba "Faixas" do ProfessorScreen.
- Remoção pelo professor some da lista do aluno na próxima sincronização
  (incluindo o arquivo baixado, em melhor esforço).

## Estado atual

- Faixas de áudio são locais: Blob no IndexedDB (`AUDIO_STORE`), metadados no
  `AppState.audioTracks`. Limite 25 MB, formatos MP3/M4A/WAV/OGG/AAC/FLAC.
- `saveAudioTrack` / `loadAudioTrack` / `deleteAudioTrack` em `src/lib/audioTracks.js`.
- `BackingTracksScreen` recebe `audioTracks`, `onAddTrack`, `onRemoveTrack`,
  `onResendTrack`.
- Professor não tem upload de áudio na nuvem hoje (só links em "Materiais").

## Arquitetura

### Schema

Tabela `backing_tracks`:
- `id UUID PRIMARY KEY DEFAULT gen_random_uuid()`
- `professor_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE`
- `name TEXT NOT NULL`
- `original_bpm INTEGER NOT NULL`
- `time_signature TEXT NOT NULL DEFAULT '4/4'`
- `mode TEXT NOT NULL DEFAULT 'original'`
- `duration_sec INTEGER NOT NULL DEFAULT 0`
- `size BIGINT NOT NULL DEFAULT 0`
- `type TEXT NOT NULL DEFAULT ''`
- `path TEXT NOT NULL`
- `created_at TIMESTAMPTZ NOT NULL DEFAULT now()`
- `updated_at TIMESTAMPTZ NOT NULL DEFAULT now()`
- `UNIQUE (professor_id, id)`

Bucket privado `faixas`, caminho `<professorId>/<trackId>`.

RLS: professor CRUD das próprias; aluno SELECT das do professor vinculado.
Grants a `anon`. Políticas com `DROP POLICY IF EXISTS` prévio.

### Cache local do aluno

Chave `12notas:faixas:v1`, formato `{ studentId, professorId, updatedAt, tracks }`,
onde `tracks` é a lista de metadados do professor (com `path`). Não entra no
`AppState`, no backup nem no merge. Sem bump de `APP_VERSION`.

### Download sob demanda

O Blob não baixa na sincronização. Na primeira vez que o aluno toca, o app
baixa do bucket e guarda no `AUDIO_STORE` (IndexedDB) sob o mesmo `id`. Se não
estiver disponível, a UI mostra "Baixar" em vez de "Enviar novamente".

### Operações de nuvem (em `src/lib/backingTracksCloud.js` ou extensão de
`audioTracks.js`)

- `listarFaixasDoProfessor()` → `{ ok, tracks }`
- `listarMinhasFaixas()` → `{ ok, tracks }`
- `enviarFaixaCompartilhada(file, metadata)` → upload + insert
- `removerFaixaCompartilhada(id, path)` → delete row + arquivo
- `baixarFaixaDoProfessor(track)` → download + cache IndexedDB

Todas devolvem `{ ok, ... }` e nunca lançam.

### UI

- `BackingTracksScreen`: recebe `professorTracks` (cache). Mescla com
  `audioTracks` para exibição, com selo "Do professor" e botões desabilitados
  para as do professor (sem renomear/apagar/reenviar; "Baixar" se ausente).
- Interruptor "Compartilhar com a escola" no formulário de envio do aluno
  (e do professor, que usa a mesma tela).
- `ProfessorScreen`: aba "Faixas" lista as compartilhadas, permite enviar e
  remover compartilhamento. Mesma função de upload.

## Fora de escopo

- Vínculo faixa↔peça.
- Edição de metadados pelo aluno.
- Download em lote.

## Critérios de aceite

1. Professor envia faixa compartilhada e o aluno a vê em "Minhas faixas".
2. Aluno toca a faixa do professor com o metrônomo (BPM ajustável).
3. Offline, a faixa baixada antes toca; a não baixada mostra "Baixar".
4. Professor remove compartilhamento → faixa some do aluno na próxima sincronização.
5. Professor envia pelos dois lugares (tela de faixas e aba) com a mesma lista.
6. `npm test`, `npm run lint`, `npm run build` passam.
