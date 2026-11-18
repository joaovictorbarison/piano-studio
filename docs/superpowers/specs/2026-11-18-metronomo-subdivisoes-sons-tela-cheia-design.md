# F3-01, restante — subdivisões, sons e tela cheia (design)

**Data:** 18/11/2026
**Status:** aprovado (18/11/2026)
**Escopo:** completar a entrega da Fase 3-01 (`PLANO-DESENVOLVIMENTO.md`)
com tudo que ficou fora da primeira metade — subdivisões de batida,
timbres de clique e modo tela cheia. Exclui, por decisão do dono, o
"tap tempo".
**Relação:** complementa `docs/superpowers/specs/2026-11-10-motor-de-partitura-tocavel-design.md`
e o design de `docs/superpowers/specs/2026-11-06-metronomo-volume-design.md`.
Nenhuma dependência fora do metrônomo: motor, teclado, MIDI, `APP_VERSION`
e migração de estado intactos.

---

## 1. Objetivos e não objetivos

Incluir:

1. **Subdivisão do clique** — marcar uma batida intermediária entre cada
   tempo do compasso, com um timbre mais suave, para aprendizado rítmico.
2. **Timbre do clique** — trocar o timbre entre três opções anunciadas em
   `IDEIAS-FUTURO.md`: "Madeira", "Campainha", "Eletrônico".
3. **Tela cheia** — botão "Tela cheia" no painel do metrônomo que usa a
   Fullscreen API do navegador; em tela cheia o layout se expande (BPM
   grande, círculo de batidas grande, poucos botões) para o aluno
   apoiar o aparelho e tocar sem olhar no display.

Não incluir (decisões do dono contatadas na conversa):

- Tap tempo — descartado por veredito dele.
- Subdivisão "acentuada em todos os contratempos" (semínima em contraste) — não pedido.
- Sons de percutia nativos extra (no momento trabalhamos apenas com o
  oscilador).
- Mudanças na sessão, na persistência além dos moldes já existentes
  (só os campos `subdivision` e `sound` do objeto metrônomo são novos,
  como `signature` foi no passado).

---

## 2. Desenho técnico

### 2.1 Modelo e persistência

O objeto `metronome` da sessão ganha dois campos:

```js
{ bpm, signature, volume, drumVolume, grooveId, audioTrackId, audioTrackName, audioTrackMode, countInBars,
  subdivision: "none"|"eighth"|"triplet",
  sound: "woodblock"|"bell"|"electronic" }
```

`normalizeMetronome` (em `src/domain.js`) os normaliza:

- `subdivision` ∈ `{"none", "eighth", "triplet"}` (default `"none"`).
- `sound` ∈ `{"woodblock", "bell", "electronic"}` (default `"woodblock"`).

`getLastSessionMetronome` já devolve o objeto todo: o fluxo de
```
sessionMetronome → <SessionScreen initial={initialMetronome}> → <Metronome initial={...}>
```
já propaga os dois novos parâmetros automaticamente; basta que
`normalizeMetronome` inclua-os.

### 2.2 Motor (`src/lib/metronome.js`)

`MetronomeEngine` ganha dois campos de estado: `subdivision` (0,1 ou 2
subdivisões por tempo) e `sound` ("woodblock"|"bell"|"electronic").

- `start({..., subdivision, sound})` e `update({...})` recebem esses dois
  também.
- Em `tick()`, além de `scheduleClick` do tempo principal, agendar
  cliques extras quando `subdivision !== "none"`:
  - `"eighth"`: um clique extra na metade do tempo, volume 40% do acento (ou
    30% do volume normal), com o mesmo timbre em oitava acima.
  - `"triplet"`: dois cliques extras nos pontos 1/3 e 2/3 do batida.
- Avanços são calculados pelo relógio de áudio (os mesmos `nextNoteTime`
  que já existem), portanto mantêm a precisão do agendador com
  lookahead.
- O umlaut de métrica legado: `getBeatsPerBar()` segue o mesmo.
- `subdivision === "none"` ⇒ o comportamento é idêntico ao atual.
- Toque visual: os círculos de batida continuam marcando só os tempos
  principais; a barra de progresso pode mostrar pulsos sutis dos
  contratempos — opcional, não é crítico. Mantemos simples.

### 2.3 Timbre (`src/lib/metronome.js`)

- "woodblock" (default): `oscillator.type = "triangle"`; `frequency =
  accent ? 1320 : 880`; envelope como um tipo corda curto (attack
  ~1ms, decay 35 ms). Já parece "madeira".
- "bell": `oscillator.type = "sine"`; `frequency = accent ? 1560 :
  990`; decay 90 ms; saída por um `GainNode` com transição suave (seno
  duplo, à la carrillonine).
- "electronic": `oscillator.type = "square"`; `frequency = 1560/990`;
  decay 45 ms. Soa eletrônico por definição.

