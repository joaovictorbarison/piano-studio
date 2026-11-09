# Prática e teoria — Plano de Implementação (Fase 3)

> **For agentic workers:** REQUIRED SUB-SKILL: Use `subagent-driven-development`
> (recomendado) ou `executing-plans` para implementar este plano tarefa a tarefa.
> Os passos usam caixas (`- [ ]`) para acompanhamento.

**Goal:** Colocar baterias CC0 sequenciadas ao vivo e faixas enviadas dentro da
prática, e entregar ciclo das quintas, campos harmônicos e quiz com explicação.

**Architecture:** Um único `MetronomeEngine` continua dono do relógio e ganha um
gancho de agendamento por tempo; um `DrumPlayer` traduz grooves puros em
`AudioBufferSourceNode`. Áudio enviado usa `<audio>` + `preservesPitch`,
metadados no estado v3 e Blob no IndexedDB. Teoria é gerada a partir de escalas
e aritmética de intervalos; quiz é determinístico por semente.

**Tech Stack:** React 19, Vite 8, Tailwind 4, `node:test`, IndexedDB nativo,
Web Audio API, `<audio>` nativo. Sem dependências novas.

**Spec:** `docs/superpowers/specs/2026-11-08-fase-3-pratica-e-teoria-design.md`

## Global Constraints

- `APP_VERSION` passa de **2** para **3**; dados v1 e v2 continuam abrindo.
- BPM sempre entre **40 e 220**; seis grooves, todos **4/4**.
- Amostras de bateria **CC0 1.0**, one-shots, meta **≤ 5 MB** no total.
- Upload: **MP3, M4A, WAV, OGG, AAC ou FLAC**, até **25 MB por arquivo**.
- O backup JSON leva **apenas metadados** de áudio; nunca o Blob.
- Mobile-first em **390 px**, sem rolagem horizontal; alvos **≥ 44 px**.
- Funcionar **offline**; **nenhuma dependência nova** no app.
- Conteúdo protegido **nunca** é embutido; só amostras CC0 e teoria autoral.
- Determinismo: grooves, humanização e quiz usam sementes explícitas, sem
  `Math.random()` escondido.
- Textos de interface em **português didático**.
- Toda tarefa termina com `npm test`, `npm run lint` e `npm run build`.
- **Nunca commitar `docs/IDEIAS-FUTURO.md`** sem autorização explícita do João.
- Node neste ambiente: `export PATH="$HOME/.local/node/bin:$PATH"`.

## Review Focus

1. **Estado/backup v1 ou v2 sem `audioTracks`** precisa abrir e importar sem
   perder rotinas, sessões, peças ou configurações — teste na Tarefa 1.
2. **Dois módulos abrindo o mesmo IndexedDB em versões diferentes** (`attachments`
   em 1 e áudio em 2) causariam `VersionError` e quebrariam anexos — teste do
   abridor único com versão 2 na Tarefa 2.
3. **Blob ausente depois de importar backup** precisa virar mensagem “Arquivo
   não está neste aparelho”, não uma tela quebrada — teste de `loadAudioTrack`
   na Tarefa 2 e verificação de navegador na Tarefa 15.
4. **Faixa em “seguir” num navegador sem `preservesPitch`** precisa tocar no
   tempo original com aviso e **não** reescrever o metadado — teste de
   `getPlaybackPlan` na Tarefa 2.
5. **Enarmonia em F#/Gb** precisa gerar `E#°` para F# maior e `F°` para Gb
   maior, não um acorde errado — teste exaustivo na Tarefa 11.

---

## Estrutura de arquivos

| Arquivo | Responsabilidade |
|---|---|
| `src/domain.js` | Estado v3, `AudioTrack`, metrônomo estendido |
| `src/lib/mediaDb.js` | Abridor único do IndexedDB (`attachments` + `audioTracks`) |
| `src/lib/audioTracks.js` | Validação, Blob, taxa de reprodução e plano de tom |
| `src/data/grooveCatalog.js` | Seis grooves 4/4 em dados puros |
| `src/lib/groove.js` | Swing, humanização, eventos por tempo, sugestão por levada |
| `src/lib/drumKit.js` | Manifesto de amostras, escolha de camada e carregamento |
| `src/lib/drumPlayer.js` | Agendamento de `AudioBufferSourceNode` |
| `src/lib/metronome.js` | Relógio, contagem de entrada, gancho `onScheduleBeat` |
| `src/lib/backing.js` | Texto e estado do acompanhamento |
| `src/components/BackingSelector.jsx` | Chips “Sem / Baterias / Minhas faixas” |
| `src/components/TrackPlayer.jsx` | `<audio>`, loop, volume, taxa e tempo |
| `src/components/Metronome.jsx` | Transporte único de prática |
| `src/components/AudioTrackForm.jsx` | Formulário “+ Faixa” |
| `src/screens/BackingTracksScreen.jsx` | Transporte, cards de grooves e uploads |
| `src/data/theory.js` | Ciclo, escalas e campos harmônicos |
| `src/lib/quiz.js` | PRNG, construtores de pergunta e quiz |
| `src/components/CircleOfFifths.jsx` | Roda acessível de 12 tonalidades |
| `src/components/HarmonicField.jsx` | Sete graus do campo |
| `src/components/TheoryQuiz.jsx` | Desafio diário, temas, fluxo e resultado |
| `src/screens/TheoryScreen.jsx` | Abas Ciclo / Campos / Quiz |
| `scripts/prepare-drum-samples.mjs` | Ferramenta de preparação das amostras |
| `scripts/lib/wav.mjs` | Leitura/escrita e processamento de WAV |
| `public/audio/drums/**` | WAVs preparados e commitados |

---

## Task 1: Estado v3 e metadados de áudio

**Files:**
- Modify: `src/domain.js`
- Modify: `src/domain.test.js`
- Modify: `src/lib/storage.js`
- Modify: `src/lib/storage.test.js`
- Modify: `src/lib/backup.js`
- Modify: `src/lib/backup.test.js`

**Interfaces:**
- Consumes: `clampBpm`, `clampVolume`, `TIME_SIGNATURES` de `src/lib/metronome.js`.
- Produces: `APP_VERSION = 3`;
  `AUDIO_MODES = [{ id: "original", … }, { id: "follow", … }]`;
  `createAudioTrack(input) -> AudioTrack`;
  `normalizeAudioTrack(input) -> AudioTrack|null`;
  `normalizeMetronome` devolve também `grooveId`, `audioTrackId`,
  `audioTrackName`, `audioTrackMode`, `drumVolume`, `countInBars`;
  `AppState.audioTracks: AudioTrack[]`;
  `parseBackupFile(text)` devolve `audioTracks: number`.

- [ ] **Step 1: Escrever os testes que falham**

Em `src/domain.test.js`:

```js
test("estado v3 cria e normaliza metadados de faixa de áudio", () => {
  assert.equal(APP_VERSION, 3);

  const track = createAudioTrack({
    name: "  Playback do ensaio  ",
    originalBpm: 96,
    durationSec: 214,
    size: 4821000,
    type: "audio/mpeg",
  });

  assert.match(track.id, /^aud_/);
  assert.equal(track.name, "Playback do ensaio");
  assert.equal(track.originalBpm, 96);
  assert.equal(track.timeSignature, "4/4");
  assert.equal(track.mode, "original");

  const state = createEmptyState();
  assert.deepEqual(state.audioTracks, []);
  assert.equal(state.version, 3);
});

test("normalizeState migra v2 sem audioTracks e preserva a faixa", () => {
  const migrated = normalizeState({
    version: 2,
    settings: {},
    routines: [],
    sessions: [],
    pieces: [],
  });
  assert.deepEqual(migrated.audioTracks, []);
  assert.equal(migrated.version, 3);

  const withTrack = normalizeState({
    version: 2,
    settings: {},
    routines: [],
    sessions: [],
    audioTracks: [
      { id: "aud_1", name: "Base", originalBpm: 100, size: 10 },
      { id: "", name: "inválida", originalBpm: 100 },
    ],
  });
  assert.equal(withTrack.audioTracks.length, 1);
  assert.equal(withTrack.audioTracks[0].name, "Base");
});

test("normalizeMetronome guarda o acompanhamento e a contagem", () => {
  const session = createPracticeSession({
    minutes: 5,
    metronome: {
      bpm: 92,
      signature: "4/4",
      volume: 0.6,
      grooveId: "jazz-swing",
      drumVolume: 0.7,
      countInBars: 1,
    },
  });

  assert.equal(session.metronome.grooveId, "jazz-swing");
  assert.equal(session.metronome.drumVolume, 0.7);
  assert.equal(session.metronome.countInBars, 1);
  assert.equal(session.metronome.audioTrackMode, "original");

  const legacy = createPracticeSession({
    minutes: 5,
    metronome: { bpm: 80, signature: "4/4", volume: 0.8 },
  });
  assert.equal(legacy.metronome.grooveId, null);
  assert.equal(legacy.metronome.countInBars, 0);
});
```

Em `src/lib/backup.test.js`:

