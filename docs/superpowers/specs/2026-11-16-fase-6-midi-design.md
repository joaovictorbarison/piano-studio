# Fase 6 — Abrir e tocar arquivos `.mid` (design)

**Data:** 16/11/2026
**Status:** aguardando aprovação (v2, com as decisões do dono de 16/11/2026)
**Escopo:** etapa **F6 — MIDI e Synthesia** do `docs/PLANO-DESENVOLVIMENTO.md`.
**Não toca:** `state.pieces` em qualquer migração (nenhum campo novo obrigatório),
`APP_VERSION`, arquitetura do motor de partitura.

---

## 1. Intenção

O app já toca `Pattern`s próprios com o motor inteiro. O aluno tem `.mid`
de repertório e quer tocar no mesmo estúdio — com notas caindo, modo
espera, grade, hexágono e mãos separadas — e quer que esses arquivos
fiquem **salvos ao lado das peças do repertório**, anexados a cada uma,
como qualquer anexo (PDF/foto), só no aparelho dele (regra 3 do
`docs/LICENCAS.md`).

**Decisão do dono (16/11/2026):** arquitetura **A** — converter o `.mid`
para um `Pattern` em tempo de execução e reusar o motor. Não haverá
motor próprio.

**Decisões do dono (16/11/2026, segunda rodada):**

1. **Persistência:** todo `.mid` que o aluno abrir fica salvo, anexado a
   uma peça pessoal no repertório (`source: "user-file"`).
2. **Ponto de entrada:** atalho próprio **"Abrir MIDI"** na Biblioteca,
   ao lado dos itens existentes (Partituras, Repertório, Levadas, Backing
   tracks…), não dentro do fluxo "nova peça".
3. **Nome:** o app pede um nome (input; default = nome do arquivo).
4. **Velocidade:** o controle atual (– / + BPM do padrão) atende.
5. **Mãos:** 3 botões no rodapé da partitura (Ambas / Só direita / Só esquerda).
6. **Tempo:** vale o primeiro tempo do arquivo (como já estava).

---

## 2. Objetivos / Não objetivos

### Objetivos (F6-01 a F6-03)

- Ler `.mid` (Format 0 e 1) do aparelho do aluno.
- Extrair: tempo (primeiro tempo; 0x51), compasso (primeiro tempo; 0x58),
  eventos de nota (altura, início, duração, velocity, trilha).
- Converter eventos para `Pattern` em tempo de execução: `bpm` do primeiro
  tempo, grade `stepsPerBeat: 4`, mão por trilha (faixa 0 → esquerda; as
  demais → direita; arquivo solo → divide por registro pela mediana).
- **Persistência:** criar uma peça pessoal no repertório com o `.mid`
  anexado (mesmo modelo do anexo de peças existente, IndexedDB; o arquivo
  **nunca** entra no backup JSON — regra 3 do `docs/LICENCAS.md`).
- Tocar com o motor existente: `FallingNotes`, `PatternGrid`, `ScoreView`,
  `PianoKeyboard`, `PatternPlayer` (`play` e `wait`; `wait` só com 1 mão —
  duas mãos juntas num checkpoint de espera não faz sentido: esperar uma
  mão só é o uso real).
- Controles: play/pause/stop, velocidade via `setBpm` (– / +), mãos
  (Ambas / Só direita / Só esquerda) filtrando vozes.
- Tela de detalhe da peça: o anexo `.mid` ganha o botão **"Tocar esta
  partitura"** que abre a `PartituraScreen` com o padrão convertido no
  momento da abertura (nada fica pré-codificado no estado; a conversão
  é sempre a partir do arquivo salvo).

### Não objetivos

- Mapa de tempo do arquivo (mudanças no meio da música ficam para a
  FASE 6-bis). Format 2. SysEx. Trilha de percussão (faixa 10 GM é ignorada
  em v1). Quantização diferente de semicolcheias.
- Editar ou reescrever o `.mid`; re-salvar como `.mid`; exportar como MIDI.
- Backup/sincronização do arquivo (regra 3 do `docs/LICENCAS.md`).
- Loop de trecho (F6-03, separada). Velocidade (nota: velocidade absoluta
  exposta por nota no Pattern — a próxima etapa é converter velocity →
  `vel` do `PatternNote`; v1 usa `vel: 0.8` fixo, como hoje).

