/**
 * Textos do editor de álbum, em pt e en.
 * Nenhuma string visível é escrita dentro de componente — regra do repositório.
 */

import type { Lang } from '@/features/i18n/lang';

export interface EditorCopy {
  /* topo */
  albumNameAria: string;
  albumNamePlaceholder: string;
  tabCover: string;
  tabPages: string;
  tabBook: string;
  tabGrid: string;
  /** A visão geral das páginas (na `/album`). */
  tabBoard: string;
  views: string;
  guides: string;
  guidesTip: string;
  export: string;
  meta: (spine: string, pages: number) => string;

  /* cores e fontes */
  colorSky: string;
  colorCobalt: string;
  colorRose: string;
  colorRed: string;
  colorYellow: string;
  colorGreen: string;
  colorCream: string;
  colorBlack: string;
  fontAnton: string;
  fontArchivo: string;
  fontBebas: string;
  fontSerif: string;
  fontGrotesk: string;
  fontDm: string;

  /* papéis */
  paperC150: string;
  paperC170: string;
  paperM170: string;
  paperC250: string;

  /* capa */
  colorGroup: string;
  colorPresets: string;
  colorCustomMode: string;
  colorCustom: string;
  colorPrimary: string;
  colorPrimaryNote: string;
  colorSecondary: string;
  colorSecondaryNote: string;
  colorContrastWarn: string;
  colorModeAria: string;
  addEmoji: string;
  emojiGroup: string;
  emojiPick: string;
  emojiOther: string;
  emojiOtherPlaceholder: string;
  emojiAria: (emoji: string) => string;
  emojiSwapAria: (emoji: string) => string;
  colorNote: string;
  elementsGroup: string;
  addText: string;
  addShape: string;
  elementsNote: string;
  titleGroup: string;
  textGroup: string;
  remove: string;
  fieldFont: string;
  fieldSize: string;
  fieldTracking: string;
  fieldLeading: string;
  fieldWidth: string;
  fieldRotation: string;
  fieldAlign: string;
  alignLeft: string;
  alignCenter: string;
  alignRight: string;
  fieldCase: string;
  caseUpper: string;
  caseOriginal: string;
  fieldPosition: string;
  titleNote: string;
  freeTextNote: (x: number, y: number) => string;
  untitled: string;

  /* formas */
  shapeGroup: string;
  shapeEye: string;
  shapeDisc: string;
  shapeArch: string;
  shapeStripes: string;
  shapeWaves: string;
  shapeFrame: string;
  fieldShapeSize: string;

  /* lombada */
  spineGroup: string;
  spineMeasure: string;
  spineAuto: string;
  spineManual: string;
  spineThickness: string;
  spineComputed: (mm: string, pages: number, paper: string, min: number) => string;
  spineDirection: string;
  spineAscending: string;
  spineDescending: string;
  spineOffset: string;
  spineSize: string;
  spineYear: string;
  spineOverflow: (safe: string) => string;

  /* contracapa */
  backGroup: string;
  backShow: string;
  backClean: string;
  backWithText: string;
  backPlaceholder: string;

  /* miolo */
  sheetGroup: string;
  sheetRange: (a: number, b: number) => string;
  sheetSpread: string;
  yes: string;
  no: string;
  sheetEditing: string;
  pageLabel: (n: number) => string;
  layoutFull: string;
  layoutInset: string;
  layoutDuoV: string;
  layoutDuoH: string;
  layoutTrio: string;
  layoutQuad: string;
  layoutText: string;
  layoutNote: (name: string) => string;
  pageHeadingPlaceholder: string;
  pageBodyPlaceholder: string;
  frameGroup: (i: number, total: number) => string;
  framePick: string;
  frameNumber: (i: number) => string;
  spreadPhotoGroup: string;
  fieldZoom: string;
  clearFrame: string;
  pageFill: string;
  pageFillHelp: string;
  fillBleed: string;
  fillMargin: string;
  pageGap: string;
  fieldFit: string;
  fitFill: string;
  fitFillNote: string;
  fitCover: string;
  fitContain: string;
  fitNote: string;
  recenterFrame: string;
  pageTextGroup: string;
  addCaption: string;
  addOverlay: string;
  addHeader: string;
  textNew: string;

