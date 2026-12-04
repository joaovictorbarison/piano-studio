# Módulo B — Brasil de Raiz Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add 19 new entries to the `brasil-de-raiz` collection (14 playable lead sheets with melody+chords, 5 public-domain listen/study cards with link+videos, no embedded score) so the trail covers maxixe/tango/choro/samba-primordial and more cantigas.

**Architecture:** Data-only extension of the existing trail. Playable pieces become `Pattern` objects in `src/data/patterns/brasil.js` and catalog rows with `patternId`; listen cards become catalog rows with `source: "public-domain"`, no `patternId`, but with `externalUrl`/`license`/videos. No engine, state, or UI changes; only the catalog-shape tests are adjusted to allow PD cards without an embedded pattern.

**Tech Stack:** Node built-in test runner (`node --test`), Vite build, oxlint, plain JS data modules (`src/data/*`), pattern model in `src/lib/pattern.js`.

**Spec:** `docs/superpowers/specs/2026-12-03-modulo-b-brasil-de-raiz-design.md`

## Global Constraints

- **No lyrics** embedded anywhere (no verse text in descriptions, notation, chord symbols, or pattern fields). Spec rule carried over from the trail.
- **Public domain / rights:** every embedded melody is either traditional (oral, no known author) or transcribed from a PD source named in the spec; never copy a modern copyrighted edition/arrangement. "Último desejo" credited to **Noel Rosa only** (no Vadico) per the investigation in the spec; keep as PD listen card, no embedded melody until/unless contrary primary evidence appears.
- **Playable = lead sheet only:** one `right`-hand voice + `chords[]`; `swing: 0`; chords are short symbols (`<= 8` chars, no spaces). One pass through the form (repeats/voltas folded out), declared in description.
- **Grade integrity:** for every pattern, `last note step+dur === totalSteps(pattern)` and `totalSteps(pattern) % stepsPerBar(pattern) === 0`. (Validated by `brasilPatterns.test.js`.)
- **Videos:** every new catalog entry gets >= 1 YouTube reference in `src/data/videoRefs.js` (2 when available: performance first, then tutorial). Each URL verified via `https://www.youtube.com/oembed?url=<url>&format=json`; `title`/`credit` copied exactly from oEmbed. No commit/push/PR without explicit consent.
- **No state/schema/UI change:** no `APP_VERSION` bump, no new screens, no engine change.
- **Verification commands:** `npm test`, `npm run lint`, `npm run build` (all must pass at the end).

## Review Focus

- An embedded melody that was guessed from memory/cifras instead of measured note-by-note against the named PD source — a wrong note trains the ear wrong; verify each playable pattern's header cites the source and its opener/durations were measured.
- A PD listen card accidentally given a `patternId` (or a playable given none) so the "Ver partitura"/"Tocar" affordance lies — confirm `getCatalogPlayback` returns null for the 5 listen cards and a pattern for the 14 playable ones.
- Lyrics or a lyric-like chord symbol sneaking in (`chords[].symbol` with spaces/length>8, or verse text in description/notation) — the existing chord/description test catches format, but also eyeball descriptions.
- A video entry whose URL is not a real YouTube watch/embed URL or whose id collides — `videoRefs.test.js`/`srcDoEmbed` catches shape, but a wrong-but-well-formed URL slips through unless oEmbed was actually checked.
- Trail order/regression: adding entries breaks the `[1..5, 91..94]` invariant — the updated order test must pin `[1..5, 6..19, 81..85, 91..94]` and the total count.

---

## File Structure

- Modify: `src/data/pieceCatalog.js` — add 19 catalog rows (14 playable + 5 PD listen cards). No new exports.
- Modify: `src/data/patterns/brasil.js` — add 14 `normalizePattern(...)` lead sheets and append to `BRASIL_PATTERNS` (5 -> 19); extend header comment with Módulo B sources.
- Modify: `src/data/videoRefs.js` — add 19 `*_VIDEOS` arrays and 19 keys in `VIDEO_REFERENCES_BY_PIECE`.
- Modify: `src/data/pieceCatalog.test.js` — relax "every PD in collection has patternId" to distinguish embedded-PD vs PD-listen-card; update the exact trail-order assertion to `[1..5, 6..19, 81..85, 91..94]` and ids.
- Modify: `src/data/brasilPatterns.test.js` — extend `EXPECTED_OPENERS` for the 14 new patterns (measured first sounding note at step 0, or document the anacrusis case like Lua Branca/Ó Abre Alas).
- Modify: `docs/LICENCAS.md` — append 19 rows (source, license, date 2026-12-03/04).
- Modify: `docs/trilha-brasil-de-raiz-verificacao.md` — add "Módulo B" section with per-piece evidence (source URL, key, meter, authorship note, oEmbed-verified videos).