---

## 3. Desenho

### 3.1 Parser SMF próprio (sem dependência nova)

`src/lib/midiFile.js` — função pura, `node --test` com fixtures sintéticos
gerados no próprio teste:

```js
parseSmf(bytes) -> {
  bpm: number|null,            // primeiro tempo (FF 51); null se ausente → 120
  timeSignature: [number, number] | null,   // primeiro compasso (FF 58) → "4/4"
  tracks: Array<{
    events: Array<{
      kind: "on"|"off"|"meta"|"sysex",
      time: number,            // ticks absolutos
      midi?: number,           // 0..127
      velocity?: number,       // 0..127
      meta?: number,           // 0x51, 0x58, …
      track: number,
    }>
  }>,
  resolution: number,          // ticks por semínima
  notes: Array<{ midi, startTick, durTick, velocity, track }>,
}
```

Regras:
- Format 0 (uma faixa) e Format 1 (várias faixas).
- `status` bytes: note on (0x90), note off (0x80), note on vel = 0;
  meta 0xFF 0x51 (tempo) / 0xFF 0x58 (compasso) / 0xFF 0x2F (fim de faixa).
  Outros metas lidos e ignorados silenciosamente.
- Rejeita: Format 2, `SMPTE` time divider (tr%2), arquivo > 20 MB.
- Testes com fixtures sintéticos: cabeçalho do `MThd` + faixa com notas
  simples, verificando BPM extraído, primeiro compasso e filtragem de faixas.

### 3.2 MIDI → Pattern (`src/lib/midiToPattern.js`)

```js
midiToPattern(parsed) -> Pattern
```

- Grade `stepsPerBeat = 4` (semicolcheias). Compasso do arquivo → `timeSignature`
  (2/4, 3/4, 4/4; outros viram `4/4` + aviso no console).
- `passos = round(tick / (resolution / stepsPerBeat))`.
- Faixa 0 → mão esquerda; demais → mão direita. Uma faixa só → divide por
  registro pela mediana do arquivo (abaixo = esquerda, acima = direita).
- `bpm` = primeiro tempo; `timeSignature` como acima;
  `bars` = ceil(totalSteps / stepsPerBar); `title` = efetivamente será
  substituído pelo nome que o usuário digitar no passo da persistência
  (ver 3.3); `tags: ["carregado-midi"]`.
- Notas fora da grade (tempo não múltiplo de 1 passo): nota agrupa no passo
  mais próximo, com erro ≤ 1 passo; o que não couber é descartado e contado
  no relatório do conversor (não há erro fatal).

### 3.3 Persistência — a peça do repertório (fiel à regra 3 do `docs/LICENCAS.md`)

O `.mid` **fica salvo** na IndexedDB do aparelho, como anexo de uma
**peça pessoal** nova:

1. Biblioteca → atalho **"Abrir MIDI"** (ícone `FileMusic` do lucide).
2. Seletor de arquivo (`<input type="file" accept=".mid,.midi">`).
3. SMF parseado e validado (`parseSmf`). Se falhar: mensagem clara —
   nada vai para o repertório. Se passar, o app mostra **uma pequena
   tela de confirmação**:
   - Input **"Nome da peça"** (pré-preenchido com o nome do arquivo
     sem extensão; obrigatório; o aluno pode trocar).
   - Botão **"Salvar no repertório e tocar"**.
4. Na confirmação, o app:
   - Cria uma peça pessoal (`createPiece`, salvo no `state` — sem migração
     por contadores novos; `source: "user-file"`, `catalogId: null`,
     `license: "Arquivo pessoal"`, `stage: "aprendendo"`).
   - Anexa o arquivo usando o mesmo caminho dos anexos de peças
     (`attachments.js` + IndexedDB, limite 20 MB do próprio anexo atual —
     se esse limite estiver abaixo de 20, acompanhamos o menor dos dois).
   - Atribui à peça o id do anexo, num campo opcional `midiAttachment`
     (modelador `createPiece` já aceita campos opcionais extras, mas,
     para não mexer no modelo de estado, a referência do anexo continua
     sendo o `attachments[]` normal da peça).
   - Abre imediatamente a `PartituraScreen` com o `Pattern` convertido
     (título = nome digitado pelo aluno).