  /* capa, revisada */
  coverTitlePlaceholder: string;
  titleMore: string;
  titleStyleGroup: string;
  done: string;
  moreAdjust: string;
  positionNote: string;
  positionLabel: (key: string) => string;
  spineNote: string;
  spineShowTitle: string;
  show: string;
  hide: string;
  spinePrint: string;
  spineManualNote: string;
  pageTextNote: string;
  fieldColor: string;
  colorInk: string;
  colorWhite: string;
  colorDark: string;
  fieldBackdrop: string;
  backdropNone: string;
  backdropPaper: string;
  backdropShade: string;
  fieldDepth: string;
  depthFront: string;
  depthBehind: string;
  removeText: string;
  pageNumbers: string;
  trayGroup: string;
  trayUpload: string;
  trayUsed: string;
  trayNote: string;
  trayEmpty: string;
  /** Página de texto escolhida: não há quadro onde pôr a foto. */
  trayNoFrame: string;
  trayPlaceAria: (name: string) => string;
  /** Trocar de tipo empurrou fotos para o fim do álbum. */
  layoutMoved: (count: number, page: number) => string;
  layoutMovedGo: string;
  frameEmptyNote: string;
  innerGroup: string;
  removeSheet: string;
  innerNote: (mm: string) => string;
  newSheet: string;
  prevSheet: string;
  nextSheet: string;

  /* impressão */
  printGroup: string;
  fieldPaper: string;
  printNote: (v: {
    trimW: number;
    trimH: number;
    bleed: number;
    fileW: number;
    fileH: number;
    safeOuter: number;
    safeSpine: number;
    glue: number;
    hinge: number;
  }) => string;

  /* miolo: gesto de folhear */
  flipHint: string;
  /* o mesmo gesto na leitura, onde a folha inteira é a alça */
  flipHintRead: string;

  /* livro 3d */
  orbitHint: string;

  /* zoom do palco */
  zoomGroup: string;
  zoomIn: string;
  zoomOut: string;
  zoomFit: string;

  /* desfazer */
  historyGroup: string;
  undo: string;
  undoTip: string;
  redo: string;
  redoTip: string;

  /* vazio */
  emptyTitle: string;
  emptyBody: string;

  /* tela de partida: escolher as fotos antes de abrir o editor */
  startCount: (n: number) => string;
  startOrderNote: string;
  startManualNote: string;
  startSortByDate: string;
  startRemovePhoto: (name: string) => string;
  startMoveLeft: string;
  startMoveRight: string;
  startConfirm: string;
  startConfirmHint: string;
}