```js
test("backup inclui metadados de áudio e informa a contagem", () => {
  const payload = createBackupPayload({
    ...createEmptyState(),
    audioTracks: [
      {
        id: "aud_1",
        name: "Base",
        originalBpm: 100,
        timeSignature: "4/4",
        mode: "follow",
        durationSec: 120,
        size: 2048,
        type: "audio/mpeg",
        createdAt: new Date().toISOString(),
      },
    ],
  });

  assert.equal(payload.data.audioTracks.length, 1);
  assert.equal("blob" in payload.data.audioTracks[0], false);

  const parsed = parseBackupFile(JSON.stringify(payload));
  assert.equal(parsed.audioTracks, 1);
});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `export PATH="$HOME/.local/node/bin:$PATH" && npm test`
Expected: FAIL porque `APP_VERSION` ainda é 2 e `createAudioTrack` não existe.

- [ ] **Step 3: Implementar no domínio**

Em `src/domain.js`, mudar `APP_VERSION` para `3`, adicionar o typedef
`AudioTrack` e as funções. Regras exatas:

`normalizeAudioTrack` devolve `null` quando falta `id` ou quando `name` fica
vazio depois de `trim`, ou quando `originalBpm` não é finito. Caso contrário:

```js
{
  id,
  name: name.slice(0, 80),
  originalBpm: Math.min(220, Math.max(40, Math.round(originalBpm))),
  timeSignature: TIME_SIGNATURES.some((e) => e.id === input.timeSignature)
    ? input.timeSignature
    : "4/4",
  mode: input.mode === "follow" ? "follow" : "original",
  durationSec: Number.isFinite(duration) && duration > 0 ? Math.round(duration) : 0,
  size: Number.isFinite(size) && size > 0 ? Math.round(size) : 0,
  type: String(input.type ?? ""),
  createdAt: input.createdAt || new Date().toISOString(),
}
```

`createAudioTrack` usa `createId("aud")` e as mesmas regras.
`normalizeMetronome` acrescenta os campos novos. `countInBars` é `1` somente
quando há `grooveId` e o valor não é explicitamente `0`; sem groove é sempre
`0`. `drumVolume` usa `clampVolume` com padrão `0.7`.

Em `createEmptyState`, incluir `audioTracks: []`. Em `isValidState`, aceitar
`audioTracks` ausente (v1/v2); quando presente, exigir array e cada item com
`id` e `name` strings. Em `normalizeState`, mapear
`(state.audioTracks ?? []).map(normalizeAudioTrack).filter(Boolean)`.

Em `src/lib/storage.js`, atualizar o comentário de `migrateState` para
“Versão 2 → 3: cria `audioTracks` e os campos novos do metrônomo”.

Em `src/lib/backup.js`, acrescentar `audioTracks: state.audioTracks ?? []` em
`createBackupPayload` e `audioTracks: state.audioTracks.length` no retorno de
`parseBackupFile`.

- [ ] **Step 4: Rodar e ver passar**

Run: `npm test`
Expected: PASS. Se algum teste antigo comparar `version` com `2`, trocar a
constante literal por `APP_VERSION` (não mudar a expectativa para 2).

- [ ] **Step 5: Commit**

```bash
git add src/domain.js src/domain.test.js src/lib/storage.js src/lib/storage.test.js src/lib/backup.js src/lib/backup.test.js
git commit -m "feat: estado v3 com metadados de áudio"
```

---

## Task 2: IndexedDB compartilhado e módulo de faixas

**Files:**
- Create: `src/lib/mediaDb.js`
- Create: `src/lib/audioTracks.js`
- Create: `src/lib/audioTracks.test.js`
- Modify: `src/lib/attachments.js`

**Interfaces:**
- Produces: `MEDIA_DB_NAME = "12notas"`, `MEDIA_DB_VERSION = 2`,
  `ATTACHMENTS_STORE = "attachments"`, `AUDIO_STORE = "audioTracks"`,
  `isMediaStorageAvailable() -> boolean`,
  `openMediaDatabase() -> Promise<IDBDatabase>`,
  `runStoreTransaction(db, storeName, mode, action) -> Promise<unknown>`.
- Produces: `AUDIO_MAX_BYTES = 25 * 1024 * 1024`, `MIN_AUDIO_BPM = 40`,
  `MAX_AUDIO_BPM = 220`, `AUDIO_EXTENSIONS`,
  `validateAudioFile(file) -> {ok:true}|{ok:false,error}`,
  `validateAudioMetadata({name, originalBpm}) -> idem`,
  `saveAudioTrack(file, {id} = {}) -> Promise<{ok:true,track}|{ok:false,error}>`,
  `loadAudioTrack(id) -> Promise<{ok:true,blob}|{ok:false,error}>`,
  `deleteAudioTrack(id) -> Promise<{ok:boolean}>`,
  `clearAudioTracks() -> Promise<{ok:boolean}>`,
  `followRate(originalBpm, targetBpm) -> number`,
  `getRateWarning(rate) -> string|null`,
  `getPlaybackPlan({mode, originalBpm, targetBpm, pitchSupported}) ->
   {rate:number, preservesPitch:boolean, warning:string|null}`,
  `supportsPitchPreservation(target?) -> boolean`.

- [ ] **Step 1: Escrever os testes que falham**

`src/lib/audioTracks.test.js`:

```js
import test from "node:test";
import assert from "node:assert/strict";

import {
  AUDIO_MAX_BYTES,
  clearAudioTracks,
  deleteAudioTrack,
  followRate,
  getPlaybackPlan,
  getRateWarning,
  loadAudioTrack,
  saveAudioTrack,
  supportsPitchPreservation,
  validateAudioFile,
  validateAudioMetadata,
} from "./audioTracks.js";
import { MEDIA_DB_VERSION } from "./mediaDb.js";

test("validateAudioFile aceita áudio comum até 25 MB", () => {
  assert.deepEqual(
    validateAudioFile({ name: "base.mp3", type: "audio/mpeg", size: 1024 }),
    { ok: true },
  );
  assert.deepEqual(
    validateAudioFile({ name: "base.flac", type: "", size: 1024 }),
    { ok: true },
  );
});

test("validateAudioFile recusa tipo, vazio e grande demais", () => {
  assert.equal(validateAudioFile({ name: "a.txt", type: "text/plain", size: 10 }).ok, false);
  assert.equal(validateAudioFile({ name: "a.mp3", type: "audio/mpeg", size: 0 }).ok, false);
  assert.equal(
    validateAudioFile({ name: "a.mp3", type: "audio/mpeg", size: AUDIO_MAX_BYTES + 1 }).ok,
    false,
  );
});

test("validateAudioMetadata exige nome e BPM entre 40 e 220", () => {
  assert.deepEqual(validateAudioMetadata({ name: "Base", originalBpm: 96 }), { ok: true });
  assert.equal(validateAudioMetadata({ name: "  ", originalBpm: 96 }).ok, false);
  assert.equal(validateAudioMetadata({ name: "Base", originalBpm: 39 }).ok, false);
  assert.equal(validateAudioMetadata({ name: "Base", originalBpm: 221 }).ok, false);
});

test("followRate limita a taxa entre 0,5 e 2 e avisa fora da faixa segura", () => {
  assert.equal(followRate(96, 120), 1.25);
  assert.equal(followRate(100, 250), 2);
  assert.equal(followRate(100, 20), 0.5);
  assert.equal(getRateWarning(1.25), null);
  assert.match(getRateWarning(0.6), /fora da faixa/);
});

test("getPlaybackPlan cai para o tempo original sem preservação de tom", () => {
  const plan = getPlaybackPlan({
    mode: "follow",
    originalBpm: 96,
    targetBpm: 120,
    pitchSupported: false,
  });

  assert.deepEqual(plan, {
    rate: 1,
    preservesPitch: false,
    warning: "Este navegador não preserva o tom; a faixa vai tocar no tempo original.",
  });
});

test("getPlaybackPlan segue o metrônomo com tom preservado", () => {
  const plan = getPlaybackPlan({
    mode: "follow",
    originalBpm: 96,
    targetBpm: 120,
    pitchSupported: true,
  });

  assert.equal(plan.rate, 1.25);
  assert.equal(plan.preservesPitch, true);
  assert.equal(plan.warning, null);

  assert.deepEqual(
    getPlaybackPlan({ mode: "original", originalBpm: 96, targetBpm: 120, pitchSupported: true }),
    { rate: 1, preservesPitch: false, warning: null },
  );
});

test("supportsPitchPreservation detecta as duas propriedades", () => {
  assert.equal(supportsPitchPreservation({ preservesPitch: true }), true);
  assert.equal(supportsPitchPreservation({ webkitPreservesPitch: true }), true);
  assert.equal(supportsPitchPreservation({}), false);
  assert.equal(supportsPitchPreservation(null), false);
});

test("o abridor de mídia usa a versão 2", () => {
  assert.equal(MEDIA_DB_VERSION, 2);
});

test("sem IndexedDB, guardar e ler faixa devolvem erro claro", async () => {
  const saved = await saveAudioTrack(
    { name: "base.mp3", type: "audio/mpeg", size: 10 },
    { id: "aud_1" },
  );
  assert.equal(saved.ok, false);
  assert.match(saved.error, /navegador/);

  const loaded = await loadAudioTrack("aud_1");
  assert.equal(loaded.ok, false);
  assert.match(loaded.error, /encontrado|navegador/);

  assert.deepEqual(await deleteAudioTrack("aud_1"), { ok: false });
  assert.deepEqual(await clearAudioTracks(), { ok: false });
});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm test`
Expected: FAIL porque os módulos não existem.

- [ ] **Step 3: Criar `mediaDb.js` e refatorar `attachments.js`**

`openMediaDatabase` abre `12notas` na versão 2. No `onupgradeneeded`, cria
`attachments` (se ainda não existir) e `audioTracks` com `keyPath: "id"`.
`runStoreTransaction` é a cópia do helper que hoje vive em `attachments.js`
(inclusive o desembrulho de `IDBRequest.result`).

Em `attachments.js`, remover `DB_NAME`, `DB_VERSION`, `openDatabase` e
`runTransaction`; importar `openMediaDatabase` e `runStoreTransaction` do novo
módulo. Manter `isAttachmentStorageAvailable` como reexportação de
`isMediaStorageAvailable`. As funções públicas e mensagens existentes não mudam.

- [ ] **Step 4: Criar `audioTracks.js`**

Regras:

- `validateAudioFile`: aceita `file.type.startsWith("audio/")` **ou** extensão
  em `AUDIO_EXTENSIONS`; recusa vazio e acima de 25 MB com mensagens que citam
  “áudio” e “25 MB”.
- `validateAudioMetadata`: nome `trim` de 1 a 80; BPM inteiro de 40 a 220.
- `saveAudioTrack`: valida o arquivo, usa `options.id || createId("aud")`,
  grava `{ id, blob: file, updatedAt }` em `audioTracks` e devolve
  `{ ok: true, track: { id, size, type } }`.
- `loadAudioTrack`: lê o registro; ausência devolve
  `{ ok: false, error: "O arquivo de áudio não foi encontrado neste aparelho." }`.
- `followRate`: `Math.min(2, Math.max(0.5, targetBpm / originalBpm))`.
- `getRateWarning`: devolve aviso quando `rate < 0.67` ou `rate > 1.5`.
- `getPlaybackPlan`: exatamente as três ramificações testadas; no modo
  `follow` sem suporte, `rate` é `1` e o aviso é a frase do teste.
- `supportsPitchPreservation`: devolve `false` para `null`/não-objeto; senão
  testa `"preservesPitch" in target || "webkitPreservesPitch" in target`.
  Padrão: `globalThis.HTMLMediaElement?.prototype`.

- [ ] **Step 5: Rodar e ver passar**

Run: `npm test`
Expected: PASS, incluindo os testes antigos de `attachments`.

- [ ] **Step 6: Commit**

```bash
git add src/lib/mediaDb.js src/lib/audioTracks.js src/lib/audioTracks.test.js src/lib/attachments.js
git commit -m "feat: armazenamento local de faixas de áudio"
```

---

## Task 3: Amostras CC0 preparadas

**Files:**
- Create: `scripts/drum-samples.manifest.json`
- Create: `scripts/lib/wav.mjs`
- Create: `scripts/lib/wav.test.mjs`
- Create: `scripts/prepare-drum-samples.mjs`
- Create: `public/audio/drums/**/*.wav` (gerados)
- Modify: `docs/LICENCAS.md`

**Interfaces:**
- Produces: arquivos `public/audio/drums/<kit>/<inst>_v<1..3>_rr<1..2>.wav`.
- Produces em `scripts/lib/wav.mjs`:
  `decodeWav(arrayBuffer) -> {sampleRate, samples: Float32Array}`,
  `encodeWav(samples, sampleRate) -> Uint8Array`,
  `trimLeadingSilence(samples, threshold = 0.002) -> Float32Array`,
  `limitDuration(samples, sampleRate, maxSeconds) -> Float32Array`,
  `applyFadeOut(samples, sampleRate, fadeSeconds = 0.01) -> Float32Array`,
  `applyGain(samples, gain) -> Float32Array`.

- [ ] **Step 1: Escrever o teste do processamento WAV**

`scripts/lib/wav.test.mjs`:

```js
import test from "node:test";
import assert from "node:assert/strict";

