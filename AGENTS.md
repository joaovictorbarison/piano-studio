# Instruções para agentes

## Vídeos de referência do repertório

Toda peça adicionada a `PIECE_CATALOG` precisa de vídeos de referência no
YouTube, mostrados no detalhe da peça.

Ao adicionar uma peça:

1. Curar 2 vídeos: uma performance (primeira, vira o player embutido) e um
   tutorial de estudo, quando existirem.
2. Verificar cada URL pelo oEmbed oficial do YouTube
   (`https://www.youtube.com/oembed?url=<url>&format=json`) e copiar título e
   canal exatamente como devolvidos.
3. Adicionar as entradas em `VIDEO_REFERENCES_BY_PIECE`
   (`src/data/videoRefs.js`), keyed pelo `id` da peça.
4. Rodar `npm test`. `src/data/videoRefs.test.js` impede que uma peça entre no
   catálogo sem ao menos um vídeo.

Exceção: peças próprias do aluno (`source: "user-file"`, sem `catalogId`) não
recebem curadoria.