Helpers internos (sem expor): `scheduleAccentClick(time, type, volume)` e
`scheduleClick(time, isAccent)` baseado no `this.sound` para encaminhar ao
preferido. Backing ainda pode silenciar `scheduleClick` se `volume === 0`.

### 2.4 UI (`src/components/Metronome.jsx`)

Três botões à distância justa:

- Botão de subdivisão, ao lado de "Compasso": grupo com três botões
  `Nenhuma | Colcheia | Tercinas`.
- Botão/Soa (Sound), ao lado de Volume: grupo com três botões
  `Madeira | Campainha | Eletrônico`, com ícone de alto-falante /
  "speaker" acompanhado do nome curto.
- Botão "Tela cheia" com ícone `Maximize` (de `lucide-react`) na linha
  superior do card, ao lado do badge estado.

Ao clicar "Tela cheia":

1. `metronomeRef` ganha `class="absolute inset-0 ..."` — o painel inteiro
   vira a tela cheia.
2. `document.documentElement.requestFullscreen()` — se falhar, reverte
   para o estado de pré-tela-cheia e exibe mensagem contida.
3. Em tela cheia, o único conteúdo visível são: BPM enorme (text-8xl),
   4/4 óvalos gigantescos de batida, botão "Parar"/"Iniciar"
   gigante e botão "Sair da tela cheia" com ícone `Minimize`.
4. `Esc` ou `Sair` ou toque na borda → `document.exitFullscreen()`.

Visual: `TransitionView` não existe; use transições inline Tailwind.

### 2.5 SessionScreen / restore

`<Metronome initial={sessionMetronome}>` passa a receber os dois novos
campos no carregamento. `SessionSave` já normaliza via
`normalizeMetronome`, que ganha as duas linhas.

## 3. Riscos / mitigações

| Risco | Mitigação |
|---|---|
| Timbre pior/barulhento | Envelope curta, senoidal suavizada (`exponentialRampToValueAtTime` em ambos os extremos), nada de senóide dura que satura. |
| Estrutura de persistência | Reusa `normalizeMetronome` — campos novos apenas forçam defaults seguros. |
| Tela cheia não funciona no iOS | Falta desbloquear o `document.documentElement` no Safari quando for Share → Add to Home Screen, mas dentro do navegador funciona. Fallback: maximizar o card (sem `requestFullscreen`, só `className` absoluto). |
| Fuga de cliques agendados | `stop()` cancela todos os timeouts do agendador e encerra todas as fontes — nenhuma mudança. |

## 4. Critérios de aceite

1. Toggle Nenhum/Colcheia/Tercinas produz cliques nos tempos cheios mais
   (colcheia) o clique suave no meio do batida, (tercina) dois cliques
   igualmente espaçados.
2. No ícone de som o aluno vê `Madeira | Campainha | Eletrônico`; trocar
   enquanto toca não corta o clique atual.
3. `Tela cheia` produz tela expandida; `Esc`/`Sair` desfaz a operação.
4. BPM/compasso/volume/subdivisão/som são salvos no objeto da sessão
   (verificado por um teste unitário em `src/domain.test.js` de
   normalizeMetronome que inclua os dois campos novos).
5. `npm test`, lint, build verdes; nenhuma dependência nova; variantes
   existentes (Com backing drum & track, Stage) não quebram.

---

## 5. Não objetivos restantes

- Graus de subdivisão adicionais (semicolcheia, quiálteras além do ponto).
- Percussion-assignment dedicada dos contratempos.
- Controles para o nível do clique de subdivisão.
- Visualização de compasso.

---

## 6. Correção de design (18/11/2026)

Após a entrega (`63b5403`), o dono revisou o resultado e pediu um ajuste de
apresentação. Três pontos:

1. **Cabeçalho único.** A pílula de recolher ("Metrônomo / BPM, compasso e
   acento no primeiro tempo" + chevron) duplicava o cabeçalho interno do card
   ("Metrônomo / O primeiro tempo de cada compasso é mais agudo" + selo +
   tela cheia). Agora: recolhido, só a pílula mínima (ícone + "Metrônomo" +
   chevron); aberto, o card único, com um chevron para cima como último
   botão do cabeçalho (ao lado do selo e do botão de tela cheia), via prop
   `onCollapse` de `Metronome`. Nos usos fora da sessão (Backing tracks,
   Levadas) nada muda — sem a prop, o chevron não aparece.
2. **Volumes um acima do outro (Option B).** No desktop, "Volume" e
   "Volume da bateria" passam a ocupar linhas inteiras empilhadas; no
   celular viram uma linha compacta de duas colunas (touch targets 44 px).
   "Compasso" passa a compartilhar a linha com "Entrada" (quando há
   bateria/contagem); sem bateria, "Compasso" ocupa a linha inteira.
3. **Clique de subdivisão sem acento.** Só o tempo 1 do compasso usa o
   clique acentuado; colcheia/tercina emitem o timbre padrão (também no
   tempo 1) com volume reduzido (40%). Implementado em `dbb94c8`.