import {
  applyFadeOut,
  applyGain,
  limitDuration,
  trimLeadingSilence,
} from "./wav.mjs";

test("trimLeadingSilence corta só o silêncio inicial", () => {
  const input = Float32Array.from([0, 0, 0, 0.5, -0.5]);
  assert.deepEqual(Array.from(trimLeadingSilence(input, 0.001)), [0.5, -0.5]);
});

test("limitDuration limita pelo tempo máximo", () => {
  const input = new Float32Array(100);
  assert.equal(limitDuration(input, 10, 2).length, 20);
});

test("applyFadeOut zera o fim e preserva o início", () => {
  const out = applyFadeOut(Float32Array.from([1, 1, 1, 1]), 4, 0.5);
  assert.equal(out[0], 1);
  assert.ok(Math.abs(out[3]) < 0.01);
});

test("applyGain multiplica sem passar de 1", () => {
  const out = applyGain(Float32Array.from([0.5, 1, -1]), 1.5);
  assert.equal(out[0], 0.75);
  assert.equal(out[1], 1);
  assert.equal(out[2], -1);
});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm test`
Expected: FAIL com `Cannot find module './wav.mjs'`.

- [ ] **Step 3: Implementar `scripts/lib/wav.mjs`**

`decodeWav` percorre os chunks `RIFF`/`fmt `/`data`, aceita PCM 16 bits, mistura
canais para mono e normaliza para `[-1, 1]`. `encodeWav` escreve cabeçalho
RIFF/WAVE, `fmt ` PCM 16 bits mono e `data`. `trimLeadingSilence` procura a
primeira amostra com `Math.abs(sample) > threshold` e devolve uma cópia a partir
dela. `limitDuration` corta em `Math.round(sampleRate * maxSeconds)`.
`applyFadeOut` aplica rampa linear nos últimos `sampleRate * fadeSeconds`
quadros. `applyGain` multiplica e limita a `[-1, 1]`.

- [ ] **Step 4: Rodar e ver passar**

Run: `npm test`
Expected: PASS nos quatro testes de WAV.

- [ ] **Step 5: Criar o manifesto**

`scripts/drum-samples.manifest.json` (conteúdo exato; o script expande
`{layer}` e `{rr}`):

```json
{
  "maxTotalBytes": 5242880,
  "brush": {
    "baseUrl": "https://raw.githubusercontent.com/sfzinstruments/karoryfer.swirly-drums/main/Samples",
    "instruments": {
      "kick": { "folder": "cajon_kick", "pattern": "cajon_kick_vl{layer}_rr{rr}_front.wav", "layers": [3, 6, 9], "rrs": [1, 2] },
      "snare": { "folder": "snare_main", "pattern": "snare_hit_vl{layer}_rr{rr}_top.wav", "layers": [3, 6, 9], "rrs": [1, 2] },
      "ride": { "folder": "ride", "pattern": "ride_vl{layer}_rr{rr}.wav", "layers": [3, 6, 9], "rrs": [1, 2] },
      "hatClosed": { "folder": "hat_closed", "pattern": "hh_closed_vl{layer}_rr{rr}.wav", "layers": [3, 6, 9], "rrs": [1, 2] },
      "hatFoot": { "folder": "hat_foot", "pattern": "hh_foot_vl{layer}_rr{rr}.wav", "layers": [3, 6, 9], "rrs": [1, 2] },
      "crash": { "folder": "crash", "pattern": "crash_vl{layer}_rr{rr}.wav", "layers": [3, 6, 9], "rrs": [1] }
    }
  },
  "stick": {
    "baseUrl": "https://raw.githubusercontent.com/sfzinstruments/virtuosity_drums/master/Samples/lofi",
    "instruments": {
      "kick": { "folder": "kick", "pattern": "lofi_kick_snoff_vl{layer}_rr{rr}.flac", "layers": [2, 3, 4], "rrs": [1, 2] },
      "snare": { "folder": "snare", "pattern": "lofi_snare_center_vl{layer}.flac", "layers": [2, 8, 14], "rrs": [1] },
      "hatClosed": { "folder": "hh", "pattern": "lofi_hh_closed_vl{layer}_rr{rr}.flac", "layers": [2, 3, 4], "rrs": [1, 2] },
      "hatOpen": { "folder": "hh", "pattern": "lofi_hh_open_vl{layer}_rr{rr}.flac", "layers": [2, 3, 4], "rrs": [1] },
      "hatFoot": { "folder": "hh", "pattern": "lofi_hh_pedal_vl{layer}_rr{rr}.flac", "layers": [2, 3, 4], "rrs": [1] },
      "ride": { "folder": "ride", "pattern": "lofi_ride_ride_vl{layer}_rr{rr}.flac", "layers": [1, 2, 3], "rrs": [1, 2] },
      "crash": { "folder": "crash", "pattern": "lofi_crash_crash_vl{layer}_rr{rr}.flac", "layers": [1, 2, 3], "rrs": [1] }
    }
  },
  "shared": {
    "baseUrl": "https://raw.githubusercontent.com/sfzinstruments/virtuosity_drums/master/Samples/lofi",
    "instruments": {
      "crossstick": { "folder": "snare", "pattern": "lofi_snare_crossstick_vl{layer}.flac", "layers": [2, 9, 16], "rrs": [1] }
    }
  }
}
```

- [ ] **Step 6: Implementar o script de preparação**

`scripts/prepare-drum-samples.mjs`:

1. Lê o manifesto e aceita `--only brush|stick|shared` e `--force`.
2. Para cada instrumento/camada/rr, baixa a URL e grava num diretório temporário.
3. Normaliza com `afconvert -f WAVE -d LEI16@44100 -c 1 <entrada> <saída>`.
4. Lê o WAV com `decodeWav` e aplica, nesta ordem:
   `trimLeadingSilence`, `limitDuration`, `applyFadeOut(…, 0.01)`,
   `applyGain`.
5. Grava em `public/audio/drums/<kit>/<inst>_v<índice+1>_rr<rr>.wav`.
   `v1` = camada mais leve, `v3` = mais forte. Instrumentos com um único rr
   geram só `_rr1`.
6. Configuração por instrumento (segundos e ganho):
   `kick 0.35/0.9`, `snare 0.5/0.9`, `crossstick 0.3/0.9`,
   `hatClosed 0.25/0.7`, `hatOpen 0.6/0.7`, `hatFoot 0.25/0.7`,
   `ride 1.2/0.8`, `crash 2.0/0.8`.
7. No fim, imprime `N amostras · X MB`. Se `X > maxTotalBytes`, sai com código
   1 e mensagem para reduzir round-robins de pratos.

Executar:

```bash
export PATH="$HOME/.local/node/bin:$PATH"
node scripts/prepare-drum-samples.mjs
```

Expected: `66 amostras · ... MB` com total ≤ 5 MB. Se `afconvert` falhar num
FLAC, conferir se o arquivo existe na URL e repetir; não trocar a licença.

- [ ] **Step 7: Registrar as licenças**

Em `docs/LICENCAS.md`, adicionar à tabela:

```md
| Swirly Drums | Amostras de bateria (one-shots) | github.com/sfzinstruments/karoryfer.swirly-drums | CC0 1.0 | 08/11/2026 |
| Virtuosity Drums | Amostras de bateria (one-shots) | github.com/sfzinstruments/virtuosity_drums | CC0 1.0 | 08/11/2026 |
```

E uma nota: “O crossstick da bossa vem do Virtuosity Drums e é compartilhado
entre os dois kits. Nenhum loop ou trecho musical é usado.”

- [ ] **Step 8: Verificar e commitar**

Run: `npm test && npm run lint && npm run build`
Expected: PASS. Conferir com `du -sh public/audio/drums` que o total é ≤ 5 MB.

```bash
git add scripts/drum-samples.manifest.json scripts/lib/wav.mjs scripts/lib/wav.test.mjs scripts/prepare-drum-samples.mjs public/audio/drums docs/LICENCAS.md
git commit -m "feat: amostras de bateria CC0 preparadas"
```

---

## Task 4: Catálogo de grooves e sequenciador puro

**Files:**
- Create: `src/data/grooveCatalog.js`
- Create: `src/data/grooveCatalog.test.js`
- Create: `src/lib/groove.js`
- Create: `src/lib/groove.test.js`

**Interfaces:**
- Produces: `GROOVES` (6 itens), `GROOVE_IDS`, `getGroove(id) -> Groove|null`.
- Produces em `src/lib/groove.js`:
  `applySwing(at, swing) -> number`,
  `humanize(event, barIndex, eventIndex, kit) ->
   {offsetSec:number, velocityFactor:number}`,
  `getGrooveEventsForBeat(grooveId, barIndex, beatIndex) ->
   Array<{inst:string, offsetBeats:number, vel:number, accent:boolean}>`,
  `suggestGrooveForLevada(levada) -> string|null`.

- [ ] **Step 1: Escrever os testes que falham**

`src/data/grooveCatalog.test.js`:

```js
import test from "node:test";
import assert from "node:assert/strict";

import { GROOVES, GROOVE_IDS, getGroove } from "./grooveCatalog.js";

test("catálogo tem seis grooves 4/4 com BPM e padrão válidos", () => {
  assert.equal(GROOVES.length, 6);
  assert.deepEqual(GROOVE_IDS, [
    "jazz-swing",
    "blues-shuffle",
    "bossa-nova",
    "rock-backbeat",
    "pop-backbeat",
    "pop-ballad",
  ]);

  for (const groove of GROOVES) {
    assert.equal(groove.timeSignature, "4/4");
    assert.ok(groove.bpm.min >= 40 && groove.bpm.max <= 220);
    assert.ok(groove.bpm.default >= groove.bpm.min);
    assert.ok(groove.bpm.default <= groove.bpm.max);
    assert.ok(groove.pattern.length > 0);
    assert.equal(getGroove(groove.id)?.id, groove.id);
  }
});
```

`src/lib/groove.test.js`:

```js
import test from "node:test";
import assert from "node:assert/strict";

import {
  applySwing,
  getGrooveEventsForBeat,
  humanize,
  suggestGrooveForLevada,
} from "./groove.js";

test("applySwing desloca só o contratempo de colcheia", () => {
  assert.equal(applySwing(0, 0.66), 0);
  assert.equal(applySwing(1, 0.66), 1);
  assert.ok(Math.abs(applySwing(1.5, 0.66) - 1.66) < 1e-9);
});

test("getGrooveEventsForBeat devolve offsets dentro do tempo", () => {
  for (const id of ["jazz-swing", "blues-shuffle", "bossa-nova", "rock-backbeat", "pop-backbeat", "pop-ballad"]) {
    for (let beat = 0; beat < 4; beat += 1) {
      const events = getGrooveEventsForBeat(id, 0, beat);
      assert.ok(events.length > 0, `${id} tempo ${beat}`);
      for (const event of events) {
        assert.ok(event.offsetBeats >= 0 && event.offsetBeats < 1);
        assert.ok(event.vel > 0 && event.vel <= 1);
        assert.equal(typeof event.inst, "string");
      }
    }
  }
});

