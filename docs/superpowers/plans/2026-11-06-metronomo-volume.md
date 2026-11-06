# Correção do volume do metrônomo — plano de implementação

> **Para quem executa:** siga as tarefas em ordem. Cada tarefa termina com uma
> verificação própria.

**Objetivo:** impedir que a rolagem vertical altere o volume do metrônomo e
deixar o estado de mudo visível e reversível.

**Arquitetura:** a proteção do gesto fica no CSS (`touch-action: pan-y`); a
regra de silenciar/restaurar vira uma função pura testável em
`src/lib/metronome.js`; a interface usa essa função e mostra o percentual.

**Stack:** React 19, Tailwind CSS v4, Node test runner.

**Spec:** `docs/superpowers/specs/2026-11-06-metronomo-volume-design.md`

## Restrições globais

- Alvos de toque com pelo menos 44 px.
- Não alterar o modelo de dados nem a memória do metrônomo.
- Sem novas dependências.
- Manter o visual e os padrões existentes.

## Focos de revisão

- Gesto vertical sobre o slider deve rolar a página, não mudar o valor.
- Silenciar e reativar deve restaurar o último volume audível.
- Volume 0 precisa ser visível (percentual e ícone), não silencioso.
- O botão de mudo precisa de nome acessível que mude conforme o estado.
- O layout não pode estourar em 390 px.

---

### Tarefa 1: função pura de silenciar/restaurar

**Arquivos:**
- Modificar: `src/lib/metronome.js`
- Testar: `src/lib/metronome.test.js`

**Interfaces:**
- Produz: `getNextVolume(currentVolume, lastAudibleVolume) -> number`
  - Se o volume atual for maior que 0, devolve `0`.
  - Se for 0, devolve o último volume audível ou `0.8` como fallback.

- [ ] **Passo 1: escrever o teste que falha**

Adicionar ao `src/lib/metronome.test.js`:

```js
test("getNextVolume silencia e restaura o último volume audível", () => {
  assert.equal(getNextVolume(0.8, 0.8), 0);
  assert.equal(getNextVolume(0, 0.6), 0.6);
  assert.equal(getNextVolume(0, 0), 0.8);
  assert.equal(getNextVolume(0, -1), 0.8);
});
```

E importar `getNextVolume` no topo do arquivo.

- [ ] **Passo 2: rodar o teste e confirmar que falha**

```bash
npm test
```

Esperado: falha porque `getNextVolume` ainda não existe.

- [ ] **Passo 3: implementar em `src/lib/metronome.js`**

Adicionar depois de `clampVolume`:

```js
export function getNextVolume(currentVolume, lastAudibleVolume = 0.8) {
  const current = clampVolume(currentVolume);
  if (current > 0) return 0;

  const restored = clampVolume(lastAudibleVolume);
  return restored > 0 ? restored : 0.8;
}
```

- [ ] **Passo 4: rodar os testes**

```bash
npm test
```

Esperado: todos passando.

- [ ] **Passo 5: commit**

```bash
git add src/lib/metronome.js src/lib/metronome.test.js
git commit -m "Adiciona regra de silenciar e restaurar o volume"
```

---

### Tarefa 2: proteger os sliders e mostrar o volume

**Arquivos:**
- Modificar: `src/components/Metronome.jsx`
- Verificar: `src/components/Metronome.jsx` em 390 px

**Interfaces:**
- Consome: `getNextVolume` da Tarefa 1.

- [ ] **Passo 1: importar a função e criar a memória do último volume**

No topo de `Metronome.jsx`, importar `getNextVolume` de `../lib/metronome.js`.

Dentro do componente, depois do estado de volume:

```js
const lastAudibleVolumeRef = useRef(volume > 0 ? volume : 0.8);
```

- [ ] **Passo 2: criar os handlers**

```js
const handleVolumeChange = (nextVolume) => {
  const clamped = clampVolume(nextVolume);
  if (clamped > 0) lastAudibleVolumeRef.current = clamped;
  setVolume(clamped);
};

const toggleMute = () => {
  setVolume((previous) => {
    const next = getNextVolume(previous, lastAudibleVolumeRef.current);
    if (next > 0) lastAudibleVolumeRef.current = next;
    return next;
  });
};
```

- [ ] **Passo 3: atualizar o bloco de volume**

No cabeçalho de volume:
- mostrar o percentual: `{Math.round(volume * 100)}%`;
- trocar o ícone decorativo por um `button` com:
  - `onClick={toggleMute}`;
  - `aria-label` “Silenciar metrônomo” quando o volume for maior que 0;
  - `aria-label` “Ativar som do metrônomo” quando for 0;
  - classes de alvo de toque (`min-h-11 min-w-11`).

No `input` de volume:
- usar `onChange={(event) => handleVolumeChange(Number(event.target.value) / 100)}`;
- adicionar `touch-pan-y` à classe.

No `input` de BPM:
- adicionar `touch-pan-y` à classe.

- [ ] **Passo 4: rodar as verificações**

```bash
npm test
npm run lint
npm run build
```

Esperado: testes passando, lint só com o aviso conhecido, build concluído.

- [ ] **Passo 5: verificar no navegador**

Com o servidor aberto:
1. abrir a sessão e o metrônomo;
2. conferir o percentual e o botão de mudo;
3. silenciar e reativar, confirmando que o volume anterior volta;
4. em 390 px, conferir que o layout não estoura.

- [ ] **Passo 6: commit**

```bash
git add src/components/Metronome.jsx
git commit -m "Protege o volume do metronomo contra a rolagem"
```
