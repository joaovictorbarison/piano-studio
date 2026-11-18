# F3-02 — Memória de BPM por exercício (design curto)

> **Autor:** João <br>
> **Aprovado em:** 18/11/2026, direto na conversa.
> **Tamanho:** pequena.
> **Substitui/consolida:** `docs/PLANO-DESENVOLVIMENTO.md` — F3-02 sai de
> "Segue na próxima entrega" para "Concluída" quando esta entrega for registrada.

## 1. Intenção

Hoje a sessão lembra um único BPM por rotina (`getLastSessionMetronome`,
F1-18). O aluno que toca Hanon a 60 e a Escala cromática a 120 precisa
reconfigurar o metrônomo a cada exercício. F3-02 dá a **cada exercício** a
própria memória de andamento — inclusive na prática livre — e segue o
comportamento seguro quando não há histórico (mantém o BPM atual).

## 2. Comportamento (o que o aluno vê)

- Ao abrir uma sessão com exercícios vinculados (rotina ou levada) ou avançar
  para o próximo, o metrônomo vai **sozinho** para o último BPM daquele
  exercício. Sessões sem exercícios (prática livre) não têm o que lembrar
  e se comportam como antes.
- Se o exercício nunca teve um BPM anotado, o metrônomo **mantém o BPM que
  estiver tocando** — nenhum salto surpresa.
- A memória é atualizada ao avançar de exercício e ao concluir a sessão.
- "Sair sem salvar" descarta a memória da sessão junto com o resto.
- Nenhuma chrome nova: o BPM simplesmente aparece no andamento lembrado.
- Backing tracks e Levadas não ganham o comportamento.

## 3. Escolhas (chamadas do autor, correções bem-vindas)

1. **Chave do exercício**
   - Item de catálogo (`exerciseId` presente): `exercise:<exerciseId>`.
   - Item digitado (sem `exerciseId`): `name:<nome normalizado>` —
     minúsculas, sem acento, espaços colapsados — o mesmo critério de
     identidade que o app já aplica a exercícios livres no histórico.
   - `patternId` nunca participa da chave (dois exercícios podem dividir
     padrão; o alvo é o exercício, não a partitura).
2. **Onde mora:** `settings.bpmByExercise: Record<string, number>`.
   Campo **opcional**. Ausente = `{}`. Sem migração e sem `APP_VERSION`
   bump — mesmo critério de F3-01.
3. **Normalização (`createSettings`):** chaves de texto não-vazias (máx. 64
   chars); valores convertidos com `Number()`, não-finitos são descartados;
   finitos são clampados a 40–220 via `clampBpm`; no máximo 200 entradas —
   as mais antigas são descartadas, mantém-se as últimas 200 em ordem de
   inserção.
4. **Qual valor é gravado:** o `bpm` corrente do metrônomo
   (`metronomeSettingsRef.current.bpm`) no instante da troca de exercício e
   na conclusão. Nenhum outro campo do metrônomo participa da memória.
5. **Interação com o metrônomo existente:** `<Metronome>` ganha a prop
   opcional `bpmSignal={{ bpm, id }} | null`. Um `useEffect` aplica
   `clampBpm(bpmSignal.bpm)` quando a prop muda — sem `key={}`, sem remount,
   áudio não corta. Backing tracks/Levadas não passam a prop: intocados.
6. **Fluxo de dados:** `App.jsx` passa `exerciseBpmMemory` (de
   `state.settings.bpmByExercise`) e um handler `onExerciseBpmRecord(entries)`
   para `SessionScreen`, que chama o handler na troca de exercício e na
   conclusão. O handler faz merge em `setState`; o efeito de persistência
   existente do `App` salva no `localStorage`.

## 4. Não objetivos

- Nada de "tap tempo".
- Não tocar no motor de áudio (`src/lib/metronome.js`).
- Não tocar em `keyboard`, `FallingNotes`, `MidiFile`, `midiToPattern`.
- Não mudar o metrônomo em Backing tracks nem em Levadas.
- Não mostrar "chip" ou "toast" quando o BPM muda automaticamente.
- Não guardar histórico de tempos (só o último valor por exercício).

## 5. Verificação

- Unitários: chave do exercício (`exercise:`/`name:`, acentos, trim) e
  normalização em `createSettings` (clamp, lixo, teto de 200 entradas).
- `npm test`, `npm run lint`, `npm run build` verdes.
- Manual: sessão com dois exercícios de catálogo; ajustar BPM diferente para
  cada um; concluir; abrir outra sessão e conferir que o BPM segue os
  exercícios. Verificar também: ajustar o BPM no meio da sessão precisa ficar
  valendo (o cronômetro re-renderiza a cada 500 ms) e recolher/reabrir o
  metrônomo precisa preservar o andamento ajustado.

## 6. Ajuste pós-implementação (18/11/2026)

Na revisão do ramo completo, um reviewer externo apontou que o sinal era
um objeto novo a cada render, e o `setBpm` de ajuste durante a renderização
reaplicava o BPM lembrado a cada tick do cronômetro — desfazendo a correção
do aluno em menos de um segundo, e destruindo a memória ao recolher/reabrir
o metrônomo (remount). Corrigido em 3 partes:

1. `SessionScreen` memoiza o `bpmSignal` em `[rememberedBpm, itemIndex]`;
2. `Metronome` compara o sinal por conteúdo (`bpm` e `id`), não por identidade;
3. O metrônomo passou a ficar montado com `hidden` quando recolhido — recolher
   não desmonta mais o componente, então nada da sessão se perde no toggle.

Também: o merge ao vivo em `App.jsx` passou por `normalizeBpmMemory`, o que
manteve o teto de 200 entradas, o clamp e o teto de 64 chars de chave no
caminho quente.