test("jazz aplica swing no contratempo", () => {
  const events = getGrooveEventsForBeat("jazz-swing", 0, 1);
  assert.ok(events.some((event) => event.offsetBeats > 0.6));
});

test("humanize é determinístico e respeita os limites do kit", () => {
  const first = humanize({ inst: "ride", vel: 0.6 }, 3, 7, "brush");
  const again = humanize({ inst: "ride", vel: 0.6 }, 3, 7, "brush");
  assert.deepEqual(first, again);
  assert.ok(Math.abs(first.offsetSec) <= 0.01);
  assert.ok(first.velocityFactor >= 0.92 && first.velocityFactor <= 1.08);

  const stick = humanize({ inst: "snare", vel: 0.6 }, 3, 7, "stick");
  assert.ok(Math.abs(stick.offsetSec) <= 0.004);
  assert.ok(stick.velocityFactor >= 0.95 && stick.velocityFactor <= 1.05);
});

test("suggestGrooveForLevada mapeia estilos e ignora 3/4", () => {
  assert.equal(suggestGrooveForLevada({ style: "Jazz", timeSignature: "4/4" }), "jazz-swing");
  assert.equal(suggestGrooveForLevada({ style: "Jazz/Blues", timeSignature: "4/4" }), "jazz-swing");
  assert.equal(suggestGrooveForLevada({ style: "Blues/Boogie", timeSignature: "4/4" }), "blues-shuffle");
  assert.equal(suggestGrooveForLevada({ style: "Bossa Nova", timeSignature: "4/4" }), "bossa-nova");
  assert.equal(suggestGrooveForLevada({ style: "Rock/Blues", timeSignature: "4/4" }), "blues-shuffle");
  assert.equal(suggestGrooveForLevada({ style: "Gospel", timeSignature: "4/4" }), "rock-backbeat");
  assert.equal(suggestGrooveForLevada({ style: "Pop/Folk", timeSignature: "4/4" }), "pop-backbeat");
  assert.equal(suggestGrooveForLevada({ style: "Balada Pop", timeSignature: "4/4" }), "pop-ballad");
  assert.equal(suggestGrooveForLevada({ style: "Valsa", timeSignature: "3/4" }), null);
});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm test`
Expected: FAIL porque catálogo e funções não existem.

- [ ] **Step 3: Criar o catálogo**

Cada groove tem `{ id, name, description, kit, timeSignature, swing, bpm, bars,
pattern }`. Os nomes são exatamente: **Jazz (escovas)**, **Blues shuffle**,
**Bossa nova**, **Rock**, **Pop** e **Balada**. `pattern` usa posições em
**tempos absolutos do ciclo de 2 compassos** (0 a 8) e aceita `every` para
eventos condicionais.

Padrões (usar exatamente estes instrumentos e posições):

- `jazz-swing` (brush, swing 0.66, 92/60–160): ride em
  `0, 1, 1.5, 2, 3, 4, 5, 5.5, 6, 7`; hatFoot em `1, 3, 5, 7`; kick em
  `0, 2, 4, 6` com `vel: 0.25`; snare em `3.5, 6.5` com `vel: 0.2`; crash em
  `0` com `every: 8`.
- `blues-shuffle` (brush, swing 0.66, 88/60–140): ride em colcheias
  `0, 0.5, …, 7.5`; snare em `1, 5`; kick em `0, 2, 4, 6`; snare ghost em
  `3.5, 7.5` com `vel: 0.2`; crash em `0` com `every: 8`.
- `bossa-nova` (brush, swing 0.5, 100/70–140): ride em colcheias; crossstick
  em `0, 1.5, 3, 4.5, 6`; kick em `0, 2.5, 4, 6.5`; hatFoot em `1, 3, 5, 7`.
- `rock-backbeat` (stick, swing 0.5, 112/70–170): hatClosed em todas as
  colcheias, **exceto** `2.5` e `6.5`; hatOpen em `2.5, 6.5`; snare em `1, 5`;
  kick em `0, 2.5, 4, 6.5`; crash em `0` com `every: 8`.
- `pop-backbeat` (stick, swing 0.5, 100/60–140): hatClosed em colcheias; snare
  em `1, 5`; kick em `0, 4`; crash em `0` com `every: 8`.
- `pop-ballad` (stick, swing 0.5, 72/50–90): hatClosed em semínimas
  `0, 1, …, 7`; snare em `2, 6`; kick em `0, 2, 4, 6`.

Acorde as intensidades (`vel`) para o padrão soar musical: acentos em `0` e
`4`, contratempos entre 0.35 e 0.55, backbeat entre 0.7 e 0.85.

- [ ] **Step 4: Implementar `groove.js`**

- `applySwing(at, swing)`: se `Math.abs(at % 1 - 0.5) < 1e-9`, devolve
  `Math.floor(at) + swing`; senão, `at`.
- `getGrooveEventsForBeat`: pega o groove, `cycleBar = barIndex % bars`,
  `barStart = cycleBar * 4`, filtra eventos com
  `barStart + beatIndex <= swungAt < barStart + beatIndex + 1` e
  `!event.every || barIndex % event.every === 0`. Devolve
  `{ inst, offsetBeats: swungAt - (barStart + beatIndex), vel, accent }`.
- `humanize`: hash determinístico de `(barIndex, eventIndex)`; `brush` usa
  `offsetSec` em `[-0.01, 0.01]` e `velocityFactor` em `[0.92, 1.08]`; os
  demais kits usam `[-0.004, 0.004]` e `[0.95, 1.05]`.
- `suggestGrooveForLevada`: `timeSignature !== "4/4"` → `null`. Senão, na
  ordem: bossa/samba/latin → `bossa-nova`; jazz/stride → `jazz-swing`;
  blues/boogie → `blues-shuffle`; balada/solo piano → `pop-ballad`;
  rock/reggae/gospel/funk → `rock-backbeat`; pop/folk/marcha → `pop-backbeat`;
  resto → `null`.

- [ ] **Step 5: Rodar e ver passar**

Run: `npm test`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src/data/grooveCatalog.js src/data/grooveCatalog.test.js src/lib/groove.js src/lib/groove.test.js
git commit -m "feat: catálogo de grooves e sequenciador"
```

---

## Task 5: Carregador de kit e tocador de bateria

**Files:**
- Create: `src/lib/drumKit.js`
- Create: `src/lib/drumKit.test.js`
- Create: `src/lib/drumPlayer.js`
- Create: `src/lib/drumPlayer.test.js`

**Interfaces:**
- Produces em `drumKit.js`:
  `DRUM_SAMPLE_MANIFEST` (layers/rrs por kit/instrumento),
  `getDrumSampleUrl(kit, inst, layer, rr, baseUrl?) -> string`,
  `pickSample({kit, inst, velocity, barIndex, eventIndex}) -> string`,
  `loadDrumKit(kit, context, {fetchImpl, baseUrl}?) ->
   Promise<{ok:true, buffers:Map<string, AudioBuffer>}|{ok:false,error:string}>`,
  `clearDrumKitCache() -> void`.
- Produces em `drumPlayer.js`: `buildBeatEvents({grooveId, barIndex, beatIndex,
  kit}) -> Array<{file, offsetSec, vel, playbackRate}>` e a classe
  `DrumPlayer` com `load()`, `setGroove(id)`, `setVolume(v)`, `scheduleBeat(time,
  beatIndex, secondsPerBeat, barIndex)`, `stop()`, `dispose()`.

- [ ] **Step 1: Escrever os testes que falham**

`src/lib/drumKit.test.js`:

```js
import test from "node:test";
import assert from "node:assert/strict";

import {
  getDrumSampleUrl,
  loadDrumKit,
  pickSample,
} from "./drumKit.js";

test("getDrumSampleUrl respeita a base e o nome do arquivo", () => {
  assert.equal(
    getDrumSampleUrl("brush", "kick", 1, 2, "/app/"),
    "/app/audio/drums/brush/kick_v1_rr2.wav",
  );
});

test("pickSample escolhe camada pela intensidade e rr estável", () => {
  const soft = pickSample({ kit: "brush", inst: "kick", velocity: 0.2, barIndex: 0, eventIndex: 0 });
  assert.match(soft, /kick_v1_rr[12]\.wav$/);

  const hard = pickSample({ kit: "brush", inst: "kick", velocity: 0.95, barIndex: 0, eventIndex: 0 });
  assert.match(hard, /kick_v3_rr[12]\.wav$/);

  const inputs = { kit: "brush", inst: "snare", velocity: 0.6, barIndex: 4, eventIndex: 9 };
  assert.equal(pickSample(inputs), pickSample(inputs));
});

test("loadDrumKit sem contexto de áudio devolve erro", async () => {
  const result = await loadDrumKit("brush", null);
  assert.equal(result.ok, false);
  assert.match(result.error, /áudio/);
});
```

`src/lib/drumPlayer.test.js`:

```js
import test from "node:test";
import assert from "node:assert/strict";

import { buildBeatEvents } from "./drumPlayer.js";

test("buildBeatEvents devolve arquivos do kit e deslocamentos pequenos", () => {
  const events = buildBeatEvents({
    grooveId: "rock-backbeat",
    barIndex: 0,
    beatIndex: 1,
    kit: "stick",
  });

  assert.ok(events.length > 0);
  for (const event of events) {
    assert.match(event.file, /^\/?audio\/drums\/stick\//);
    assert.ok(Math.abs(event.offsetSec) <= 0.004);
    assert.ok(event.vel > 0 && event.vel <= 1);
    assert.ok(event.playbackRate >= 0.95 && event.playbackRate <= 1.05);
  }
});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm test`
Expected: FAIL porque os módulos não existem.

- [ ] **Step 3: Implementar `drumKit.js`**

`DRUM_SAMPLE_MANIFEST` espelha os arquivos gerados na Tarefa 3:

```js
{
  brush: { kick: { layers: 3, rrs: 2 }, snare: { layers: 3, rrs: 2 },
           ride: { layers: 3, rrs: 2 }, hatClosed: { layers: 3, rrs: 2 },
           hatFoot: { layers: 3, rrs: 2 }, crash: { layers: 3, rrs: 1 } },
  stick: { kick: { layers: 3, rrs: 2 }, snare: { layers: 3, rrs: 1 },
           hatClosed: { layers: 3, rrs: 2 }, hatOpen: { layers: 3, rrs: 1 },
           hatFoot: { layers: 3, rrs: 1 }, ride: { layers: 3, rrs: 2 },
           crash: { layers: 3, rrs: 1 } },
  shared: { crossstick: { layers: 3, rrs: 1 } },
}
```