Read-only reference: `src/lib/pattern.js` (`normalizePattern`, `isValidPattern`, `stepsPerBar`, `totalSteps`), `src/lib/catalogPlayability.js` (confirms null for listen cards), `src/data/patterns/index.js` (already re-exports BRASIL_PATTERNS — no change).

## Data Shapes (copy exactly)

Playable catalog row (public domain, embedded):
```js
{
  id: "brejeiro",
  title: "Brejeiro",
  composer: "Ernesto Nazareth",
  genre: "Brasil",
  level: "basico",
  key: "Lá maior",
  bpm: 108,
  timeSignature: "2/4",
  source: "public-domain",
  externalUrl: "https://imslp.org/wiki/Brejeiro_(Nazareth,_Ernesto)",
  externalLabel: "IMSLP — Brejeiro (1ª ed. Fontes & Cia., 1893, PD)",
  license: "Domínio público — Brasil (vida+70) — Nazareth †1934 — melodia embutida; cifra própria",
  notation: "",
  description: "Tango/maxixe de 1893 de Ernesto Nazareth. Tema medido da 1ª edição (IMSLP); acompanhe a síncope leve da mão direita.",
  collection: "brasil-de-raiz",
  trailOrder: 6,
  patternId: "pat-brasil-brejeiro",
}
```

PD listen-card row (no embedded score):
```js
{
  id: "odeon",
  title: "Odeon",
  composer: "Ernesto Nazareth",
  genre: "Brasil",
  level: "intermediario",
  key: "Ré maior",
  bpm: 96,
  timeSignature: "2/4",
  source: "public-domain",
  externalUrl: "https://imslp.org/wiki/Odeon_(Nazareth,_Ernesto)",
  externalLabel: "IMSLP — Odeon (tango brasileiro, 1910, PD)",
  license: "Domínio público — Brasil (vida+70) — Nazareth †1934 — ficha de escuta (sem partitura embutida nesta rodada)",
  notation: "",
  description: "Tango brasileiro de 1910, de Ernesto Nazareth. Ficha de escuta: ouça a levada e a modulação antes de tocar a partitura completa na fonte.",
  collection: "brasil-de-raiz",
  trailOrder: 81,
  // no patternId
}
```

Pattern skeleton (lead sheet):
```js
const BREJEIRO = normalizePattern({
  id: "pat-brasil-brejeiro",
  title: "Brejeiro",
  level: "iniciante",          // engine level label (keep consistent with Módulo A: "iniciante")
  tonic: "A",
  mode: "major",
  timeSignature: "2/4",
  bpm: 108,
  stepsPerBeat: 4,
  bars: <N>,                   // N such that totalSteps == lastStep+lastDur and % stepsPerBar == 0
  swing: 0,
  voices: [{ hand: "right", notes: BREJEIRO_NOTES }],
  chords: [ /* one per bar/half-bar, {step,dur,symbol} */ ],
  tags: ["brasil", "trilha-brasil-de-raiz", "maxixe", "tango-brasileiro", "nazareth"],
  description: "Maxixe/tango (1893), de Ernesto Nazareth. Tema medido nota a nota da 1ª edição (IMSLP); passe único; cifra própria.",
});
```

## Task 1: Adjust catalog-shape tests first (red)

**Files:**
- Modify: `src/data/pieceCatalog.test.js` (the three exact-count/order tests at roughly lines 278, 301, 324)
- Test: `src/data/pieceCatalog.test.js`