const PT: EditorCopy = {
  albumNameAria: 'Nome do álbum',
  albumNamePlaceholder: 'Álbum sem nome',
  tabCover: 'Capa',
  tabPages: 'Páginas',
  tabBook: 'Livro',
  tabGrid: 'Grade',
  tabBoard: 'Visão geral',
  views: 'Vista',
  guides: 'Guias',
  guidesTip: 'Sangria, corte, área segura e vinco',
  export: 'Exportar',
  meta: (spine, pages) => `A5 · 148×210 mm · lombada ${spine} mm · ${pages} pág.`,

  colorSky: 'Azul céu',
  colorCobalt: 'Cobalto',
  colorRose: 'Rosa',
  colorRed: 'Vermelho',
  colorYellow: 'Amarelo',
  colorGreen: 'Verde',
  colorCream: 'Creme',
  colorBlack: 'Preto',
  fontAnton: 'Anton',
  fontArchivo: 'Archivo Black',
  fontBebas: 'Bebas Neue',
  fontSerif: 'Instrument Serif',
  fontGrotesk: 'Space Grotesk',
  fontDm: 'DM Sans',

  paperC150: 'Couché 150g',
  paperC170: 'Couché 170g',
  paperM170: 'Fosco 170g',
  paperC250: 'Couché 250g',

  colorGroup: 'Cor do álbum',
  colorPresets: 'Padrão',
  colorCustomMode: 'Personalizada',
  colorCustom: 'Personalizada',
  colorPrimary: 'Cor principal',
  colorPrimaryNote: 'Capa, contracapa e lombada.',
  colorSecondary: 'Cor secundária',
  colorSecondaryNote: 'Título, textos e formas.',
  colorContrastWarn: 'Pouco contraste: o título pode sumir na capa.',
  colorModeAria: 'Tipo de cor',
  addEmoji: '+ Emoji',
  emojiGroup: 'Emoji',
  emojiPick: 'Escolha um emoji',
  emojiOther: 'Outro emoji',
  emojiOtherPlaceholder: 'Cole ou digite',
  emojiAria: (emoji: string) => `Pôr ${emoji} na capa`,
  emojiSwapAria: (emoji: string) => `Trocar por ${emoji}`,
  colorNote:
    'Cor chapada na capa, contracapa e lombada. A segunda cor é usada no texto e nos grafismos.',
  elementsGroup: 'Elementos da capa',
  addText: '+ Texto',
  addShape: '+ Forma',
  elementsNote:
    'Clique num elemento da capa para editar. Arraste para posicionar, use as alças para girar e redimensionar, e as setas do teclado para ajuste fino.',
  titleGroup: 'Título',
  textGroup: 'Texto',
  remove: 'Remover',
  fieldFont: 'Fonte',
  fieldSize: 'Corpo',
  fieldTracking: 'Entreletra',
  fieldLeading: 'Entrelinha',
  fieldWidth: 'Largura',
  fieldRotation: 'Rotação',
  fieldAlign: 'Alinhar',
  alignLeft: 'Esquerda',
  alignCenter: 'Centro',
  alignRight: 'Direita',
  fieldCase: 'Caixa',
  caseUpper: 'MAIÚSCULAS',
  caseOriginal: 'Original',
  fieldPosition: 'Posição',
  titleNote:
    'Este é o título do álbum — o que você escrever aqui aparece também na lombada.',
  freeTextNote: (x, y) => `X ${x}% · Y ${y}% — arraste na capa ou use as setas.`,
  untitled: 'vazio',

  shapeGroup: 'Forma',
  shapeEye: 'Olho',
  shapeDisc: 'Disco',
  shapeArch: 'Arco',
  shapeStripes: 'Listras',
  shapeWaves: 'Ondas',
  shapeFrame: 'Moldura',
  fieldShapeSize: 'Tamanho',

  spineGroup: 'Lombada',
  spineMeasure: 'Medida',
  spineAuto: 'Calcular',
  spineManual: 'Informar',
  spineThickness: 'Espessura',
  spineComputed: (mm, pages, paper, min) =>
    `${mm} mm — ${pages} páginas em ${paper}, mais 0,6 mm de capa. Mínimo do gabarito: ${min} mm.`,
  spineDirection: 'Direção',
  spineAscending: 'de baixo p/ cima',
  spineDescending: 'de cima p/ baixo',
  spineOffset: 'Posição',
  spineSize: 'Corpo',
  spineYear: 'Ano',
  spineOverflow: (safe) =>
    `O texto passa da área segura da lombada (${safe} mm). Reduza o corpo ou acrescente páginas.`,

  backGroup: 'Contracapa',
  backShow: 'Mostrar',
  backClean: 'Limpa',
  backWithText: 'Com texto',
  backPlaceholder: 'Uma frase, uma data, um lugar.',

  sheetGroup: 'Folha',
  sheetRange: (a, b) => `páginas ${a}–${b}`,
  sheetSpread: 'Espelhado',
  yes: 'Sim',
  no: 'Não',
  sheetEditing: 'Editando',
  pageLabel: (n) => `Página ${n}`,
  layoutFull: 'Página inteira',
  layoutInset: 'Com margem',
  layoutDuoV: 'Duas lado a lado',
  layoutDuoH: 'Duas empilhadas',
  layoutTrio: 'Uma + duas',
  layoutQuad: 'Quatro',
  layoutText: 'Só texto',
  layoutNote: (name) =>
    `${name}. “Página inteira” é o padrão: a foto sangra até a borda do papel, e a dobra do livro entra por cima dela.`,
  pageHeadingPlaceholder: 'Título da página',
  pageBodyPlaceholder: 'Conte o que aconteceu aqui.',
  frameGroup: (i, total) => `Quadro ${i} de ${total}`,
  framePick: 'Quadro',
  frameNumber: (i) => `Quadro ${i}`,
  spreadPhotoGroup: 'Foto espelhada',
  fieldZoom: 'Zoom',
  clearFrame: 'Tirar foto do quadro',
  pageFill: 'Preenchimento',
  pageFillHelp:
    'Até a borda: as fotos vão até o limite do papel. Com margem: sobra uma moldura de papel em volta.',
  fillBleed: 'Até a borda',
  fillMargin: 'Com margem',
  pageGap: 'Respiro',
  fieldFit: 'Encaixe',
  fitFill: 'Preencher',
  fitFillNote: 'Ligado: a foto ocupa o quadro todo e o que sobra é cortado. Desligado: a foto aparece inteira, com papel em volta.',
  fitCover: 'Preencher',
  fitContain: 'Foto inteira',
  fitNote:
    'Preencher recorta o que passa do quadro; foto inteira mostra a imagem toda e deixa o papel aparecer. Nos dois, o zoom aproxima e o arraste escolhe o pedaço — sem nunca deixar sobrar papel dentro do quadro.',
  recenterFrame: 'Centralizar de novo',
  pageTextGroup: 'Texto na página',
  addCaption: '+ Legenda',
  addOverlay: '+ Sobre a foto',
  addHeader: '+ Topo',
  textNew: 'Escreva aqui',

  coverTitlePlaceholder: 'Nome do álbum',
  titleMore: 'Posição e mais ajustes',
  titleStyleGroup: 'Ajustes do título',
  done: 'Pronto',
  moreAdjust: 'Mais ajustes',
  positionNote: 'Atalhos de posição. Na capa, arraste o elemento para qualquer lugar; as setas do teclado fazem o ajuste fino.',
  positionLabel: (key) => ({ topLeft: 'Em cima, à esquerda', top: 'Em cima, no centro', topRight: 'Em cima, à direita', left: 'No meio, à esquerda', center: 'No centro', right: 'No meio, à direita', bottomLeft: 'Embaixo, à esquerda', bottom: 'Embaixo, no centro', bottomRight: 'Embaixo, à direita' } as Record<string, string>)[key] ?? key,
  spineNote: 'A lombada repete o título do álbum, na mesma fonte da capa.',
  spineShowTitle: 'Título na lombada',
  show: 'Mostrar',
  hide: 'Ocultar',
  spinePrint: 'Ajustes de impressão',
  spineManualNote: 'Espessura informada por você — use o valor que a gráfica passar.',
  pageTextNote:
    'Arraste o texto na página para posicionar. Dois cliques nele abrem a digitação; as alças mudam a largura e o corpo.',
  fieldColor: 'Cor',
  colorInk: 'Tinta',
  colorWhite: 'Branco',
  colorDark: 'Escuro',
  fieldBackdrop: 'Fundo',
  backdropNone: 'Nenhum',
  backdropPaper: 'Papel',
  backdropShade: 'Sombra',
  fieldDepth: 'Ordem',
  depthFront: 'Na frente',
  depthBehind: 'Atrás',
  removeText: 'Remover texto',
  pageNumbers: 'Número da página',
  trayGroup: 'Fotos fora das páginas',
  trayUpload: 'Enviar',
  trayUsed: 'já está numa página',
  trayNote: 'Clique para colocar no quadro selecionado, ou arraste até a página.',
  trayEmpty: 'Nenhuma foto ainda. Envie as fotos da viagem para começar.',
  trayNoFrame: 'Esta página é só texto. Escolha uma página com quadros, ou arraste a foto até ela.',
  trayPlaceAria: (name) => (name ? `Colocar ${name} no quadro selecionado` : 'Colocar no quadro selecionado'),
  layoutMoved: (count, page) =>
    count === 1
      ? `A foto que não coube foi para a página ${page}.`
      : `As ${count} fotos que não couberam foram para a página ${page}.`,
  layoutMovedGo: 'Ver',
  frameEmptyNote: 'Quadro vazio. Arraste uma foto até ele, ou escolha uma das fotos fora das páginas.',
  innerGroup: 'Miolo',
  removeSheet: 'Remover esta folha',
  innerNote: (mm) =>
    `Páginas entram e saem de duas em duas — é assim que a folha é impressa. Cada folha a mais engorda a lombada em ${mm} mm.`,
  newSheet: 'Nova folha',
  prevSheet: 'Folha anterior',
  nextSheet: 'Próxima folha',

  printGroup: 'Impressão',
  fieldPaper: 'Papel',
  printNote: (v) =>
    `Formato A5 retrato · área final ${v.trimW}×${v.trimH} mm · sangria ${v.bleed} mm em todos os lados (arquivo ${v.fileW}×${v.fileH} mm) · área segura ${v.safeOuter} mm nas bordas e ${v.safeSpine} mm no lado da lombada · área de cola ${v.glue} mm · vinco a ${v.hinge} mm. Conforme gabarito R1219, lombada quadrada.`,

  orbitHint: 'arraste para girar',
  flipHint: 'arraste a borda da folha para virar a página',
  flipHintRead: 'arraste a página para virar',

  zoomGroup: 'Escala',
  zoomIn: 'Aproximar',
  zoomOut: 'Afastar',
  zoomFit: 'Encaixar na tela',

  historyGroup: 'Desfazer e refazer',
  undo: 'Desfazer',
  undoTip: 'Desfazer (Ctrl+Z)',
  redo: 'Refazer',
  redoTip: 'Refazer (Ctrl+Shift+Z)',

  emptyTitle: 'Comece pelas fotos',
  emptyBody:
    'Envie as fotos da viagem. O Memento lê a data e a hora gravadas em cada arquivo e já monta as páginas em ordem — daí você reorganiza como quiser.',

  startCount: (n) => (n === 1 ? '1 foto escolhida' : `${n} fotos escolhidas`),
  startOrderNote:
    'Em ordem de data e hora, lidas do próprio arquivo. Arraste uma foto sobre outra para trocar de lugar — ou use as setas do cartão, que fazem o mesmo pelo teclado.',
  startManualNote:
    'Ordem definida por você. Fotos novas entram no fim da fila em vez de se misturarem à sequência.',
  startSortByDate: 'Voltar à ordem por data',
  startRemovePhoto: (name) => `Tirar ${name} do álbum`,
  startMoveLeft: 'Mover para trás',
  startMoveRight: 'Mover para a frente',
  startConfirm: 'Confirmar e montar o álbum',
  startConfirmHint:
    'Nada é enviado para lugar nenhum: o álbum abre aqui mesmo, no seu navegador. Dá para acrescentar e trocar fotos depois de abrir.',
};