`getDrumSampleUrl` normaliza a base (`baseUrl` explícito ou
`import.meta.env?.BASE_URL` ou `"/"`) e devolve
`<base>audio/drums/<kit>/<inst>_v<layer>_rr<rr>.wav` sem barras duplas.
`pickSample` escolhe a camada por `vel <= 0.45 ? 1 : vel <= 0.75 ? 2 : 3`,
limitada a `layers`, e o rr por hash determinístico de
`(barIndex, eventIndex) % rrs + 1`.
`loadDrumKit` sem `context` devolve erro “Não foi possível preparar o áudio da
bateria.”; com contexto, baixa em paralelo todos os arquivos do kit **e** do
pool `shared`, decodifica com `context.decodeAudioData` e devolve um `Map`
cujo valor é `{ buffer, layers, rrs }` por instrumento. Cache em memória por
kit; erro limpa o cache e devolve `{ ok: false, error }`.

- [ ] **Step 4: Implementar `drumPlayer.js`**

`buildBeatEvents` chama `getGrooveEventsForBeat`, `humanize` (com
`eventIndex + beatIndex * 16`) e `pickSample`, e devolve
`{ file, offsetSec, vel, playbackRate: velocityFactor }`.

`DrumPlayer` guarda `context`, `kit`, `grooveId`, `volume`, `buffers` e um
`Set` de fontes. `load()` chama `loadDrumKit` e guarda o `Map`.
`scheduleBeat` percorre `buildBeatEvents`, pega o buffer pelo `inst`, cria
`BufferSourceNode` + `GainNode`, aplica
`gain.gain.value = event.vel * this.volume`, `source.playbackRate.value =
event.playbackRate`, conecta ao destino e agenda em
`time + event.offsetBeats * secondsPerBeat + event.offsetSec`. Guarda cada
fonte no `Set` e remove no `onended`. `stop()` chama `stop()` em todas as
fontes e limpa o `Set`; `dispose()` chama `stop()` e descarta os buffers.

- [ ] **Step 5: Rodar e ver passar**

Run: `npm test`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src/lib/drumKit.js src/lib/drumKit.test.js src/lib/drumPlayer.js src/lib/drumPlayer.test.js
git commit -m "feat: carregador e tocador de bateria"
```

---

## Task 6: Motor do metrônomo com bateria e contagem

**Files:**
- Modify: `src/lib/metronome.js`
- Modify: `src/lib/metronome.test.js`

**Interfaces:**
- Produces: `normalizeCountInBars(value, hasGroove) -> 0|1`,
  `getDrumBarIndex(barIndex, countInBars) -> number|null`.
- `MetronomeEngine` aceita no construtor
  `{onBeat, onScheduleBeat, onStop, onError}`.
- `start`/`update` aceitam `drumVolume`, `grooveId`, `countInBars`.
- `ensureContext() -> Promise<AudioContext|null>`.
- `onScheduleBeat(time, beatIndex, secondsPerBeat, drumBarIndex)` é chamado só
  fora da contagem; `onBeat(beat, isAccent, {countIn})` informa a tela.

- [ ] **Step 1: Escrever os testes que falham**

Adicionar em `src/lib/metronome.test.js`:

```js
test("normalizeCountInBars liga a contagem só com bateria", () => {
  assert.equal(normalizeCountInBars(undefined, true), 1);
  assert.equal(normalizeCountInBars(0, true), 0);
  assert.equal(normalizeCountInBars(1, true), 1);
  assert.equal(normalizeCountInBars(1, false), 0);
});

test("getDrumBarIndex esconde a bateria durante a contagem", () => {
  assert.equal(getDrumBarIndex(0, 1), null);
  assert.equal(getDrumBarIndex(1, 1), 0);
  assert.equal(getDrumBarIndex(2, 1), 1);
  assert.equal(getDrumBarIndex(0, 0), 0);
  assert.equal(getDrumBarIndex(3, 0), 3);
});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm test`
Expected: FAIL com `normalizeCountInBars is not a function`.

- [ ] **Step 3: Implementar as funções e o gancho**

Em `metronome.js`:

- `normalizeCountInBars(value, hasGroove)`: `hasGroove && Number(value) !== 0
  ? 1 : 0`. Ausente + groove = 1; explícito 0 = 0.
- `getDrumBarIndex(barIndex, countInBars)`: `barIndex < countInBars ? null :
  barIndex - countInBars`.
- Construtor: novos campos `onScheduleBeat`, `onStop`, `onError`,
  `drumVolume = 0.7`, `grooveId = null`, `countInBars = 0`, `barIndex = 0`.
- Extrair `ensureContext()` de `start`; `start` chama `ensureContext`, reseta
  `barIndex = 0` e `beat = 0`, guarda os campos novos.
- `update` aceita `drumVolume`, `grooveId`, `countInBars`; não reinicia o
  relógio ao trocar groove.
- `tick`: calcula `const seconds = secondsPerBeat(this.bpm)` e
  `const isCountIn = this.barIndex < this.countInBars`. Agenda o clique,
  chama `onScheduleBeat` só quando `!isCountIn && this.grooveId`, com
  `getDrumBarIndex(this.barIndex, this.countInBars)`. Só incrementa
  `this.barIndex` depois do último tempo do compasso.
- `queueVisualBeat` passa `{ countIn: isCountIn }` para `onBeat`.
- `stop` e `dispose` chamam `this.onStop?.()` depois de limpar cliques.

- [ ] **Step 4: Rodar e ver passar**

Run: `npm test`
Expected: PASS, incluindo os testes antigos do metrônomo.

- [ ] **Step 5: Commit**

```bash
git add src/lib/metronome.js src/lib/metronome.test.js
git commit -m "feat: motor do metrônomo com bateria e contagem"
```

---

## Task 7: Seletor de acompanhamento no metrônomo

**Files:**
- Create: `src/lib/backing.js`
- Create: `src/lib/backing.test.js`
- Create: `src/components/BackingSelector.jsx`
- Modify: `src/components/Metronome.jsx`

**Interfaces:**
- Produces em `backing.js`: `normalizeAccompaniment({
  grooveId, audioTrackId, audioTrackName, audioTrackMode }) ->
  {kind:"none"|"drum"|"track", id:string|null}` e
  `describeAccompaniment(metronome) -> string`.
- `BackingSelector` recebe `{grooves, audioTracks, value, onChange, disabled}`
  e devolve `{kind, id}`.
- `Metronome` recebe `audioTracks = []` e mantém o payload de `onChange` com
  `grooveId`, `audioTrackId`, `audioTrackName`, `audioTrackMode`,
  `drumVolume` e `countInBars`.

- [ ] **Step 1: Escrever o teste que falha**

`src/lib/backing.test.js`:

```js
import test from "node:test";
import assert from "node:assert/strict";

import { describeAccompaniment, normalizeAccompaniment } from "./backing.js";

test("normalizeAccompaniment escolhe bateria, faixa ou nada", () => {
  assert.deepEqual(normalizeAccompaniment({}), { kind: "none", id: null });
  assert.deepEqual(
    normalizeAccompaniment({ grooveId: "jazz-swing" }),
    { kind: "drum", id: "jazz-swing" },
  );
  assert.deepEqual(
    normalizeAccompaniment({ audioTrackId: "aud_1" }),
    { kind: "track", id: "aud_1" },
  );
});