**Interfaces:**
- Consumes: `PIECE_CATALOG`, `filterPieces`, `getPattern` from `./pieceCatalog.js` and `./patterns/index.js` (already exported).
- Produces: new invariants: 19 playable PD rows in collection with valid `patternId`, 5 PD listen-card rows with no `patternId` but non-empty `externalUrl`+`license`, 4 links unchanged (no `patternId`), total 28 rows ordered `[1..5, 6..19, 81..85, 91..94]`.

- [ ] **Step 1: Write the failing test — replace "peças public-domain ... resolvem patternId" test**

Replace the test body at `src/data/pieceCatalog.test.js` lines ~278-299 with assertions:
- `const rows = PIECE_CATALOG.filter(p => p.collection === "brasil-de-raiz" && p.source === "public-domain")`
- `const embedded = rows.filter(p => p.patternId)` must be `length === 19` and each `getPattern(p.patternId)` exists.
- `const listen = rows.filter(p => !p.patternId)` must be `length === 5` and each has `externalUrl.length > 0`, `license.length > 0`, and `p.id` in `["odeon","corta-jaca","fita-amarela","palpite-infeliz","ultimo-desejo"]`.
- No PD row has `source === "link"`.

- [ ] **Step 2: Write the failing test — replace the exact trail-order test**

Replace the test at ~301-322 with one asserting:
- `filterPieces({ collection: "brasil-de-raiz" }).map(p => p.trailOrder)` deep-equals `[1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,81,82,83,84,85,91,92,93,94]`.
- The corresponding id list deep-equals the spec's table order: existing 9 ids, then `brejeiro, tico-tico-no-fuba, jura, com-que-roupa, peixe-vivo, o-cravo-e-a-rosa, se-esta-rua-fosse-minha, terezinha-de-jesus, a-canoa-virou, fui-no-tororo, sapo-cururu, cai-cai-balao, marcha-soldado, a-barata-diz-que-tem`, then `odeon, corta-jaca, fita-amarela, palpite-infeliz, ultimo-desejo`, then existing `garota-de-ipanema, carinhoso, choros-no-1, marina`.

- [ ] **Step 3: Write the failing test — links count**

In the "nenhum link da coleção brasil-de-raiz tem patternId" test, change `links.length` from `4` to `4` (unchanged — no new protected links) and add an explicit assert that no new entry has `source: "link"` (already covered by count + id list in step 2; keep this test as-is).

- [ ] **Step 4: Run the tests and verify RED**

Run: `npm test -- src/data/pieceCatalog.test.js` (or `node --test src/data/pieceCatalog.test.js`)
Expected: FAIL on the count/order assertions (catalog still has 9 entries).

- [ ] **Step 5: Commit (only with explicit João consent)**

If consent given: `git add src/data/pieceCatalog.test.js && git commit -m "test: define Module B catalog shape"`. Otherwise skip.

## Task 2: Add the 14 playable patterns

**Files:**
- Modify: `src/data/patterns/brasil.js`
- Test: `src/data/brasilPatterns.test.js`

**Interfaces:**
- Consumes: `layOut(midis, durs)` helper and `normalizePattern` from `../../lib/pattern.js` (both already in `brasil.js` header).
- Produces: 14 new exports via `BRASIL_PATTERNS` array entries, ids `pat-brasil-<slug>` listed in spec §3.1.

- [ ] **Step 1: Extend `EXPECTED_OPENERS` in `brasilPatterns.test.js` with the 14 new ids**

Copy the 14 pattern ids from spec §3.1. For each, add the first sounding MIDI value measured from the source (spec §5) at step 0. For anacrusis cases (if a melody begins before step 0 after normalization), add the id to the comment list (like Lua Branca / Ó Abre Alas) instead of asserting step 0 — but still assert the lowest/first note matches the key's tonic register. Values to confirm while measuring:
- `pat-brasil-brejeiro`: A4 = 69
- `pat-brasil-tico-tico-no-fuba`: F4 = 65 (or first measured note from IMSLP scan)
- `pat-brasil-jura`: C4 = 60
- `pat-brasil-com-que-roupa`: F4 = 65
- 10 cantigas: use C4 (60) or G4 (67) per each measure; document in comment.

- [ ] **Step 2: Run that single test file and verify RED**

Run: `node --test src/data/brasilPatterns.test.js`
Expected: FAIL because 14 ids are missing from `BRASIL_PATTERNS`.

