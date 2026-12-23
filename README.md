# Memento — Keep the Journey

Monta o álbum de uma viagem a partir das fotos: lê os metadados EXIF, ordena por
data/hora, permite reordenar e compor as páginas à mão e exporta o álbum pronto
em PDF — capa, miolo e contracapa, uma página do arquivo por página do livro.

**Fase 1:** 100% client-side. Nenhuma foto sai do navegador, nenhum backend,
nenhum custo de infraestrutura.

**Fase 2 (atual):** conta **opcional** via Supabase, álbum salvo na nuvem e
link público. A Fase 1 continua inteira: montar o álbum e baixar o PDF não pede
login e não fala com servidor nenhum. Sem as variáveis do Supabase
configuradas, o app roda exatamente como na Fase 1 — o botão de salvar não
aparece e `npm run build` passa igual.

## Telas

| Rota | O que é |
| --- | --- |
| `/` | Landing: apresentação do produto, tema claro/escuro e português/inglês |
| `/album` | A aplicação: importar, montar, folhear e exportar o álbum |
| `/sobre` | Quem fez e por quê |
| `/obrigado` | Depois do download: cartão do álbum e convite para compartilhar |
| `/entrar` | Criar conta ou entrar (só quando o Supabase está configurado) |
| `/conta` | Nome, e-mail, senha e sair |
| `/albums` | Os álbuns guardados na nuvem |
| `/album/[id]` | O álbum salvo — a página que o link compartilhado abre |

## Visual

O sistema visual é o **Organic**: papel areia, acento terracota, cantos
arredondados e controles em pílula. Os tokens vivem em `src/app/globals.css` —
nenhum componente inventa cor, fonte ou espaçamento fora de lá. A landing e a
`/album` relêem os mesmos tokens com a paleta delas.

Os `.woff2` moram em `src/app/fonts/` e entram por `next/font/local`: sem
requisição a terceiros em execução, o que mantém a CSP (`font-src 'self'`)
intacta, e compilar não depende de rede.

## Rodar

```bash
npm install
npm run dev     # http://localhost:3000
```

Outros comandos: `npm run build`, `npm run lint`, `npx tsc --noEmit`.

Isso já dá o app inteiro da Fase 1 — importar, montar, folhear e exportar em
PDF, sem conta e sem servidor. Para ligar a nuvem, copie `.env.local.example`
para `.env.local` e preencha as duas variáveis do Supabase
(`supabase/CHECKLIST.md` explica onde achá-las). Sem elas, as telas de conta
avisam em vez de estourar e o botão de salvar não aparece.

## Como se monta um álbum

A `/album` tem cinco etapas, e dá para ir e voltar entre elas:

1. **Nome e fotos.** O nome se escreve na capa; as fotos entram por arraste ou
   seleção. Importar não avança sozinho.
2. **Ordem.** As fotos já divididas em páginas, uma coluna por página. A partida
   é **por dia e por formato**: uma página não mistura dois dias. Dá para voltar
   a "duas por página", reordenar, tirar e devolver fotos, e abrir cada dia com
   uma página de data.
3. **Páginas.** Tipo de página, enquadramento, zoom, textos, trocar fotos de
   lugar. Com desfazer e refazer.
4. **Capa.** Capa, lombada e contracapa, e o livro em 3D.
5. **Finalize.** Folhear, ver a **conferência** (página em branco, foto pequena
   demais para o papel, texto perto do corte), baixar o PDF ou salvar na nuvem.

O álbum em montagem fica **guardado no próprio aparelho** (IndexedDB), com as
fotos originais: recarregar a página oferece continuar de onde parou. Nada disso
é enviado, e "Apagar rascunho" limpa tudo.

## Impressão

O editor trabalha em milímetros, e as medidas de cada gráfica ficam num perfil
(`features/album-print/profiles.ts`). "Baixar para imprimir" gera um ZIP com a
capa aberta (contracapa, lombada e capa numa peça) e uma imagem JPEG de 300 dpi
por página, no gabarito do perfil.

O perfil atual ainda **não passou por um livro de prova**, então o botão só
aparece em `/album?impressao=teste`. Conferida a prova, `isProofed: true` no
perfil libera para todo mundo. Falta também a gráfica confirmar de que lado fica
a página 1 (`firstPageSide`).

## Estrutura

