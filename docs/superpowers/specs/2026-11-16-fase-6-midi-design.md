# Fase 6 — Ler `.mid` e tocar (design)

**Data:** 16/11/2026
**Status:** aguardando aprovação
**Escopo:** etapa **F6 — MIDI e Synthesia** do `docs/PLANO-DESENVOLVIMENTO.md`,
aberta agora como início da Fase 6; entrega o mínimo viável: abrir um
`.mid`, ver as notas caindo e tocar com velocidade/mão.
**Não toca:** `state.pieces`, `APP_VERSION`, telas novas (usa a
`PartituraScreen` existente), arquitetura do motor de partitura.

---

## 1. Intenção

O app já toca `Pattern`s próprios (escala, levadas, progressões,
repertório). O aluno tem `.mid` de repertório e quer tocar com o mesmo
estúdio — notas caindo, modo espera, teclado, velocidade, mãos.

**Decisão do dono (16/11/2026):** opção **A** — converter o `.mid`
para um `Pattern` em memória e reusar o motor inteiro. A opção B (motor
próprio estilo Orfeo/JZZ) fica para quando o tempo médio de um arquivo
real não bastar.

## 2. Objetivos / Não objetivos

### Objetivos (F6-01 a F6-03)

- Ler `.mid` (Format 0 e 1) do aparelho do aluno (regra de notação 1 do
  `docs/LICENCAS.md`: arquivo pessoal fica no aparelho; não entra no backup).
- Extrair: tempo (primeiro tempo), compasso, eventos de nota (altura,
  início, duração, velocity, faixa/track).
- Converter eventos para `Pattern` em tempo de execução: `bpm` do primeiro
  tempo, grade `stepsPerBeat: 4`, clave por mão (track 1 = LH, as demais =
  RH; solo = divide por registro [metade da faixa MIDI abaixo/acima da
  mediana pitch]).
- Tocar com o motor existente: `FallingNotes`, `PatternGrid`, `ScoreView`,
  `PianoKeyboard`, `PatternPlayer` (`play` e `wait`; `wait` só com 1 mão —
  esperar duas mãos juntas não faz sentido: a mão de cima espera).
- Controles: play/pause/stop, velocidade via `setBpm` (reancorado sem
  parar), mãos (esquerda/direita/ambas) filtrando vozes.
- Tela: botão "MIDI" na Biblioteca → picker de arquivo → `PartituraScreen`
  do padrão carregado, com título = nome do arquivo.

### Não objetivos

- Mapa de tempo inteiro do arquivo (mudanças no meio da música ficam para
  FASE 6-bis — ver §7). Format 2. SysEx. Faixas de percussão (track 10
  GM é ignorada em v1).
- Gravar o `.mid` no repertório/biblioteca (o arquivo não persiste; o aluno
  reabre quando quiser).
- Backup/sincronização do arquivo. Quantização de erro mínima na conversão
  (o `.mid` é convertido na melhor resolução possível de semicolcheias
  [16th]; arquivos com notas entre os passos são podadas).

## 3. Desenho

### 3.1 Parser SMF próprio (sem dependência nova)

`src/lib/midiFile.js` — função pura, `node --test` com `.mid` sintético
gerado em memória pelos testes:

```js
parseSmf(bytes) -> {
  bpm: number|null,            // primeiro tempo (FF 51); null se ausente → 120
  timeSignature: [number, number] | null,   // primeiro compasso (FF 58) → "4/4"
  tracks: Array<{ events: Array<{ kind: "on"|"off"|"meta"|"sysex"; time: number; ... }> }>,
  resolution: number,           // ticks por semínima
  notes: Array<{ midi, startTick, durTick, velocity, track }>,
}
```

Regras:
- Format 0 (uma faixa) e Format 1 (várias faixas mescláveis por tempo).
- `status` bytes: note on (0x90), note off (0x80), note on vel=0,
  meta 0xFF 0x51 (tempo) / 0xFF 0x58 (compasso), 0xFF 0x2F (fim de faixa).
  Outros metas são lidos e ignorados silenciosamente.
- Rejeita: Format 2, `SMPTE` time divider (tr%2), arquivo > 20 MB.
- Testes com fixtures geradas em runtime: 4 bytes de cabeçalho + 1 faixa com
  12 notas, verificando bpm extraído, quantização e descarta de percussão.

### 3.2 MIDI → Pattern (`src/lib/midiToPattern.js`)

```js
midiToPattern(parsed) -> Pattern
```

- Grade `stepsPerBeat = 4` (semicolcheias). Compasso do arquivo → `timeSignature`
  (2/4, 3/4, 4/4; outros viram `4/4` + aviso no console).