- [ ] **Step 3: Measure each melody note-by-note from the named PD source**

For each of the 4 authored pieces, open the source in spec §5 (IMSLP scan or Musica Brasilis CC BY-SA page) and write a short note-to-step table (pitch+duration per bar) in the `brasil.js` header comment. For the 10 cantigas, use the traditional melodies they know, mark the variant used and that rhythm is approximated, and follow the spec's Dó-major, 2/4 or 4/4 settings. Never transcribe from a copyrighted chord site's melody line — only from PD/traditional sources.

- [ ] **Step 4: Implement the 14 patterns in `src/data/patterns/brasil.js`**

Use the skeleton above. Each: `timeSignature` and `bpm` from spec §3.1; `bars` computed so last note ends exactly at `totalSteps`; `voices: [{hand: "right", notes: layOut([...], [...])}]`; `chords` own symbols; `tags` incl. `brasil`/`trilha-brasil-de-raiz`. Append all 14 to `export const BRASIL_PATTERNS = [CIRANDA, ATIREI, HINO, LUA_BRANCA, O_ABRE_ALAS, ...NEW14]`. Extend the top-of-file doc comment with a "Módulo B" block citing sources from spec §5 and the note-measurement decision.

- [ ] **Step 5: Run the pattern test and verify GREEN**

Run: `node --test src/data/brasilPatterns.test.js`
Expected: PASS — validity, unique ids, closed grid, four views, openers, no-lyrics chord/description checks.

- [ ] **Step 6: Commit (only with explicit João consent)**

`git add src/data/patterns/brasil.js src/data/brasilPatterns.test.js && git commit -m "feat: add Module B playable patterns"`

## Task 3: Add the 19 catalog rows (green)

**Files:**
- Modify: `src/data/pieceCatalog.js`

**Interfaces:**
- Consumes: pattern ids from Task 2 (`getPattern` resolves them).
- Produces: 19 catalog rows with ids/trailOrder/license text from spec §3.

- [ ] **Step 1: Insert the 14 playable rows** (trailOrder 6–19)

In `src/data/pieceCatalog.js`, add rows after `o-abre-alas` (trailOrder 5). Use the playable-row shape above. Exact ids, titles, composers, keys, meters, BPM, levels: spec §3.1. Use `externalUrl` from spec §5 for the 4 authored ones; for the 10 cantigas use the Wikisource URL from the spec and label "Wikisource — só a letra; melodia de tradição oral". `license`: "Domínio público (tradicional)" for cantigas, "Domínio público — Brasil (vida+70) — <autor> †<ano> — melodia embutida; cifra própria; letra não embutida" for authored ones. Each `patternId` must match Task 2 ids exactly.

- [ ] **Step 2: Insert the 5 PD listen-card rows** (trailOrder 81–85)

Use the listen-card shape above. ids/titles/composers/keys from spec §3.2 + `ultimo-desejo`. `source: "public-domain"`, **no `patternId`**, `externalUrl` from spec §5, `license` ends with "ficha de escuta (sem partitura embutida nesta rodada)". For `ultimo-desejo`, composer is `"Noel Rosa"` and license must say `"... PD 01/01/2008 — ficha de escuta; autoria sem Vadico conforme verificação"`.

- [ ] **Step 3: Run the catalog test and verify GREEN**

Run: `node --test src/data/pieceCatalog.test.js`
Expected: PASS for the new shape/order tests; all pre-existing catalog tests still pass.

- [ ] **Step 4: Verify playback helper behavior manually**

Run: `node -e "import('./src/lib/catalogPlayability.js').then(async m => { const c = await import('./src/data/pieceCatalog.js'); for (const id of ['brejeiro','odeon','ultimo-desejo']) console.log(id, m.getCatalogPlayback(c.getCatalogPiece(id))); })"`
Expected: `brejeiro` -> `{kind: 'pattern', ...}`; `odeon` and `ultimo-desejo` -> `null`.

- [ ] **Step 5: Commit (only with explicit João consent)**

`git add src/data/pieceCatalog.js && git commit -m "feat: add Module B catalog entries"`

## Task 4: Curate 19 video references

**Files:**
- Modify: `src/data/videoRefs.js`
- Test: `src/data/videoRefs.test.js` (existing guard, no change expected)