test("describeAccompaniment descreve bateria e faixa", () => {
  assert.match(
    describeAccompaniment({ grooveId: "jazz-swing", bpm: 92, signature: "4/4" }),
    /Jazz \(escovas\) · 92 BPM · 4\/4/,
  );
  assert.equal(
    describeAccompaniment({
      audioTrackId: "aud_1",
      audioTrackName: "Playback",
      audioTrackMode: "follow",
    }),
    "Faixa: Playback · segue o metrônomo",
  );
  assert.equal(describeAccompaniment(null), "");
});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm test`
Expected: FAIL porque `backing.js` não existe.

- [ ] **Step 3: Implementar `backing.js`**

`normalizeAccompaniment`: faixa vence bateria quando ambos existem (o estado
novo nunca deveria ter os dois, mas a normalização precisa ser determinística).
`describeAccompaniment` usa `getGroove` para o nome; faixa sem nome usa
“Faixa sem nome”.

- [ ] **Step 4: Criar `BackingSelector.jsx`**

Três grupos com rótulos “Sem acompanhamento”, “Baterias prontas” e “Minhas
faixas”. Cada opção é um `<button type="button">` com `aria-pressed`, altura
mínima de 44 px (`min-h-11`). Faixas usam `audioTrack.name` com
`truncate`; lista vazia mostra “Nenhuma faixa enviada ainda.”.

- [ ] **Step 5: Integrar no `Metronome.jsx`**

Acrescentar ao estado: `grooveId`, `drumVolume`, `countInBars`. Derivar de
`initial`. Ao escolher bateria: forçar `signature = "4/4"`, `countInBars = 1`
e `audioTrackId = null`. Ao escolher faixa: `grooveId = null`. Ao escolher
“sem”: limpar os dois. O `onChange` inclui todos os campos.

Renderizar `BackingSelector` antes dos controles de BPM. Quando há bateria,
mostrar volume da bateria (slider 0–100%) e um botão de contagem de entrada
com `aria-pressed`. Quando há faixa, esconder volume/contagem de bateria (o
player da Tarefa 8 ocupa esse espaço). O badge do topo mostra “Contagem”
quando `meta.countIn` for verdadeiro e “tocando” caso contrário.

Criar `DrumPlayer` e carregar o kit em `handleToggle`, antes de
`engine.start`: `setBusy(true)`, `const context = await engine.ensureContext()`,
`const player = new DrumPlayer({context, kit, grooveId, volume: drumVolume})`,
`await player.load()`. Se falhar, `setError("Não foi possível carregar a
bateria. O metrônomo continua disponível.")` e seguir só com o clique.
Registrar `onScheduleBeat` e `onStop` no construtor do motor.

- [ ] **Step 6: Verificar e commitar**

Run: `npm test && npm run lint && npm run build`
Expected: PASS. No navegador, abrir uma sessão e ouvir jazz a 92 BPM; mudar
para 140 BPM e confirmar que a bateria acelera sem mudar o tom.

```bash
git add src/lib/backing.js src/lib/backing.test.js src/components/BackingSelector.jsx src/components/Metronome.jsx
git commit -m "feat: seletor de acompanhamento no metrônomo"
```

---

## Task 8: Player de faixa enviada

**Files:**
- Create: `src/components/TrackPlayer.jsx`
- Modify: `src/components/Metronome.jsx`

**Interfaces:**
- `TrackPlayer` recebe `{track, bpm, running, onError}` e expõe por `ref`:
  `play(bpm) -> Promise<boolean>`, `pause()`, `restart()`, `setBpm(bpm)`.
- Usa `loadAudioTrack`, `getPlaybackPlan`, `supportsPitchPreservation`,
  `followRate`.

- [ ] **Step 1: Implementar o componente**

Estado interno: `missing`, `duration`, `currentTime`, `loop`, `volume`,
`plan`. Efeito por `track.id`: `loadAudioTrack(track.id)`; sucesso cria
`URL.createObjectURL(blob)` e define `src`; falha define `missing` e chama
`onError("Arquivo não está neste aparelho.")`. Cleanup revoga a URL.

`play(bpm)`:
1. Se `missing`, devolve `false`.
2. `const audio = audioRef.current`.
3. `plan = getPlaybackPlan({mode: track.mode, originalBpm: track.originalBpm,
   targetBpm: bpm, pitchSupported: supportsPitchPreservation(audio)})`.
4. `audio.preservesPitch = plan.preservesPitch` e
   `audio.webkitPreservesPitch = plan.preservesPitch` quando existir.
5. `audio.playbackRate = plan.rate`; `audio.volume = volume`;
   `audio.loop = loop`.
6. `await audio.play()`; devolve `true`.

`pause()` pausa; `restart()` zera `currentTime`; `setBpm(bpm)` recalcula o
plano e aplica a taxa sem pausar.

Controles visíveis: play/pause é do metrônomo; aqui ficam loop
(`aria-pressed`), volume da faixa, tempo `atual / duração`, modo (“Tempo
original” ou “Segue o metrônomo”), “Recomeçar do zero”, botão de remover
opcional e os avisos. Se `missing`, mostrar “Arquivo não está neste aparelho”
e esconder os controles de transporte. Se `plan.warning`, mostrar em
`role="status"`.

- [ ] **Step 2: Integrar no `Metronome.jsx`**

Criar `trackPlayerRef`. Quando `audioTrackId` estiver definido, renderizar
`<TrackPlayer ref={trackPlayerRef} track={state.audioTracks.find(...)}
bpm={bpm} running={running} onError={setError} />` no lugar dos controles de
bateria. Em `handleToggle`:

- parar: `engine.stop(); trackPlayerRef.current?.pause();`
- iniciar com faixa: `const ok = await trackPlayerRef.current?.play(bpm);`
  se `ok === false`, não iniciar o clique e mostrar o erro.
- mudar BPM com faixa em execução: `trackPlayerRef.current?.setBpm(bpm)` no
  efeito de `bpm`, depois de `engine.update`.

Quando a faixa é escolhida, `signature` passa a ser `track.timeSignature` e os
botões de compasso ficam desabilitados com a explicação “O compasso vem da
faixa enviada.”.

- [ ] **Step 3: Verificar e commitar**

Run: `npm test && npm run lint && npm run build`
Expected: PASS. Verificação manual: enviar um MP3 de teste, tocar em “tempo
original”, ligar loop, mudar volume e “Recomeçar do zero”.

```bash
git add src/components/TrackPlayer.jsx src/components/Metronome.jsx
git commit -m "feat: player de faixa enviada"
```

---

## Task 9: Bateria e faixa na sessão e na levada

**Files:**
- Modify: `src/App.jsx`
- Modify: `src/screens/SessionScreen.jsx`
- Modify: `src/screens/LevadaPracticeScreen.jsx`
- Modify: `src/screens/SessionDetailScreen.jsx`

**Interfaces:**
- Consumes: `suggestGrooveForLevada`, `describeAccompaniment`,
  `state.audioTracks`.
- Produces: `startLevadaPractice` grava `grooveId`, `drumVolume`,
  `countInBars`, `audioTrackId`, `audioTrackName`, `audioTrackMode`.
- `SessionScreen` recebe `audioTracks = []` e repassa ao `Metronome`.

- [ ] **Step 1: Integrar a levada**

Em `LevadaPracticeScreen`, importar `suggestGrooveForLevada` e calcular
`const suggestedGrooveId = suggestGrooveForLevada(levada)`. O `initial` do
metrônomo e o valor inicial da `ref` passam a incluir:

```js
grooveId: suggestedGrooveId,
drumVolume: 0.7,
countInBars: suggestedGrooveId ? 1 : 0,
```

O botão “Começar prática” já espalha `metronomeRef.current`; nada mais muda.

- [ ] **Step 2: Integrar a sessão e o histórico**

Em `App.jsx`, `startLevadaPractice` importa `suggestGrooveForLevada` e monta o
metrônomo com `grooveId: options.grooveId ?? suggestGrooveForLevada(levada)`,
`drumVolume: Number(options.drumVolume) || 0.7` e
`countInBars: options.countInBars ?? (grooveId ? 1 : 0)`, além de
`audioTrackId`, `audioTrackName` e `audioTrackMode` vindos de `options`.

Passar `audioTracks={state.audioTracks}` para `SessionScreen`, e
`SessionScreen` repassa ao `Metronome`.

Em `SessionDetailScreen`, substituir o badge que hoje mostra só BPM por:
se `session.metronome.audioTrackId`, mostrar
`describeAccompaniment(session.metronome)`; senão, manter o badge de BPM e
acrescentar `describeAccompaniment` como segundo badge quando houver groove.

- [ ] **Step 3: Verificar e commitar**

Run: `npm test && npm run lint && npm run build`
Expected: PASS. Manual: abrir uma levada de jazz e conferir que o metrônomo já
vem com “Jazz (escovas)” e contagem ligada; concluir a sessão e ver o badge
“Jazz (escovas) · BPM · 4/4”.

```bash
git add src/App.jsx src/screens/SessionScreen.jsx src/screens/LevadaPracticeScreen.jsx src/screens/SessionDetailScreen.jsx
git commit -m "feat: bateria e faixa na sessão e na levada"
```

---

## Task 10: Tela Backing tracks e upload

**Files:**
- Create: `src/components/AudioTrackForm.jsx`
- Create: `src/screens/BackingTracksScreen.jsx`
- Modify: `src/App.jsx`
- Modify: `src/screens/LibraryScreen.jsx`
- Modify: `src/screens/soonData.js`
- Modify: `src/screens/SettingsScreen.jsx`

**Interfaces:**
- `AudioTrackForm` recebe `{onSubmit, onCancel}` e chama
  `onSubmit({file, name, originalBpm, timeSignature, mode, durationSec})`.
- `BackingTracksScreen` recebe `{audioTracks, onAddTrack, onRemoveTrack,
  onResendTrack, onBack}`.
- `App` produz `addAudioTrack`, `removeAudioTrack`, `resendAudioTrack`.
- `SettingsScreen` recebe `audioTrackCount`.

- [ ] **Step 1: Criar o formulário**

Campos: arquivo (`accept="audio/*,.mp3,.m4a,.wav,.ogg,.aac,.flac"`), nome
(máx. 80), BPM original (40–220), compasso (2/4, 3/4, 4/4; padrão 4/4) e modo
(`Tempo original` / `Seguir o metrônomo`). Validar com `validateAudioFile` e
`validateAudioMetadata` antes de chamar `onSubmit`; cada erro tem
`aria-describedby` apontando para o parágrafo do campo.

Ao escolher o arquivo, criar um `<audio>` temporário com
`URL.createObjectURL` para ler `duration` em `loadedmetadata`; revogar a URL.
Se a duração não carregar, usar `0` e não bloquear o envio.

Mostrar o tamanho em MB e o aviso: “O áudio fica neste aparelho e não entra no
backup.” Botões “Salvar faixa” e “Cancelar”.

- [ ] **Step 2: Criar a tela**

`BackingTracksScreen`:

1. `PageHeader` “Backing tracks”, subtítulo e botão “Voltar”.
2. `<Metronome key={transportKey} initial={transportInitial}
   audioTracks={audioTracks} onChange={...} />` como painel de transporte.
3. Grade de cards dos seis `GROOVES` com nome, descrição, kit e faixa de BPM.
   “Ouvir” define `{kind:"drum", id}` e incrementa `transportKey`, com
   `initial.bpm = groove.bpm.default`.
4. “Minhas faixas”: lista com nome, “BPM original”, duração formatada, modo e
   ações “Usar esta faixa” (define `{kind:"track", id}` e remonta o transporte
   com `bpm = track.originalBpm` e `signature = track.timeSignature`),
   “Remover” e “Enviar novamente” quando o áudio não estiver no aparelho.
5. Estado vazio com o texto do spec.
6. Botão “+ Faixa” abre `AudioTrackForm`.
7. Rodapé com “Baterias: Swirly Drums e Virtuosity Drums (CC0).”

Para detectar áudio ausente na lista, chamar `loadAudioTrack` por faixa em um
efeito e guardar um `Set` de ids ausentes. “Enviar novamente” usa um input
`type="file"` oculto e chama `onResendTrack(track.id, file)`.

- [ ] **Step 3: Ligar no `App.jsx`**

Importar `createAudioTrack` e as funções de `audioTracks.js`. Implementar:

```js
const addAudioTrack = async ({ file, name, originalBpm, timeSignature, mode, durationSec }) => {
  // valida metadados, salva o Blob, cria o metadado e atualiza o estado.
  // Se o estado não salvar, apaga o Blob e mostra erro.
};
const removeAudioTrack = async (track) => {
  // confirma, deleteAudioTrack(track.id), remove do estado.
};
const resendAudioTrack = async (id, file) => {
  // saveAudioTrack(file, { id }), mantém o metadado e atualiza size/type.
};
```

Em `importBackup` e `resetData`, chamar `clearAudioTracks()` junto de
`clearAttachments()`. Em `importBackup`, incluir a contagem de faixas na
mensagem de confirmação e no toast.

Adicionar `case "backing": return <BackingTracksScreen … />`. Passar
`audioTrackCount={state.audioTracks.length}` e `audioTracks` ao
`SettingsScreen`.

Em `soonData.js`, remover a entrada `backing`. Em `LibraryScreen.jsx`,
atualizar a descrição para “Baterias prontas e suas faixas com BPM.” e o texto
do rodapé para “Aulas vêm depois…”.

Em `SettingsScreen.jsx`, ao lado do aviso de anexos, mostrar
“Faixas de áudio: N” e “O áudio das faixas não entra no backup JSON.”

- [ ] **Step 4: Verificar e commitar**

Run: `npm test && npm run lint && npm run build`
Expected: PASS. Manual: enviar uma faixa, ouvir no tempo original, trocar para
“seguir”, ver a taxa mudar com o BPM e remover a faixa.

```bash
git add src/components/AudioTrackForm.jsx src/screens/BackingTracksScreen.jsx src/App.jsx src/screens/LibraryScreen.jsx src/screens/soonData.js src/screens/SettingsScreen.jsx
git commit -m "feat: tela de backing tracks e upload"
```

---

## Task 11: Teoria — ciclo, escalas e campos

**Files:**
- Create: `src/data/theory.js`
- Create: `src/data/theory.test.js`

**Interfaces:**
- Produces: `CIRCLE_OF_FIFTHS`, `SHARP_ORDER`, `FLAT_ORDER`, `MAJOR_SCALES`,
  `MINOR_SCALES`, `NOTE_TO_PC`,
  `getPositionNames(position, spelling = "sharp") -> {major, minor}`,
  `getAccidentalLabel(accidentals, type) -> string`,
  `getScale(tonic, mode = "major") -> string[]|null`,
  `buildHarmonicField(tonic, mode = "major") ->
   Array<{degree:number, roman:string, symbol:string, quality:string, notes:string[]}>`.

- [ ] **Step 1: Escrever os testes que falham**

`src/data/theory.test.js`:

```js
import test from "node:test";
import assert from "node:assert/strict";

import {
  CIRCLE_OF_FIFTHS,
  buildHarmonicField,
  getAccidentalLabel,
  getPositionNames,
} from "./theory.js";

test("ciclo tem 12 posições na ordem das quintas", () => {
  assert.deepEqual(
    CIRCLE_OF_FIFTHS.map((position) => position.id),
    ["C", "G", "D", "A", "E", "B", "F#/Gb", "Db", "Ab", "Eb", "Bb", "F"],
  );
});

test("getPositionNames alterna F# e Gb", () => {
  const slot = CIRCLE_OF_FIFTHS.find((position) => position.id === "F#/Gb");
  assert.deepEqual(getPositionNames(slot, "sharp"), { major: "F#", minor: "D#" });
  assert.deepEqual(getPositionNames(slot, "flat"), { major: "Gb", minor: "Eb" });
});

test("getAccidentalLabel descreve sustenidos, bemóis e nenhum", () => {
  assert.equal(getAccidentalLabel(0, "natural"), "sem acidentes");
  assert.equal(getAccidentalLabel(1, "sharp"), "1 sustenido: F#");
  assert.equal(getAccidentalLabel(2, "flat"), "2 bemóis: Bb, Eb");
});

test("campo maior de C tem os sete acordes esperados", () => {
  const field = buildHarmonicField("C", "major");
  assert.deepEqual(field.map((chord) => chord.symbol), ["C", "Dm", "Em", "F", "G", "Am", "B°"]);
  assert.deepEqual(field.map((chord) => chord.roman), ["I", "ii", "iii", "IV", "V", "vi", "vii°"]);
  assert.deepEqual(field[6].notes, ["B", "D", "F"]);
  assert.equal(field[6].quality, "diminuto");
});

test("campo menor natural de A tem os sete acordes esperados", () => {
  const field = buildHarmonicField("A", "minor");
  assert.deepEqual(field.map((chord) => chord.symbol), ["Am", "B°", "C", "Dm", "Em", "F", "G"]);
  assert.deepEqual(field.map((chord) => chord.roman), ["i", "ii°", "III", "iv", "v", "VI", "VII"]);
});

test("F# e Gb produzem enarmonia correta no sétimo grau", () => {
  assert.equal(buildHarmonicField("F#", "major")[6].symbol, "E#°");
  assert.equal(buildHarmonicField("Gb", "major")[6].symbol, "F°");
});

test("as 12 maiores e 12 menores devolvem 7 acordes", () => {
  for (const position of CIRCLE_OF_FIFTHS) {
    for (const spelling of ["sharp", "flat"]) {
      const names = getPositionNames(position, spelling);
      for (const [tonic, mode] of [[names.major, "major"], [names.minor, "minor"]]) {
        const field = buildHarmonicField(tonic, mode);
        assert.equal(field.length, 7, `${tonic} ${mode}`);
        assert.equal(field[0].notes.length, 3);
        for (const chord of field) {
          assert.match(chord.symbol, /^[A-G][#b]?/);
          assert.ok(["maior", "menor", "diminuto"].includes(chord.quality));
        }
      }
    }
  }
});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm test`
Expected: FAIL porque `theory.js` não existe.

- [ ] **Step 3: Implementar os dados**

- `CIRCLE_OF_FIFTHS`: 12 itens. Cada item tem
  `{id, major, majorFlat, minor, minorFlat, accidentals, type}`. Para as
  posições comuns, `majorFlat === major` e `minorFlat === minor`. A posição
  `F#/Gb` tem `major:"F#"`, `majorFlat:"Gb"`, `minor:"D#"`,
  `minorFlat:"Eb"`, `accidentals:6`, `type:"enharmonic"`.
- `MAJOR_SCALES`: as 12 maiores, incluindo **F#** e **Gb** com grafia própria.
- `MINOR_SCALES`: as 12 relativas menores, incluindo **D#** e **Eb**.
- `SHARP_ORDER = ["F#","C#","G#","D#","A#","E#","B#"]`.
- `FLAT_ORDER = ["Bb","Eb","Ab","Db","Gb","Cb","Fb"]`.
- `NOTE_TO_PC`: todas as grafias usadas, inclusive `E# = 5`, `Cb = 11`,
  `B# = 0`, `Fb = 4`.
- `getAccidentalLabel(0, _)`: “sem acidentes”; senão `<n> sustenido(s)/bemol(is): <lista>`.
- `getScale(tonic, mode)`: procura em `MAJOR_SCALES`/`MINOR_SCALES`; devolve
  `null` quando não existe.
- `buildHarmonicField`: empilha terças sobre a escala (índices `0,2,4`,
  `1,3,5`, `2,4,6`, `3,5,0`, `4,6,1`, `5,0,2`, `6,1,3`), calcula os intervalos
  em semitons com `NOTE_TO_PC`, define a qualidade (`4+7` maior, `3+7` menor,
  `3+6` diminuto) e monta o romano pela tabela de graus. A cifra é
  `notes[0] + ("" | "m" | "°")`.

- [ ] **Step 4: Rodar e ver passar**

Run: `npm test`
Expected: PASS. Se `F#` ou `Gb` falhar, corrigir a **escala**, não a tabela de
acordes.

- [ ] **Step 5: Commit**

```bash
git add src/data/theory.js src/data/theory.test.js
git commit -m "feat: teoria com ciclo, escalas e campos"
```

---

## Task 12: Quiz determinístico

**Files:**
- Create: `src/lib/quiz.js`
- Create: `src/lib/quiz.test.js`

**Interfaces:**
- Produces: `QUIZ_THEMES`, `createSeededRandom(seed) -> () => number`,
  `levelFromSettings(level) -> 1|2|3`,
  `createQuiz({level = 1, theme = "mixed", count = 10, seed = "quiz"} = {}) ->
   Question[]`.
- `Question = {id, theme, level, keyId, prompt, options:string[4],
  answerIndex:number, explanation:string}`.

- [ ] **Step 1: Escrever os testes que falham**

`src/lib/quiz.test.js`:

```js
import test from "node:test";
import assert from "node:assert/strict";

import {
  QUIZ_THEMES,
  createQuiz,
  createSeededRandom,
  levelFromSettings,
} from "./quiz.js";

test("createSeededRandom é determinístico e fica entre 0 e 1", () => {
  const a = createSeededRandom("2026-11-08");
  const b = createSeededRandom("2026-11-08");
  const first = [a(), a(), a()];
  const second = [b(), b(), b()];
  assert.deepEqual(first, second);
  for (const value of first) assert.ok(value >= 0 && value < 1);

  const other = createSeededRandom("outro");
  assert.notDeepEqual([other(), other(), other()], first);
});

test("levelFromSettings traduz o nível do aluno", () => {
  assert.equal(levelFromSettings("iniciante"), 1);
  assert.equal(levelFromSettings("basico"), 2);
  assert.equal(levelFromSettings("intermediario"), 2);
  assert.equal(levelFromSettings("avancado"), 3);
  assert.equal(levelFromSettings(null), 1);
});

test("a mesma semente devolve exatamente as mesmas perguntas", () => {
  const options = { level: 2, theme: "mixed", count: 10, seed: "2026-11-08" };
  assert.deepEqual(createQuiz(options), createQuiz(options));
  assert.notDeepEqual(
    createQuiz(options),
    createQuiz({ ...options, seed: "2026-11-09" }),
  );
});

test("cada pergunta tem 4 opções únicas, resposta válida e explicação", () => {
  for (const theme of QUIZ_THEMES.map((entry) => entry.id)) {
    const quiz = createQuiz({ level: 3, theme, count: 10, seed: theme });
    assert.equal(quiz.length, 10);
    for (const question of quiz) {
      assert.equal(question.theme, theme);
      assert.equal(question.options.length, 4);
      assert.equal(new Set(question.options).size, 4);
      assert.ok(question.answerIndex >= 0 && question.answerIndex < 4);
      assert.ok(question.explanation.length > 20);
      assert.equal(question.prompt.includes("undefined"), false);
      assert.equal(question.options[question.answerIndex].includes("undefined"), false);
    }
  }
});

test("nível 1 fica nas tonalidades com até 2 acidentes", () => {
  const allowed = new Set(["C", "G", "F", "D", "Bb"]);
  const quiz = createQuiz({ level: 1, theme: "mixed", count: 30, seed: "facil" });
  for (const question of quiz) {
    assert.ok(allowed.has(question.keyId), question.keyId);
    assert.ok(["armaduras", "relativas", "quintas"].includes(question.theme));
  }
});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm test`
Expected: FAIL porque `quiz.js` não existe.

- [ ] **Step 3: Implementar o gerador**

- `createSeededRandom`: hash da string (FNV-1a) + mulberry32.
- `levelFromSettings` conforme o teste.
- `QUIZ_THEMES`: `armaduras`, `relativas`, `quintas`, `campos`,
  `qualidades`, com rótulos “Armações”, “Relativas”, “Quintas”, “Campos”,
  “Qualidades”.
- Pools de tonalidade: nível 1 `["C","G","F","D","Bb"]`; níveis 2 e 3 todas as
  12 posições do ciclo.
- Temas por nível: nível 1 só armaduras/relativas/quintas; níveis 2 e 3 todos.
- `mixed` escolhe o tema por `rng` a cada pergunta.
- Construtores:
  - **armaduras:** “Quantos acidentes tem X maior?”; opções são rótulos de
    0..6 acidentes, sem repetir; explicação cita a armação.
  - **relativas:** “Qual é a relativa menor de X maior?”; opções são relativas
    de outras posições; explicação cita a relativa e a armação.
  - **quintas:** “No ciclo das quintas, qual tonalidade vem depois de X?”;
    opções são maiores de outras posições; explicação diz que subir uma quinta
    anda no sentido horário.
  - **campos:** “Qual é o acorde do grau R em X maior/menor?”; opções são
    acordes do próprio campo; explicação cita grau, cifra e notas.
  - **qualidades:** “Qual é a qualidade do acorde de grau R em X maior?”;
    opções `["maior","menor","diminuto"]` + uma quarta qualidade distratora
    (`"aumentado"`); explicação cita as notas e os intervalos.
- Para `F#/Gb`, escolher a grafia por `rng` e usar `getPositionNames`.
- Embaralhar as 4 opções com Fisher–Yates semeado e recalcular
  `answerIndex`. `id` é `q_<índice>_<seed>`.

- [ ] **Step 4: Rodar e ver passar**

Run: `npm test`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/lib/quiz.js src/lib/quiz.test.js
git commit -m "feat: quiz de teoria determinístico"
```

---

## Task 13: Tela de teoria — ciclo e campos

**Files:**
- Create: `src/components/CircleOfFifths.jsx`
- Create: `src/components/HarmonicField.jsx`
- Create: `src/screens/TheoryScreen.jsx`
- Modify: `src/App.jsx`
- Modify: `src/screens/LibraryScreen.jsx`
- Modify: `src/screens/soonData.js`

**Interfaces:**
- `CircleOfFifths` recebe `{positions, selectedIndex, onSelect}`.
- `HarmonicField` recebe `{field, mode, onModeChange, selectedDegree,
  onSelectDegree}`.
- `TheoryScreen` recebe `{level, onBack}`.
- `App` adiciona `case "teoria"`.

- [ ] **Step 1: Criar a roda acessível**

`CircleOfFifths`:

- Container `relative mx-auto hidden h-80 w-80 min-[360px]:block`.
- 12 botões de `h-12 w-12` posicionados com
  `left/top = 50% + cos/sin(angle) * 128px`, começando no topo.
- Cada botão mostra `majorLabel` e, abaixo, `minorLabel` em texto menor.
- Roving tabindex: `tabIndex={index === selectedIndex ? 0 : -1}`; refs por
  índice; `onKeyDown` no container trata ArrowLeft/ArrowRight (circular),
  Home/End e previne o padrão. Enter/Espaço usam o clique nativo do botão.
- `aria-label={`${majorLabel} maior, relativa ${minorLabel} menor`}`.
- Centro com a tonalidade selecionada, relativa, e o rótulo de acidentes.
- Fallback `<div className="grid grid-cols-4 gap-2 min-[360px]:hidden">` com
  chips de 44 px para todas as tonalidades.
- Texto abaixo: sentido horário = quinta acima; anti-horário = quarta acima.

- [ ] **Step 2: Criar os campos**

`HarmonicField`:

- Alternância “Maior” / “Menor natural” com dois botões `aria-pressed`.
- 7 cards em `grid grid-cols-2 gap-2 md:grid-cols-4`. Cada card é um
  `<button type="button" aria-pressed={selectedDegree === chord.degree}>` com
  grau romano, cifra, notas e qualidade.
- Abaixo, a explicação do spec para o campo maior e uma equivalente para o
  menor natural.
- Destacar com borda âmbar o grau V e o card da relativa menor quando o modo
  for maior; no menor, destacar o III.

- [ ] **Step 3: Criar a tela e ligar no App**

`TheoryScreen`:

- `PageHeader` “Teoria” + botão “Voltar”.
- Abas “Ciclo”, “Campos” e “Quiz” com `role="tablist"`, botões
  `role="tab"`/`aria-selected` e painel `role="tabpanel"`.
- Estado `selectedIndex`, `spelling` (`sharp`/`flat`), `mode`
  (`major`/`minor`), `selectedDegree`.
- Aba Ciclo: `CircleOfFifths` com posições calculadas por
  `getPositionNames(position, spelling)`. Quando a posição for `F#/Gb`,
  mostrar um seletor “F# ↔ Gb” com dois botões.
- Aba Campos: `HarmonicField` com
  `buildHarmonicField(tonic, mode)`. O `tonic` vem da posição e da grafia.
- Aba Quiz: nesta tarefa, um cartão “Quiz chega na próxima tarefa” — a
  Tarefa 14 substitui pelo componente real.

Em `App.jsx`, importar `TheoryScreen` e adicionar
`case "teoria": return <TheoryScreen level={state.settings.level ?? "iniciante"}
onBack={() => navigate("biblioteca")} />;`.

Em `soonData.js`, remover a entrada `teoria`. Em `LibraryScreen.jsx`,
atualizar a descrição para “Ciclo das quintas, campos harmônicos e quiz.” e o
texto do rodapé para “Aulas vêm depois…”.

- [ ] **Step 4: Verificar e commitar**

Run: `npm test && npm run lint && npm run build`
Expected: PASS. Manual em 390 px: percorrer as 12 tonalidades com as setas,
conferir que a roda não rola na horizontal e que F#/Gb alterna a grafia.

```bash
git add src/components/CircleOfFifths.jsx src/components/HarmonicField.jsx src/screens/TheoryScreen.jsx src/App.jsx src/screens/LibraryScreen.jsx src/screens/soonData.js
git commit -m "feat: tela de teoria com ciclo e campos"
```

---

## Task 14: Tela de teoria — quiz

**Files:**
- Create: `src/components/TheoryQuiz.jsx`
- Modify: `src/screens/TheoryScreen.jsx`

**Interfaces:**
- `TheoryQuiz` recebe `{level, todayKey = toDateKey()}`.
- Usa `createQuiz`, `levelFromSettings`, `QUIZ_THEMES`.

- [ ] **Step 1: Implementar o fluxo do quiz**

Estado: `quiz` (`null` ou `Question[]`), `index`, `answers` (`Array<number|null>`),
`selected` (`number|null`), `finished`.

Cartão “Desafio do dia”: botão “Começar desafio do dia” chama
`createQuiz({level, theme:"mixed", count:10, seed: todayKey})`.

Escolha de tema: chips de `QUIZ_THEMES`; botão “Quiz livre” chama
`createQuiz({level, theme, count:10, seed: `${todayKey}-${theme}-${Date.now()}`})`.
A semente livre é gerada **uma vez** no clique e guardada em uma `ref`/estado.

Pergunta:

```jsx
<fieldset>
  <legend>{`Pergunta ${index + 1} de ${quiz.length}`}</legend>
  <p>{question.prompt}</p>
  {question.options.map((option, optionIndex) => (
    <label key={option} className="flex min-h-11 items-center gap-3 ...">
      <input
        type="radio"
        name={`q-${index}`}
        checked={selected === optionIndex}
        onChange={() => setSelected(optionIndex)}
        disabled={selected !== null}
      />
      <span>{option}</span>
    </label>
  ))}
</fieldset>
```

Depois de responder, mostrar feedback imediato em
`<div role="status" aria-live="polite">` com ícone (CheckCircle2 ou XCircle) e
texto “Correto” / “Ainda não” **mais** a explicação. O botão “Próxima” avança;
no último, “Ver resultado”.

Resultado: acertos, total e lista das erradas com pergunta, resposta escolhida,
resposta correta e explicação. Botões “Refazer” (mesma semente e tema) e
“Voltar” (limpa o quiz e volta ao cartão inicial).

- [ ] **Step 2: Ligar na tela**

Em `TheoryScreen`, substituir o cartão provisório da aba Quiz por
`<TheoryQuiz level={level} />`.

- [ ] **Step 3: Verificar e commitar**

Run: `npm test && npm run lint && npm run build`
Expected: PASS. Manual: responder 10 perguntas, conferir feedback por ícone +
texto, lista de erros e “Refazer” produzindo as mesmas perguntas no desafio do
dia.

```bash
git add src/components/TheoryQuiz.jsx src/screens/TheoryScreen.jsx
git commit -m "feat: quiz de teoria na tela"
```

---

## Task 15: Fecho da fase

**Files:**
- Modify: `docs/ROTEIRO-TESTE.md`
- Modify: `docs/PLANO-DESENVOLVIMENTO.md`
- Modify: `docs/DIARIO.md`
- Modify: `docs/TELAS.md`

- [ ] **Step 1: Atualizar o roteiro de teste**

Acrescentar uma seção “Fase 3 — prática e teoria” com checklist:

- [ ] Escolher Jazz, Blues, Bossa, Rock, Pop e Balada; ouvir a bateria.
- [ ] Mudar de 60 para 160 BPM e confirmar que o tom não muda.
- [ ] Ver a contagem de 1 compasso antes da bateria.
- [ ] Usar bateria na sessão e na prática de levada.
- [ ] Abrir a levada de jazz e ver o groove sugerido.
- [ ] Enviar áudio com nome, BPM e modo; ouvir em loop.
- [ ] Trocar para “seguir” e conferir que o tom se mantém.
- [ ] Recarregar a página e confirmar que a faixa continua no aparelho.
- [ ] Exportar backup, importar e ver “Arquivo não está neste aparelho”.
- [ ] Reenviar o arquivo e ouvir de novo.
- [ ] Percorrer as 12 tonalidades no ciclo.
- [ ] Conferir F#/Gb e o sétimo grau (`E#°` / `F°`).
- [ ] Ver o campo maior e o menor natural de cada tonalidade.
- [ ] Responder o desafio do dia e conferir explicações.
- [ ] Testar em 390 px sem rolagem horizontal.

- [ ] **Step 2: Atualizar os documentos do projeto**

- `docs/PLANO-DESENVOLVIMENTO.md`: marcar como concluídas as etapas F3-03,
  F3-04, F3-05, F3-06 e F3-08; anotar que F3-01 (tap/subdivisões/sons/tela
  cheia), F3-02, F3-07, F3-09 e F3-10 seguem para a próxima entrega.
- `docs/DIARIO.md`: entrada de 08/11/2026 com o que foi entregue, a decisão B2,
  as licenças CC0 e os aprendizados (relógio único, `preservesPitch`,
  IndexedDB compartilhado).
- `docs/TELAS.md`: atualizar as seções 5.1 e 5.2 com o que a tela realmente
  mostra.

- [ ] **Step 3: Rodar a verificação completa**

```bash
export PATH="$HOME/.local/node/bin:$PATH"
npm test
npm run lint
npm run build
```

Expected:
- `npm test`: todos os testes passam.
- `npm run lint`: sem erros; o aviso conhecido
  `src/App.jsx react(set-state-in-effect)` pode continuar.
- `npm run build`: conclui; o aviso conhecido de chunk > 500 kB pode continuar.

- [ ] **Step 4: Verificar no navegador**

Com `npm run dev` em `http://127.0.0.1:5174/`, executar o roteiro da Fase 3.
Conferir console sem erros e `document.body.innerText` nas telas novas.
Testar 390 px e desktop.

- [ ] **Step 5: Commit final**

```bash
git add docs/ROTEIRO-TESTE.md docs/PLANO-DESENVOLVIMENTO.md docs/DIARIO.md docs/TELAS.md
git commit -m "docs: fecho da fase 3"
git status --short
```

Expected: resta apenas `M docs/IDEIAS-FUTURO.md`, que **não** deve ser
commitado.

---

## Auto-revisão do plano

- **Cobertura do spec:** §5.1 Tarefa 6; §5.2 Tarefas 5/7; §5.3 Tarefa 3; §5.4
  Tarefa 4; §5.5 Tarefa 4; §5.6 Tarefas 7/9; §5.7 Tarefa 10; §5.8 Tarefas
  2/8/10; §5.9 Tarefas 1/2/10; §6.1 Tarefa 11; §6.2 Tarefas 13/14; §6.3 Tarefa
  12; §6.4 Tarefas 13/14; critérios de aceite Tarefa 15.
- **Review Focus:** cada linha tem teste na tarefa dona do código (1, 2, 2, 2,
  11).
- **Tipos:** `AudioTrack`, `getPlaybackPlan`, `getGrooveEventsForBeat`,
  `buildBeatEvents`, `describeAccompaniment`, `buildHarmonicField` e
  `createQuiz` usam os mesmos nomes em todas as tarefas.
- **Proporção:** o plano descreve decisões e testes; os corpos de algoritmo
  ficam só onde a assinatura não determina o resultado (WAV, hash, campos e
  quiz).
