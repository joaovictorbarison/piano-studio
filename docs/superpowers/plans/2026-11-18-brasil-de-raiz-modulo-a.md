# Brasil de Raiz — Fase 2 (Módulo A): Lua Branca + Ó Abre Alas

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** fechar o Módulo A da trilha Brasil de Raiz — embutir **Lua Branca** (modinha, 1911, Chiquinha Gonzaga †1935) e **Ó Abre Alas** (Marcha Carnavalesca, 1899, mesmo compositora) como lead sheets tocáveis no app, no catálogo da coleção `brasil-de-raiz`, com licença registrada peça a peça.

**Spec relacionada:** `docs/superpowers/specs/2026-11-15-trilha-brasil-de-raiz-design.md` (Decisão 7 — lead sheets), `docs/trilha-brasil-de-raiz-verificacao.md` (fica corrigida por este plano: o compasso de Lua Branca é **2/4**, não 3/4 — a fonte impressa mostra claramente "2" sobre "4").

## Global Constraints

- Nenhuma harmonização de terceiro embutida: **nunca** a harmonização de Octaviano (Lua Branca) nem nenhuma voz de baixo/arranjo do editor (2016, Passoni).
- Cifras são **próprias** do app (Dm, Gm, A7… / Fm, C7, B♭m/D♭…), símbolos curtos por passo — sem copiar as cifras da edição moderna.
- **Letra não embutida** em nenhuma das duas peças.
- Melodias conferidas **nota a nota** contra a edição-fonte via medição de posição vertical de cabeças de nota (script em `.superpowers/`, depois descartado). Nada de transcrição "de ouvido".
- Dúvida em qualquer nota → **não inventa**: reporta ao dono com a posição na fonte e segue o resto.
- Duração/compasso: Lua Branca — `timeSignature: "2/4"`, `tonic: "D"`, `mode: "minor"`, `level: "iniciante"`. Ó Abre Alas — `timeSignature: "4/4"` (a fonte está em alla breve 2/2; o motor não tem 2/2, então rótulo `4/4` mantendo a figura rítmica, como no Hino), `tonic: "F"`, `mode: "minor"`.
- `patternId`: `pat-brasil-lua-branca`, `pat-brasil-o-abre-alas`.
- `trailOrder`: 4 = Lua Branca, 5 = Ó Abre Alas; nada mais é reordenado.
- Fontes: **referência só** — acervo 2016 (Lua Branca: `lua-branca_piano_cifra.pdf` e `lua-branca_piano.pdf`; Ó Abre Alas: `o-abre-alas_canto-e-piano_cifra.pdf`). PD folclórico da obra (Gonzaga †1935 → PD no Brasil desde 2006). Nada desses PDFs entra no repositório.
- Estado técnico intacto: sem mudança em `APP_VERSION`/migração, `ScoreView`, motor de padrões (além de criar conteúdo), ou nas regras de `LICENCAS` acima de `## Trilha Brasil de Raiz`.

## Review Focus (falhas que os testes não pegam armadinha fácil de cair)

1. A voz inferior/cifra copiada: a edição traz símbolos (Gm/B♭, Dm/A, E7/B…) — o revisor deve confirmar que o Pattern usa **somente cifras próprias**, não as da edição.
2. Letra renderizada embutida (ex.: se a pauta da Ó Abre Alas traz letra, ela nunca vira parte do Pattern).
3. Ordem/compasso errados no Pattern (rejeitar `3/4` na Lua Branca, `2/4` na Ó Abre Alas em 4/4 com a figura do alla breve).
4. Nota inventada silenciosamente — a fonte duvidosa em qualquer compasso → reportar, não preencher.
5. `LICENCAS.md` e `pieceCatalog.js` divergentes (id, `patternId`, `externalUrl`, labels CC-atribuições).

---

### Task 1: `docs/LICENCAS.md` e doc de verificação (correções)

**Files:**
- Modify: `docs/LICENCAS.md`
- Modify: `docs/trilha-brasil-de-raiz-verificacao.md`