```
src/
├── app/                      # Rotas (App Router), ver a tabela de telas acima
├── features/
│   ├── landing/              # Página de entrada
│   ├── photo-upload/         # File[] → Photo[] (importPhotos.ts)
│   ├── exif-reader/          # exifr → PhotoExif normalizado
│   ├── album-builder/        # O acervo: fotos importadas, ordem, quem está fora
│   ├── album-flow/           # As cinco etapas da /album
│   ├── album-draft/          # O rascunho guardado no aparelho
│   ├── album-editor/         # O editor: capa, páginas, livro 3D, desfazer
│   ├── album-check/          # A conferência antes de baixar
│   ├── album-print/          # A régua de impressão e os perfis de gráfica
│   ├── album-export/         # pdf/ (para ler) e print/ (ZIP para a gráfica)
│   ├── album-save/           # Fase 2: upload, composição serializada
│   ├── album-view/           # Fase 2: leitura do álbum salvo, lista, link
│   ├── album-edit/ · album-contrib/   # Reeditar, montar junto, convites
│   ├── account/ · auth/      # Conta, entrar, criar conta
│   ├── i18n/ · theme/        # Idioma (pt/en) e claro/escuro
│   └── share/ · faq/ · about/ · thank-you/
├── components/               # ConfirmDialog, Logo, SiteNav, SiteFooter, Tooltip
├── lib/                      # Funções puras + lib/supabase/
├── proxy.ts                  # O antigo middleware.ts (renomeado no Next 16)
└── types/                    # Tipos de domínio

supabase/
├── schema.sql                # Tabelas, RLS, bucket: a fonte da verdade
└── CHECKLIST.md              # O passo a passo no painel do Supabase
```

As decisões de arquitetura, com o porquê de cada uma, estão em
**[CLAUDE.md](CLAUDE.md)**. As contas puras têm scripts de verificação em
`scripts/check*.mts`, rodados com `npx tsx`.

## Decisões que importam

- **EXIF ausente é a regra, não a exceção.** Prints, imagens editadas e fotos
  vindas de apps de mensagem chegam sem EXIF. Nesses casos vale a data do
  arquivo, e a foto aparece como "sem data".
- **Ordem manual vence a automática.** Depois que alguém mexe na ordem, fotos
  novas são anexadas em vez de reordenar tudo.
- **Tirar não é apagar.** Foto tirada do álbum continua na etapa 2 e volta com
  um toque.
- **PDF e ZIP sem biblioteca.** Cada página é desenhada num canvas do tamanho do
  papel e vira um JPEG; `pdfWriter.ts` e `zip.ts` empilham os JPEGs à mão, sem
  recompressão. Uma página por vez na memória.
- **Object URLs são revogados** quando deixam de ser usados, senão centenas de
  fotos vazam memória na aba.

## Segurança

Modelo de ameaças, controles e limitações assumidas: **[SECURITY.md](SECURITY.md)**.

Resumo em quatro linhas:

- **`connect-src` na CSP é a promessa virando garantia.** Sem back-end,
  `'self'` puro. Com back-end, a **origem exata** do projeto Supabase — nunca
  `*.supabase.co`, que deixaria mandar as fotos para qualquer projeto do mundo.
- **O original nunca sai da máquina.** O PDF é rasterizado num canvas e o que
  sobe para a nuvem é uma cópia redesenhada: o EXIF (inclusive o GPS) não
  atravessa nenhum dos dois caminhos.
- **Autorização é RLS**, ligada desde a primeira tabela — a chave publicável é
  pública por definição, e sem política ela daria acesso ao banco inteiro. Mas
  RLS autoriza, não filtra: listagem ainda precisa do próprio `where`.
- **Nenhum segredo no projeto.** O app roda inteiro com a chave publicável; a
  `service_role key` não é usada em lugar nenhum.

## Fase 2 — a nuvem, sem virar a porta de entrada

- **`album-save/composition.ts` é a fronteira.** A composição vira um JSON e
  volta por um parser que **nunca lança**: álbum salvo por versão antiga
  continua abrindo.
- **A página pública reusa o livro do editor**, só para leitura. Folhear *é* o
  produto.
- **Álbum salvo reabre para edição** no mesmo fluxo de etapas, e pode ser montado
  por mais de uma pessoa.
- **Conta é opcional e não navega.** `/album` nunca exige login; entrar só
  acontece ao clicar "Salvar na nuvem", e por um diálogo em linha, sem tirar a
  pessoa da montagem.
- **As fotos sobem direto do navegador para o Storage**, sem escala no servidor
  do Next: no free tier da Vercel, um álbum de 40 fotos passaria do limite de
  corpo de requisição.

Para configurar o Supabase: **[supabase/CHECKLIST.md](supabase/CHECKLIST.md)**.