**Interfaces:**
- Consumes: `VIDEO_REFERENCES_BY_PIECE` shape `[{id,title,url,credit,source:"YouTube"}]`, `srcDoEmbed` from `../lib/videoLinks.js`.
- Produces: 19 new keys with >=1 video each, unique ids (`v-brejeiro1`, `v-brejeiro2`, ...).

- [ ] **Step 1: Look up 2 candidate videos per new entry** (performance + tutorial) on YouTube. Prefer channels in Portuguese for cantigas; piano/classical performances for Nazareth/Gonzaga/Abreu; study/tutorial for the rest.

- [ ] **Step 2: Verify every URL with the official oEmbed endpoint**

For each URL, fetch `https://www.youtube.com/oembed?url=<url>&format=json`. Copy `title` and `author_name` exactly into `title`/`credit`. Drop any URL that fails oEmbed. Record verified URLs in `docs/trilha-brasil-de-raiz-verificacao.md` (Task 5).

- [ ] **Step 3: Add arrays and keys in `src/data/videoRefs.js`**

Define `const BREJEIRO_VIDEOS = [...]`, etc., then add to `VIDEO_REFERENCES_BY_PIECE`: `brejeiro: BREJEIRO_VIDEOS, ...` for all 19 ids. Keep performance first (it becomes the embedded player).

- [ ] **Step 4: Run the guard test and verify GREEN**

Run: `node --test src/data/videoRefs.test.js`
Expected: PASS — every catalog piece has >=1 video, fields complete, ids unique, YouTube URLs.

- [ ] **Step 5: Commit (only with explicit João consent)**

`git add src/data/videoRefs.js && git commit -m "feat: curate Module B reference videos"`

## Task 5: License + verification documentation

**Files:**
- Modify: `docs/LICENCAS.md`
- Modify: `docs/trilha-brasil-de-raiz-verificacao.md`

**Interfaces:**
- Consumes: spec §5 (sources/licenses) + Task 4 oEmbed records + Task 1 pattern header measurements.
- Produces: auditable record for all 19 entries.

- [ ] **Step 1: Append 19 rows to `docs/LICENCAS.md`**

Use the existing table columns: piece | what's embedded | authorship/source edition | license | date. For the 14 playable, say "melodia + cifra (arranjo/cifra próprios)" and cite the source. For the 5 listen cards, say "ficha + link (sem notação embutida)". For `ultimo-desejo`, add "autoria: Noel Rosa apenas; verificação 03/12" per spec §2.

- [ ] **Step 2: Add "Módulo B (03–04/12/2026)" section to `docs/trilha-brasil-de-raiz-verificacao.md`**

For each of the 19 entries, one row/paragraph with: source URL, key+meter, death-year/PD rationale, and the 1–2 oEmbed-verified video URLs with title/channel.

- [ ] **Step 3: Commit (only with explicit João consent)**

`git add docs/LICENCAS.md docs/trilha-brasil-de-raiz-verificacao.md && git commit -m "docs: record Module B licenses and sources"`

## Task 6: Full verification

**Files:** none (verification only)

**Interfaces:**
- Consumes: all prior tasks.
- Produces: green test/lint/build signals and a list of 14 playable + 5 cards confirmed manually.

- [ ] **Step 1: Run the full test suite**

Run: `npm test`
Expected: all tests pass (previous baseline 555; count will grow with the new pattern/order assertions — report exact final count).

- [ ] **Step 2: Run lint**

Run: `npm run lint`
Expected: no oxlint errors.

- [ ] **Step 3: Run build**

Run: `npm run build`
Expected: Vite build succeeds.

- [ ] **Step 4: Spot-check UI data path**

Run a Node script that loads `PIECE_CATALOG` and prints, for each new entry, `id`, `trailOrder`, `source`, `patternId ?? "-"`, and `VIDEO_REFERENCES_BY_PIECE[id]?.length`. Expected: 14 rows with patternId + videos, 5 rows without patternId + videos, no empty video counts.

- [ ] **Step 5: Commit (only with explicit João consent)**

If all green and consent given: `git add -A && git commit -m "feat: complete Module B of Brasil de Raiz"`. No push/PR without a separate explicit request.