const EN: EditorCopy = {
  albumNameAria: 'Album name',
  albumNamePlaceholder: 'Untitled album',
  tabCover: 'Cover',
  tabPages: 'Pages',
  tabBook: 'Book',
  tabGrid: 'Grid',
  tabBoard: 'Overview',
  views: 'View',
  guides: 'Guides',
  guidesTip: 'Bleed, trim, safe area and hinge',
  export: 'Export',
  meta: (spine, pages) => `A5 · 148×210 mm · spine ${spine} mm · ${pages} pp.`,

  colorSky: 'Sky blue',
  colorCobalt: 'Cobalt',
  colorRose: 'Rose',
  colorRed: 'Red',
  colorYellow: 'Yellow',
  colorGreen: 'Green',
  colorCream: 'Cream',
  colorBlack: 'Black',
  fontAnton: 'Anton',
  fontArchivo: 'Archivo Black',
  fontBebas: 'Bebas Neue',
  fontSerif: 'Instrument Serif',
  fontGrotesk: 'Space Grotesk',
  fontDm: 'DM Sans',

  paperC150: 'Coated 150gsm',
  paperC170: 'Coated 170gsm',
  paperM170: 'Matte 170gsm',
  paperC250: 'Coated 250gsm',

  colorGroup: 'Album colour',
  colorPresets: 'Presets',
  colorCustomMode: 'Custom',
  colorCustom: 'Custom',
  colorPrimary: 'Main colour',
  colorPrimaryNote: 'Cover, back cover and spine.',
  colorSecondary: 'Second colour',
  colorSecondaryNote: 'Title, text and shapes.',
  colorContrastWarn: 'Low contrast: the title may fade into the cover.',
  colorModeAria: 'Colour type',
  addEmoji: '+ Emoji',
  emojiGroup: 'Emoji',
  emojiPick: 'Pick an emoji',
  emojiOther: 'Another emoji',
  emojiOtherPlaceholder: 'Paste or type',
  emojiAria: (emoji: string) => `Put ${emoji} on the cover`,
  emojiSwapAria: (emoji: string) => `Swap for ${emoji}`,
  colorNote:
    'Flat colour on the cover, back and spine. The second colour carries the type and the shapes.',
  elementsGroup: 'Cover elements',
  addText: '+ Text',
  addShape: '+ Shape',
  elementsNote:
    'Click an element on the cover to edit it. Drag to place, use the handles to rotate and resize, and the arrow keys for fine adjustment.',
  titleGroup: 'Title',
  textGroup: 'Text',
  remove: 'Remove',
  fieldFont: 'Font',
  fieldSize: 'Size',
  fieldTracking: 'Tracking',
  fieldLeading: 'Leading',
  fieldWidth: 'Width',
  fieldRotation: 'Rotation',
  fieldAlign: 'Align',
  alignLeft: 'Left',
  alignCenter: 'Centre',
  alignRight: 'Right',
  fieldCase: 'Case',
  caseUpper: 'UPPERCASE',
  caseOriginal: 'Original',
  fieldPosition: 'Position',
  titleNote:
    'This is the album title — whatever you write here also shows on the spine.',
  freeTextNote: (x, y) => `X ${x}% · Y ${y}% — drag on the cover or use the arrows.`,
  untitled: 'empty',

  shapeGroup: 'Shape',
  shapeEye: 'Eye',
  shapeDisc: 'Disc',
  shapeArch: 'Arch',
  shapeStripes: 'Stripes',
  shapeWaves: 'Waves',
  shapeFrame: 'Frame',
  fieldShapeSize: 'Size',

  spineGroup: 'Spine',
  spineMeasure: 'Measure',
  spineAuto: 'Calculate',
  spineManual: 'Enter',
  spineThickness: 'Thickness',
  spineComputed: (mm, pages, paper, min) =>
    `${mm} mm — ${pages} pages on ${paper}, plus 0.6 mm of cover. Template minimum: ${min} mm.`,
  spineDirection: 'Direction',
  spineAscending: 'bottom to top',
  spineDescending: 'top to bottom',
  spineOffset: 'Position',
  spineSize: 'Size',
  spineYear: 'Year',
  spineOverflow: (safe) =>
    `The text runs past the spine safe area (${safe} mm). Reduce the size or add pages.`,

  backGroup: 'Back cover',
  backShow: 'Show',
  backClean: 'Clean',
  backWithText: 'With text',
  backPlaceholder: 'A sentence, a date, a place.',

  sheetGroup: 'Sheet',
  sheetRange: (a, b) => `pages ${a}–${b}`,
  sheetSpread: 'Spread',
  yes: 'Yes',
  no: 'No',
  sheetEditing: 'Editing',
  pageLabel: (n) => `Page ${n}`,
  layoutFull: 'Full page',
  layoutInset: 'With margin',
  layoutDuoV: 'Two side by side',
  layoutDuoH: 'Two stacked',
  layoutTrio: 'One + two',
  layoutQuad: 'Four',
  layoutText: 'Text only',
  layoutNote: (name) =>
    `${name}. “Full page” is the default: the photo bleeds to the paper edge, with the book fold drawn over it.`,
  pageHeadingPlaceholder: 'Page title',
  pageBodyPlaceholder: 'Tell what happened here.',
  frameGroup: (i, total) => `Frame ${i} of ${total}`,
  framePick: 'Frame',
  frameNumber: (i) => `Frame ${i}`,
  spreadPhotoGroup: 'Spread photo',
  fieldZoom: 'Zoom',
  clearFrame: 'Remove photo from frame',
  pageFill: 'Fill',
  pageFillHelp:
    'To the edge: photos run to the edge of the paper. With margin: a frame of paper is left around them.',
  fillBleed: 'To the edge',
  fillMargin: 'With margin',
  pageGap: 'Gap',
  fieldFit: 'Fit',
  fitFill: 'Fill',
  fitFillNote: 'On: the photo fills the frame and the rest is cropped. Off: the whole photo shows, with paper around it.',
  fitCover: 'Fill frame',
  fitContain: 'Whole photo',
  fitNote:
    'Fill frame crops whatever runs past the frame; whole photo shows the entire image and lets the paper show. In both, zoom moves closer and dragging picks the part — never leaving paper inside the frame.',
  recenterFrame: 'Recentre',
  pageTextGroup: 'Text on the page',
  addCaption: '+ Caption',
  addOverlay: '+ Over the photo',
  addHeader: '+ Top',
  textNew: 'Write here',

  coverTitlePlaceholder: 'Album name',
  titleMore: 'Position and more',
  titleStyleGroup: 'Title settings',
  done: 'Done',
  moreAdjust: 'More settings',
  positionNote: 'Position shortcuts. On the cover, drag the element anywhere; the arrow keys nudge it.',
  positionLabel: (key) => ({ topLeft: 'Top left', top: 'Top center', topRight: 'Top right', left: 'Middle left', center: 'Center', right: 'Middle right', bottomLeft: 'Bottom left', bottom: 'Bottom center', bottomRight: 'Bottom right' } as Record<string, string>)[key] ?? key,
  spineNote: 'The spine repeats the album title, in the same font as the cover.',
  spineShowTitle: 'Title on spine',
  show: 'Show',
  hide: 'Hide',
  spinePrint: 'Print settings',
  spineManualNote: 'Thickness set by you — use the value your printer gives you.',
  pageTextNote:
    'Drag the text on the page to place it. Double-click it to type; the handles change the width and the size.',
  fieldColor: 'Colour',
  colorInk: 'Ink',
  colorWhite: 'White',
  colorDark: 'Dark',
  fieldBackdrop: 'Backdrop',
  backdropNone: 'None',
  backdropPaper: 'Paper',
  backdropShade: 'Shade',
  fieldDepth: 'Order',
  depthFront: 'In front',
  depthBehind: 'Behind',
  removeText: 'Remove text',
  pageNumbers: 'Page number',
  trayGroup: 'Photos off the pages',
  trayUpload: 'Upload',
  trayUsed: 'already on a page',
  trayNote: 'Click to place in the selected frame, or drag onto the page.',
  trayEmpty: 'No photos yet. Upload the trip photos to start.',
  trayNoFrame: 'This is a text-only page. Pick a page with frames, or drag the photo onto one.',
  trayPlaceAria: (name) => (name ? `Place ${name} in the selected frame` : 'Place in the selected frame'),
  layoutMoved: (count, page) =>
    count === 1
      ? `The photo that didn't fit moved to page ${page}.`
      : `The ${count} photos that didn't fit moved to page ${page}.`,
  layoutMovedGo: 'View',
  frameEmptyNote: 'Empty frame. Drag a photo onto it, or pick one of the photos off the pages.',
  innerGroup: 'Inner pages',
  removeSheet: 'Remove this sheet',
  innerNote: (mm) =>
    `Pages come and go two at a time — that is how a sheet is printed. Each extra sheet thickens the spine by ${mm} mm.`,
  newSheet: 'New sheet',
  prevSheet: 'Previous sheet',
  nextSheet: 'Next sheet',

  printGroup: 'Printing',
  fieldPaper: 'Paper',
  printNote: (v) =>
    `A5 portrait · trim ${v.trimW}×${v.trimH} mm · ${v.bleed} mm bleed on every side (file ${v.fileW}×${v.fileH} mm) · safe area ${v.safeOuter} mm at the edges and ${v.safeSpine} mm on the spine side · glue area ${v.glue} mm · hinge at ${v.hinge} mm. Per template R1219, square spine.`,

  orbitHint: 'drag to rotate',
  flipHint: 'drag the edge of the sheet to turn the page',
  flipHintRead: 'drag the page to turn it',

  zoomGroup: 'Scale',
  zoomIn: 'Zoom in',
  zoomOut: 'Zoom out',
  zoomFit: 'Fit to screen',

  historyGroup: 'Undo and redo',
  undo: 'Undo',
  undoTip: 'Undo (Ctrl+Z)',
  redo: 'Redo',
  redoTip: 'Redo (Ctrl+Shift+Z)',

  emptyTitle: 'Start with the photos',
  emptyBody:
    'Upload the trip photos. Memento reads the date and time recorded in each file and lays the pages out in order — then you rearrange them however you like.',

  startCount: (n) => (n === 1 ? '1 photo chosen' : `${n} photos chosen`),
  startOrderNote:
    'In date and time order, read from the files themselves. Drag one photo onto another to swap them — or use the arrows on the card, which do the same from the keyboard.',
  startManualNote:
    'Your own order. New photos join the end of the queue instead of merging into the sequence.',
  startSortByDate: 'Back to date order',
  startRemovePhoto: (name) => `Remove ${name} from the album`,
  startMoveLeft: 'Move back',
  startMoveRight: 'Move forward',
  startConfirm: 'Confirm and build the album',
  startConfirmHint:
    'Nothing is uploaded anywhere: the album opens right here, in your browser. You can add and swap photos after it opens.',
};

export const EDITOR_COPY: Record<Lang, EditorCopy> = { pt: PT, en: EN };