5. **Permanência:** a peça fica no repertório como as outras. Na tela de
   detalhe da peça, o anexo `.mid` aparece como anexo, com um botão
   **"Tocar esta partitura"** que:
   - Lê o anexo da IndexedDB;
   - Converte em `Pattern` em tempo de execução;
   - Abre a `PartituraScreen` do padrão recém-convertido com o título
     da peça.
   - Não grava nada no `localStorage`; a conversão acontece sempre do
     arquivo.

### 3.4 Tela / fluxo — mínimos novos

- `LibraryScreen` ganha o item "Abrir MIDI" (ao lado dos outros itens,
  na ordem de hoje de Biblioteca).
- `PieceDetailScreen` — o anexo `.mid` renderiza o botão **"Tocar esta
  partitura"** (no lugar de/em adição ao preview de PDF/foto).
- `PartituraScreen` — recebe o `Pattern` convertido + um título livre
  (o da peça/nome digitado); nada muda na lógica de `Pattern`.
- Rodapé da `PartituraScreen` ganha **3 botões de mão** (Ambas / Só direita
  / Só esquerda) quando o padrão tiver vozes das duas mãos: filtragem de
  vozes em memória, sem tocar no `Pattern` nem na migração.

---

## 4. Limitações assumidas

- **Um tempo só.** Arquivo com mapa de tempo complexo toca no andamento do
  primeiro tempo (questão de "boa leitura", nunca fidelidade absoluta a
  partituras profissionais).
- **Duração de nota ≈ alturas.** Velocidade MIDI não vira dinâmica no
  v1 (a nota toca `vel: 0.8`, como as outras vistas do app).
- **Percussão fora.** Faixa 10 (percussion GM) é ignorada.
- **Loop de trecho fica para a F6-03** (depende de marcar início/fim de
  compasso na tela — mesmo padrão do "Repetir").

---

## 5. Critérios de aceite

1. Biblioteca → "Abrir MIDI" → escolher `.mid` do aparelho → digitar nome
   → peça criada no repertório com o anexo → partitura aberta diretamente.
2. As três vistas (notas caindo, pentagrama, grade) renderizam; tocar vê
   as teclas acendendo em sincronia com o som; modo espera funciona.
3. Ajustar BPM (– / +) muda o andamento sem parar a música; os 3 botões
   de mãos filtram corretamente (Ambas / Direita / Esquerda).
4. `npm test`, `npm run lint`, `npm run build` passam; nenhuma dependência
   nova; nenhum campo obrigatório novo no modelo de estado (`APP_VERSION`
   intocado).
5. O anexo `.mid` **não** entra no backup JSON (e o backup avisa disso,
   como hoje para anexos de peças).
6. Arquivo formato 2 / SMPTE / maior que 20 MB: erro claro, sem peça criada.

---

## 6. Riscos / mitigações

| Risco | Mitigação |
|---|---|
| `.mid` com mapa de tempo complexo soa destoante | Decisão do dono: primeiro tempo (aceito) |
| Arquivo com faixas que misturam mãos (arroz com feijão) | Decisão do dono: divisão por registro pela mediana |
| Arquivo fora do formato SMF (outro formato renomeado) | `parseSmf` rejeita; mensagem clara; nenhuma peça criada |
| Arquivo enorme / SMPTE | Limite 20 MB; rejeição explícita |
| Conversão gera notas truncadas por quantização | O conversor reporta quantos foram descartadas — visível ao aluno |

---

## 7. Ordem de implementação

1. `src/lib/midiFile.js` + `midiFile.test.js` (fixtures sintéticos; Formats 0/1; SMPTE rejeitado).
2. `src/lib/midiToPattern.js` + `midiToPattern.test.js` (invariantes do
   `Pattern`; GRADE 16th; mãos divididas; nota fora da grade deixa
   relatório de descarte).
3. `PieceDetailScreen` — anexo `.mid` + botão "Tocar esta partitura".
4. `LibraryScreen` — item "Abrir MIDI" + fluxo (picker → input de nome →
   criação da peça → abertura da partitura).
5. `PartituraScreen` — título livre; 3 botões de mãos quando o padrão
   tiver as duas mãos.
6. `npm test`/`lint`/`build`; verificação à mão com um `.mid` real no
   navegador; `docs/TELAS.md` e `docs/LICENCAS.md` atualizados.
