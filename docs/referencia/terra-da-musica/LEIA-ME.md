# Referência: ementas do Terra da Música

**Isto NÃO é conteúdo do app.** É o **mapa de assunto** extraído do site
`terradamusica.com.br/cursos/`, usado só para saber *o que* existe e em que
ordem de dificuldade. Nenhum texto, partitura, áudio ou vídeo de terceiros
entra no app — o conteúdo é autoral e escrito do zero.

## Arquivos

| Arquivo | O que é |
|---|---|
| `PIANO-CURRICULUM.md` | Ementa aula por aula dos 23 cursos de Piano e Teclado (1.253 aulas, 328 módulos, 78 h) |
| `cursos-ementa.json` | Os 42 cursos com módulo, aulas, nível, preço, série e descrição |

## Como foi extraído

Varredura de `https://terradamusica.com.br/cursos/` + todas as páginas
`/produto/*` (42), lendo a aba "Conteúdo do Curso" de cada uma. 38 das 42
páginas bateram exatamente com o contador de aulas declarado pelo próprio site.

## Uso

Serve de índice para o Lote 3 (a tela de Aulas, hoje "em breve"): cada bloco
do blueprint vira uma **trilha** nossa, com texto escrito por nós.