- Resolution ticks ↔ steps: `passo = round(tick / (resolution / stepsPerBeat))`.
- Mão por faixa: `track === 0` → `"left"`; demais → `"right"`; solo → `"right"`
  dividida por mediana da faixa (acima = right).
- `bpm` = primeiro tempo do arquivo; `timeSignature` como acima;
  `bars` = ceil(totalSteps / stepsPerBar); nome = nome do arquivo (sem
  extensão); `title` = nome do arquivo; `tags: ["carregado"]`.
- Notas fora da grade (tempo fracionário real no arquivo): nota agrupa com
  a mais próxima sem ultrapassar 1 passo de erro — o que não couber é
  descartado com contagem no relatório (ala `carregado`).

### 3.3 Tela / fluxo (mínimo novo)

- `LibraryScreen` ganha um bloco **"Abrir MIDI"** (ícone `FileMusic`) →
  `<input type="file" accept=".mid,.midi">` (oculto) → lê com `FileReader` →
  `pushTo("carregado-midi")` e renderiza `PartituraScreen` com o padrão
  carregado:
  - `PartituraScreen` ganha prop opcional `midiDraft: { pattern, name }`
    quando o alvo não é do `PATTERN_CATALOG` (e sem registrar migração;
    estado vive apenas no componente/memória da tela).
  - O jogo fica com as mesmas vistas (pentagrama/caimento/grade/teclado).
- **Mãos:** dois botões novos no rodapé da `PartituraScreen` quando
  `pattern` tiver vozes de ambas as mãos: `Ambas | Só direita | Só
  esquerda` — o filtro remove a voz oposta do `Pattern` em tempo
  de execução (tela mantém 3 variantes em memória; não mexe no catálogo).
- **Velocidade** já existe (botões –/+ BPM = `setBpm`).

### 3.4 Arquivos devolvidos por test (node --test, sem browser)

- `src/lib/midiFile.test.js` (fixtures sintéticos)
- `src/lib/midiToPattern.test.js` (casos: 4/4 4/4 multi-tempo → 120 fallback;
  3/4 compasso; solo vs. 2 faixas; quantização 1-passo; percussão fora)

## 4. Limitações assumidas desta versão

- Uma peça `.mid` com mapa de tempo complexo sai tocando no tempo médio:
  toca; o aluno ajusta o BPM com o controle ou encosta numa faixa com 1
  único tempo para treinar honestamente. Isto está registrado para FASE 6-bis.
- Sem `loop` de trecho (próxima fase: loop na barra) — fica para F6-03.
- Sem backup nem sincronização — o arquivo fica só no aparelho.

## 5. Critérios de aceite

1. Selecionando um arquivo .mid do disco, a partitura renderiza; tocar
   dispara a contagem e as notas caindo seguem o BPM do cabeçalho;
   pausar/continuar funciona; mover velocidade sem parar; alternar mãos.
2. Teste unitário do parser e da conversão passam (`node --test` verde).
3. `npm run lint` e `npm run build` passam; nada nas dependências.
4. Um arquivo pessoal nunca entra no backup JSON e nunca é salvo no
   `localStorage`; artefato fica no state volátil do App.

## 6. Riscos / mitigações

| Risco | Mitigação |
|---|---|
| Arquivo .mid gerado por outro software com mapa de tempo louco | CNP primeiro tempo vence; fichário mostra o aviso; FASE 6-bis resolve |
| Quantização mutila uma peça (swing, rubato) | Mensagens de confiança frente ao aluno; resultado é "boa leitura", não transcrição fina |
| Testes de integração sem browser | Todas as regras puras em `lib/` com `node --test`; a tela só cola com o padrão existente |
| Tamanho de arquivo | Limite 20 MB, rejeitar SMPTE, Format 2 com mensagem clara |

## 7. Em aberto

- **Velocidade de saída**: na v1, nota que cai fora da grade de semicolcheias
  é descartada (relatório no console). Um passo seria grade dinâmica — P2.
- **Loop de trecho**: entrega separada (F6-03).
- **Mapa de tempo**: troca do modelo `Pattern` para suportar tempo dinâmico —
  não previsto aqui; exige outra PR/spec se o dono quiser.

## 8. Ordem de implementação (proposta)

1. `src/lib/midiFile.js` + testes (fixtures sintéticos; formatos 0/1,
   SMPTE rejeitado).
2. `src/lib/midiToPattern.js` + testes (invariantes do Pattern; notação
   na grade; mãos divididas).
3. `PartituraScreen` ganho `midiDraft` opcional; `LibraryScreen` botão
   "Abrir MIDI" + fluxo file picker.
4. Botões de mãos (quando o padrão carregado tiver 2 mãos).
5. Verificação + documentação (`docs/TELAS.md`, `docs/LICENCAS.md`: regra
   3 — arquivo pessoal no aparelho).