- [ ] **Step 1:** Na seção `## Trilha Brasil de Raiz` do LICENCAS, adicionar as duas linhas (Lua Branca; Ó Abre Alas) registrando: composição PD por Gonzaga †1935; fonte de referência (Acervo Digital Chiquinha Gonzaga, edição 2011/2016 do arquivo do aluno — `~/Desktop/PIANO/Partituras/lua-branca_piano_cifra.pdf`, `o-abre-alas_canto-e-piano_cifra.pdf`); melodia medida e cifra próprias embutidas; letra não embutida; harmonização do Octaviano nunca; acesso ao PDF 18/11/2026.

- [ ] **Step 2:** Na verificação, corrigir a entrada do Lua Branca: compasso **2/4** (não 3/4); `bpm` sugerido **76** (Lento) em vez de 72; tonalidade Ré menor (1 bemol, medido na fonte); `trailOrder` 4 segue reservado (vira peça nesta fase). Registrar também que **Ó Abre Alas** entra em `trailOrder: 5` (reserva ativa, substituindo a Atraente por decisão do dono de 18/11/2026; Ó Abre Alas em alla breve 2/2 → rotulada `4/4` no app; Fá menor (4 bemóis), `Allegro`, BPM sugerido **108**).

- [ ] **Step 3:** Commit — `docs(licença): Lua Branca e Ó Abre Alas (Fase 2, Módulo A) — referências e correção de compasso`

---

### Task 2: Pattern `pat-brasil-lua-branca`

**Files:**
- Modify: `src/data/patterns/brasil.js` (acrescentar o Pattern)
- Modify: `src/data/patterns/patterns.test.js` (teste de melodia nota a nota)
- Modify: `src/data/pieceCatalog.js` (nova entrada)

**Interfaces:** produz `BRASIL_PATTERNS` estendido; consumido pelo catálogo (`pieceCatalog.js`) via `patternId` e pelo `ScoreView`/notas caindo via `usePattern`.

Passo a passo:

- [ ] **Step 1: Medir.** Codificar a pauta inteira (barras 2–22; a barra 1 é pausa) com o mesmo método da análise prévia: detecção de hastes verticais e cálculo do centro vertical das cabeças de nota contra as linhas da pauta detectadas na página (ver `.superpowers/` do plano — scripts de medição já existem em `.superpowers/cifra-sys1-full.png`/`cifra-bar2-ruler.png`). Produzir a sequência de MIDIs + durações (tudo colcheias `2` ou semínimas `4`; as pausas codificadas como ausências de nota; na fórmula 2/4 = 8 unidades de colcheia por compasso). Se alguma medida ficar ambígua, **parar e reportar** com a barra e a posição — não preencher.
- [ ] **Step 2: Conferir contra prova cruzada.** A frase medida em barras 2–4 (A3 D4 F4 G4 F4 D4 A3 / G3 C4 E4 F4 E4 C4 G3 / figuração da entrada da voz) reproduz exatamente o resultado do Step de análise; conferência da cadência (compasso 22 com a repetição 1ª/2ª vez — a forma embutida é o ciclo único sem repetir: barra 1–20 com a 2ª vez substituída pelas compassos 19–22; a 1ª vez fica documentada na nota de licença, não embutida).
- [ ] **Step 3: Escrever o Pattern** em `brasil.js` — `layOut(MIDIS, DURS)` da §("2/4"), `tonic: "D"`, `mode: "minor"`, `level: "iniciante"`, `timeSignature: "2/4"`, `stepsPerBeat: 4`, `bpm: 76`, `bars`, `swing: 0`, `voices: [{ hand: "right", notes: layOut(...) }]`, `chords[]` com **cifragem própria**.
- [ ] **Step 4: Teste de melodia** em `patterns.test.js` — o padrão `pat-brasil-lua-branca` existe; `tonic/mode/timeSignature` exatos; MIDIs completos da melodia asseridos nota a nota (como os testes de Ciranda/Atirei).
- [ ] **Step 5: Catálogo** — entrada `"lua-branca"`: `genre: "Brasil"`, `collection: "brasil-de-raiz"`, `trailOrder: 4`, `key: "Ré menor"`, `timeSignature: "2/4"`, `bpm: 76`, `source: "public-domain"`; `externalUrl` da página do acervo (`https://chiquinhagonzaga.com/acervo/?musica=lua-branca&1646`); `externalLabel: "Acervo Digital Chiquinha Gonzaga"`; `license` conforme `docs/LICENCAS.md` (composição DP por Gonzaga †1935; melodia medida e cifra própria; letra não embutida); `patternId: "pat-brasil-lua-branca"`.
- [ ] **Step 6: Commit** — `feat(brasil): Lua Branca (lead sheet, 2/4, Ré menor) — Fase 2, Módulo A`

---

### Task 3: Pattern `pat-brasil-o-abre-alas`

**Files:**
- Modify: `src/data/patterns/brasil.js`
- Modify: `src/data/patterns/patterns.test.js`
- Modify: `src/data/pieceCatalog.js`

Mesmo método da Task 2, com estas especificidades:

- [ ] **Step 1: Medir** a pauta (voz superior — a letra nunca entra) de cada barra, detectando linhas da pauta **e** acidentes (4 bemóis de armadura; a peça usa sustenidos/naturais de passagem — precisam de medição, não podem ser presumidos do padrão "marcha").
- [ ] **Step 2: Conferir** subdivisão da figura de oitavos (marcação `Allegro`, figura de marcha com síncope e contratempos).
- [ ] **Step 3: Escrever o Pattern** — `tonic: "F"`, `mode: "minor"`, `timeSignature: "4/4"`, `stepsPerBeat: 4`, `bpm: 108`, `bars`, `swing: 0`, `chords[]` com **cifragem própria** (Fm, C7…), `voices` só com a voz da melodia.
- [ ] **Step 4: Teste** nota a nota do `pat-brasil-o-abre-alas` em `patterns.test.js`.
- [ ] **Step 5: Catálogo** — entrada `"o-abre-alas"`: `genre: "Brasil"`, `collection: "brasil-de-raiz"`, `trailOrder: 5`, `key: "Fá menor"`, `timeSignature: "4/4"`, `bpm: 108`, `source: "public-domain"`; `externalUrl` da página do acervo (`https://chiquinhagonzaga.com/acervo/?musica=o-abre-alas&1568`); `externalLabel: "Acervo Digital Chiquinha Gonzaga"`; `license` conforme `docs/LICENCAS.md`; `patternId: "pat-brasil-o-abre-alas"`.
- [ ] **Step 6: Commit** — `feat(brasil): Ó Abre Alas (lead sheet, 4/4, Fá menor) — Fase 2, Módulo A`

---

### Task 4: Verificação e fecho

**Files:**
- Modify: `docs/DIARIO.md`, `docs/trilha-brasil-de-raiz-verificacao.md`
- Remove: `.superpowers/*lua-branca*.png` (scripts/imagens de medição)

- [ ] **Step 1:** `npm test`, `npm run lint` (só os avisos pré-existentes), `npm run build` — todos verdes.
- [ ] **Step 2:** Playwright (`webapp-testing`): onboarding → Praticar → catálogo → filtro "Brasil" — ordem 1..5 com as duas novas; "Ver partitura" abre a `PartituraScreen` nas duas peças; aba "Notas caindo" renderiza; modo espera pausa no checkpoint e avança com a nota correta (tocar C4 no teclado). Sem erros no console. Excluir o script e os PNGs depois.
- [ ] **Step 3:** `docs/trilha-brasil-de-raiz-verificacao.md` atualizado (status Lua Branca/Ó Abre Alas, correção 2/4, links); `docs/DIARIO.md` com a entrada da Fase 2; commits separados.
- [ ] **Step 4:** Commit — `docs: fecho da Fase 2 da trilha Brasil de Raiz (Módulo A completo)`
