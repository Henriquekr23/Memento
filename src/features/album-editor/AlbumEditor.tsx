'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { useMediaQuery } from '@/hooks/useMediaQuery';
import { useLang } from '@/features/i18n/LangProvider';
import { SPEC } from '@/features/album-print/spec';
import { formatMm } from '@/lib/format';
import type {
  CoverElement,
  EditorAlbum,
  PageTextBlock,
  PhotoFrame,
} from '@/types/album-editor';
import { resetFraming, titleOf } from '@/types/album-editor';
import type { Photo } from '@/types/photo';

import { Book3D } from './Book3D';
import { CoverInspector } from './CoverInspector';
import { CoverWrap, type SnapState } from './CoverWrap';
import { EDITOR_COPY } from './copy';
import { useTrackDrag } from './controls';
import { firstChangedPage, type HistoryScope } from './history';
import {
  IconBook,
  IconChevronLeft,
  IconChevronRight,
  IconDownload,
  IconGrid,
  IconLayers,
  IconPlus,
  IconRedo,
  IconRuler,
  IconTrash,
  IconType,
  IconUndo,
} from './icons';
import { SheetPreview } from './PageView';
import { PagesInspector } from './PagesInspector';
import type { PhotoResolver } from './PageContent';
import { SheetStage } from './SheetStage';
import { useSheetTurn } from './useSheetTurn';
import { useStageZoom } from './useStageZoom';
import { ZoomControls } from './ZoomControls';
import { accentFor, colorOf } from './palette';
import { clamp } from './useDrag';
import { movePageIn, useEditorAlbum } from './useEditorAlbum';

type View = 'cover' | 'pages' | 'book' | 'grid' | 'board';

/** A ordem do trilho das abas — é ela que o arraste percorre. */
const TAB_IDS: View[] = ['cover', 'pages', 'book', 'grid'];

/**
 * As abas de cada recorte do editor. A `/album` divide a bancada em duas
 * etapas: as páginas (a visão geral de quem chama, quando existe, e a folha
 * aberta) e a capa (capa e livro). A mesma instância atravessa as duas — é a
 * mesma composição, só muda o que está à mão.
 */
export type EditorMode = 'full' | 'pages' | 'cover';

function tabsFor(mode: EditorMode, hasBoard: boolean): View[] {
  if (mode === 'pages') return hasBoard ? ['board', 'pages'] : ['pages'];
  if (mode === 'cover') return ['cover', 'book'];
  return TAB_IDS;
}

/** O que a visão geral de quem chama (`renderBoard`) pode fazer na composição. */
export interface BoardApi {
  album: EditorAlbum;
  resolve: PhotoResolver;
  /** Tinta da página (a da cor de capa), para os textos da prévia. */
  ink: string;
  /** Página escolhida: é ela que o inspetor ao lado edita. */
  activePage: number;
  /** Quadro escolhido da página ativa — o que o inspetor enquadra. */
  selectedSlot: number;
  onSelectPage: (pageIndex: number) => void;
  /** Escolhe página e quadro de uma vez: o inspetor passa a editar aquele quadro. */
  onSelectFrame: (frame: FrameRef) => void;
  /** Abre a folha da página para o ajuste fino (enquadramento, zoom, texto). */
  onOpenPage: (pageIndex: number) => void;
  /** Troca o conteúdo de dois quadros (um deles pode estar vazio). */
  onSwapFrames: (from: FrameRef, to: FrameRef) => void;
  /** Põe uma foto da bandeja num quadro. */
  onPlacePhoto: (to: FrameRef, photoId: string) => void;
  /** Tira a foto do quadro; ela volta para a bandeja. */
  onClearFrame: (frame: FrameRef) => void;
  onAddSheet: () => void;
  /**
   * Folha nova com esta foto na primeira página. `from` é o quadro de onde ela
   * saiu (arraste de quadro); `null` quando vem da bandeja.
   */
  onDropToNewSheet: (photoId: string, from: FrameRef | null) => void;
  onRemoveSheet: (pageIndex: number) => void;
  /** Leva a página para outra posição; `false` se não dá (página espelhada no caminho). */
  canMovePage: (from: number, to: number) => boolean;
  onMovePage: (from: number, to: number) => void;
  canRemoveSheet: boolean;
}

export interface FrameRef {
  page: number;
  slot: number;
}

export interface AlbumEditorProps {
  /** Acervo: fotos já importadas, com EXIF lido e em ordem cronológica. */
  photos: Photo[];
  /** Nome do álbum, controlado por fora (é ele que vai para a nuvem). */
  name: string;
  onName: (name: string) => void;
  /** Composição carregada do banco, quando existe. */
  initialAlbum?: EditorAlbum;
  onChange?: (album: EditorAlbum) => void;
  onExport?: (album: EditorAlbum) => void;
  /** Ações do produto (salvar na nuvem, compartilhar) montadas pela página. */
  actions?: React.ReactNode;
  /**
   * Recorte da bancada (ver `EditorMode`). Fora do `full`, também saem as
   * guias de impressão e a ficha técnica do topo.
   */
  mode?: EditorMode;
  /** Página já escolhida ao abrir (veio de um aviso da conferência). */
  initialPage?: number;
  /** A visão geral das páginas, desenhada por quem chama (modo `pages`). */
  renderBoard?: (api: BoardApi) => React.ReactNode;
}

/**
 * O editor do álbum: capa, miolo, livro e grade numa tela só.
 *
 * Ele substituiu o `album-book/`, que derivava as páginas da ordem da lista de
 * fotos. Aqui a composição é explícita — cada quadro guarda o id da foto — o
 * que era a única forma de sustentar capa editável, lombada e área segura em
 * milímetros. A ordem cronológica não sumiu: ela é o **estado inicial**
 * (`fillChronologically`), e continua sendo o que o usuário vê antes de mexer
 * em qualquer coisa.
 */
export function AlbumEditor({
  photos,
  name,
  onName,
  initialAlbum,
  onChange,
  onExport,
  actions,
  mode = 'full',
  initialPage = 0,
  renderBoard,
}: AlbumEditorProps) {
  const simple = mode !== 'full';
  const { lang } = useLang();
  const copy = EDITOR_COPY[lang];

  const state = useEditorAlbum(initialAlbum);
  const {
    album,
    spine,
    sheets,
    updateFrame,
    addSheet,
    removeSheet,
    minPages,
    fillChronologically,
  } = state;

  const tabIds = useMemo(() => tabsFor(mode, !!renderBoard), [mode, renderBoard]);
  const [rawView, setView] = useState<View>(tabIds[0]);
  /* Trocar de recorte (páginas ⇄ capa) leva para a primeira aba dele, sem
     efeito: a aba guardada só vale se existir no recorte atual. */
  const view: View = tabIds.includes(rawView) ? rawView : tabIds[0];
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [snap, setSnap] = useState<SnapState>({ x: false, y: false });
  const [guides, setGuides] = useState(false);
  const [sheetIndex, setSheetIndex] = useState(Math.floor(initialPage / 2));
  const [selectedSlot, setSelectedSlot] = useState(0);
  const [selectedTextId, setSelectedTextId] = useState<string | null>(null);
  const [activeSide, setActiveSide] = useState<'left' | 'right'>(
    initialPage % 2 === 0 ? 'left' : 'right',
  );
  /** Escala de encaixe: quanto o álbum precisa medir para caber na bancada. */
  const [fitPpm, setFitPpm] = useState(1.7);

  const tabsRef = useRef<HTMLDivElement>(null);
  const railRef = useRef<HTMLElement>(null);
  /* O trilho das visões fica em pé ao lado da bancada e deita abaixo de
     960 px — o mesmo corte do CSS (`.ae-rail`). O gesto segue o eixo dele. */
  const railFlat = useMediaQuery('(max-width: 960px)');
  const viewportRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const zoom = useStageZoom(stageRef);

  /* O zoom multiplica o encaixe em vez de substituí-lo: assim "100%" quer
     dizer "o álbum inteiro na tela" em qualquer janela, e mudar o tamanho da
     janela não perde a aproximação escolhida. */
  const ppm = fitPpm * zoom.zoom;

  const color = colorOf(album);
  const accent = accentFor(color);

  /* O nome do álbum é o texto do título da capa — e, por tabela, da lombada. */
  const titleElement = album.elements.find(
    (element) => element.kind === 'text' && element.role === 'title',
  );

  useEffect(() => {
    if (!titleElement || titleElement.kind !== 'text') return;
    if (titleElement.text === name) return;
    state.syncTitle(name);
    // Só o nome dispara: `syncTitle` é estável, e o texto do título é o alvo.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [name, titleElement?.id]);

  /** O nome escrito aqui dentro: uma ação, que o "Desfazer" devolve. */
  const renameAlbum = (next: string) => {
    if (titleElement) state.updateElement(titleElement.id, { text: next });
    onName(next);
  };

  /* Fotos recém-importadas caem nas páginas em ordem, sem desmanchar nada. */
  useEffect(() => {
    if (photos.length === 0) return;
    fillChronologically(photos);
  }, [photos, fillChronologically]);

  useEffect(() => {
    onChange?.(album);
  }, [album, onChange]);

  /* ── escala do palco: o álbum sempre cabe na área disponível ──────────── */
  /* A medida sai do **visor**, não do palco: o palco rola, e uma barra de
     rolagem que aparece encolhe a medida, que encolhe o álbum, que faz a barra
     sumir — vai e volta enquanto a janela estiver perto do limite. O visor não
     rola nunca, então mede o mesmo com zoom e sem. */
  useEffect(() => {
    const fit = () => {
      const node = viewportRef.current;
      const stage = stageRef.current;
      if (!node || !stage) return;

      const box = getComputedStyle(stage);
      const padX = parseFloat(box.paddingLeft) + parseFloat(box.paddingRight);
      const padY = parseFloat(box.paddingTop) + parseFloat(box.paddingBottom);
      const availableW = node.clientWidth - padX;
      const availableH = node.clientHeight - padY;
      const bleed = SPEC.bleed * 2;

      let needW: number;
      let needH = SPEC.trim.h + bleed;

      if (view === 'cover') needW = SPEC.trim.w * 2 + spine + bleed;
      else if (view === 'pages') needW = (SPEC.trim.w + bleed) * 2;
      else if (view === 'book') {
        // A caixa do livro é pouco maior que o próprio livro: na pose de
        // repouso ele projeta ~90% da largura da capa, e a folga que sobra é
        // para a sombra no chão. Com 1,5× ele virava um selo no meio da mesa.
        needW = SPEC.trim.w * 1.34;
        needH = SPEC.trim.h * 1.3;
      } else return;

      // Teto e piso da escala: sem eles o álbum vira um selo numa tela larga
      // ou estoura o palco numa estreita.
      setFitPpm(clamp(Math.min(availableW / needW, availableH / needH), 0.45, 3));
    };

    fit();
    const observer = new ResizeObserver(fit);
    const node = viewportRef.current;
    if (node) observer.observe(node);
    return () => observer.disconnect();
  }, [view, spine]);

  /* ── teclado: ajuste fino, desselecionar, remover ─────────────────────── */
  const selectedElement: CoverElement | null =
    album.elements.find((element) => element.id === selectedId) ?? null;

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target?.matches?.('input, textarea, select')) return;

      if (event.key === 'Escape') {
        setSelectedId(null);
        setSelectedTextId(null);
        return;
      }
      if (!selectedElement) return;

      const step = event.shiftKey ? 4 : 0.6;
      const moves: Record<string, ['x' | 'y', number]> = {
        ArrowLeft: ['x', -1],
        ArrowRight: ['x', 1],
        ArrowUp: ['y', -1],
        ArrowDown: ['y', 1],
      };

      const move = moves[event.key];
      if (move) {
        event.preventDefault();
        const [axis, direction] = move;
        state.updateElement(selectedElement.id, {
          [axis]: Math.round((selectedElement[axis] + direction * step) * 100) / 100,
        });
      }

      const removable =
        !(selectedElement.kind === 'text' && selectedElement.role === 'title');
      if ((event.key === 'Delete' || event.key === 'Backspace') && removable) {
        event.preventDefault();
        state.removeElement(selectedElement.id);
        setSelectedId(null);
      }
    };

    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedElement]);

  /* ── fotos ────────────────────────────────────────────────────────────── */
  const photoUrls = useMemo(
    () => new Map(photos.map((photo) => [photo.id, photo.previewUrl])),
    [photos],
  );
  const resolve = useCallback<PhotoResolver>(
    (photoId) => (photoId ? photoUrls.get(photoId) ?? null : null),
    [photoUrls],
  );

  /* ── folha corrente ───────────────────────────────────────────────────── */
  const safeSheet = clamp(sheetIndex, 0, Math.max(0, sheets.length - 1));
  const [leftIndex, rightIndex] = sheets[safeSheet] ?? [0, 1];
  const leftPage = album.pages[leftIndex];
  const rightPage = album.pages[rightIndex];

  const turn = useSheetTurn(sheets.length, safeSheet, setSheetIndex);

  const onFrame = (pageIndex: number, slot: number, changes: Partial<PhotoFrame>) =>
    updateFrame(pageIndex, slot, changes);

  const onDropPhoto = (pageIndex: number, slot: number, photoId: string) => {
    setSelectedSlot(slot);
    // A foto troca; o encaixe escolhido para aquele quadro fica.
    const fit = album.pages[pageIndex]?.slots[slot]?.fit ?? 'cover';
    updateFrame(pageIndex, slot, { photoId, ...resetFraming(fit) });
  };

  /* ── a visão geral de quem chama ──────────────────────────────────────── */
  const activePage = activeSide === 'left' ? leftIndex : rightIndex;
  const selectPage = (pageIndex: number) => {
    setSheetIndex(Math.floor(pageIndex / 2));
    setActiveSide(pageIndex % 2 === 0 ? 'left' : 'right');
    setSelectedSlot(0);
    setSelectedTextId(null);
  };
  const boardApi: BoardApi = {
    album,
    resolve,
    ink: color.ink,
    activePage,
    selectedSlot,
    onSelectPage: selectPage,
    onSelectFrame: (frame) => {
      selectPage(frame.page);
      setSelectedSlot(frame.slot);
    },
    onOpenPage: (pageIndex) => {
      selectPage(pageIndex);
      setView('pages');
    },
    onSwapFrames: (from, to) => {
      state.swapFrames(from, to);
      selectPage(to.page);
      setSelectedSlot(to.slot);
    },
    onPlacePhoto: (to, photoId) => onDropPhoto(to.page, to.slot, photoId),
    onClearFrame: (frame) => updateFrame(frame.page, frame.slot, { photoId: null }),
    onAddSheet: addSheet,
    onDropToNewSheet: (photoId, from) => {
      const page = album.pages.length;
      state.addSheetWithPhoto(photoId, from);
      selectPage(page);
    },
    onRemoveSheet: removeSheet,
    canMovePage: (from, to) => movePageIn(album.pages, from, to) !== null,
    onMovePage: (from, to) => {
      if (movePageIn(album.pages, from, to) === null) return;
      state.movePage(from, to);
      // A página escolhida segue a página arrastada até o lugar novo.
      selectPage(to);
    },
    canRemoveSheet: album.pages.length > minPages,
  };

  /* ── desfazer e refazer ───────────────────────────────────────────────── */
  const scope: HistoryScope = view === 'cover' || view === 'book' ? 'cover' : 'pages';

  const travel = (direction: 'undo' | 'redo') => {
    const next = state.travel(scope, direction);
    if (!next) return;
    if (scope === 'cover') {
      // O nome do álbum mora fora do editor, e o título é ele.
      const title = titleOf(next);
      if (title && title.text !== name) onName(title.text);
      return;
    }
    // A mudança tem de acontecer à vista de quem desfez.
    const changed = firstChangedPage(album.pages, next.pages);
    if (changed !== null && changed !== activePage) selectPage(changed);
  };
  const travelRef = useRef(travel);
  useEffect(() => {
    travelRef.current = travel;
  });
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey) || event.altKey) return;
      const key = event.key.toLowerCase();
      if (key !== 'z' && key !== 'y') return;
      // Dentro de um campo de texto, desfazer é o do próprio campo. O controle
      // deslizante também é `input`, mas não tem o que desfazer sozinho.
      const target = event.target as HTMLElement | null;
      if (target?.matches?.('input:not([type="range"]), textarea, select')) return;
      if (target?.isContentEditable) return;
      event.preventDefault();
      travelRef.current(key === 'y' || event.shiftKey ? 'redo' : 'undo');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const onTextChange = (
    pageIndex: number,
    id: string,
    changes: Partial<PageTextBlock>,
  ) => state.updateTextBlock(pageIndex, id, changes);

  const onSelectText = (pageIndex: number, id: string | null) => {
    setActiveSide(pageIndex === leftIndex ? 'left' : 'right');
    setSelectedTextId(id);
  };

  const allTabs: { id: View; label: string; icon: React.ReactNode }[] = [
    { id: 'cover', label: copy.tabCover, icon: <IconType size={13} /> },
    { id: 'pages', label: copy.tabPages, icon: <IconLayers size={13} /> },
    { id: 'book', label: copy.tabBook, icon: <IconBook size={13} /> },
    { id: 'grid', label: copy.tabGrid, icon: <IconGrid size={13} /> },
    { id: 'board', label: copy.tabBoard, icon: <IconGrid size={13} /> },
  ];
  const tabs = tabIds
    .map((id) => allTabs.find((tab) => tab.id === id))
    .filter((tab): tab is (typeof allTabs)[number] => tab !== undefined);

  /* As abas são um interruptor: segurar e arrastar passeia por elas e solta na
     mais próxima. O clique direto numa aba continua valendo. */
  const pickTab = useCallback((next: number) => setView(tabIds[next]), [tabIds]);
  const tabTrack = useTrackDrag(
    tabsRef,
    tabIds.length,
    Math.max(0, tabIds.indexOf(view)),
    pickTab,
  );
  /* O trilho do lado (etapas 3 e 4) é o mesmo interruptor, em pé: segurar a
     pílula e arrastar até a outra visão. O respiro de 8 px é o do CSS. */
  const railTrack = useTrackDrag(
    railRef,
    tabIds.length,
    Math.max(0, tabIds.indexOf(view)),
    pickTab,
    { axis: railFlat ? 'x' : 'y', pad: railFlat ? 6 : 8 },
  );

  return (
    <div
      className={`ae${simple ? ` ae-split ae-mode-${mode}` : ''}`}
      style={{ '--ae-accent': accent } as React.CSSProperties}
    >
      {!simple && (
      <div className="ae-top">
        <div className="ae-brand">
          <span
            className="ae-dot"
            aria-hidden
            style={{ background: color.bg, boxShadow: `inset -3px 0 0 ${color.ink}` }}
          />
          <input
            className="ae-name"
            value={name}
            aria-label={copy.albumNameAria}
            placeholder={copy.albumNamePlaceholder}
            onChange={(event) => renameAlbum(event.target.value)}
          />
        </div>

        {/* Uma folga de cada lado das abas: elas ficam no meio da barra
            independente do que a marca à esquerda e as ações à direita
            carregam. Com folga só de um lado, elas colavam na marca e a barra
            ficava pesada à esquerda. */}
        <span className="ae-spacer" />

        <div
          className={`ae-tabs${tabTrack.dragging ? ' is-dragging' : ''}`}
          ref={tabsRef}
          role="group"
          aria-label={copy.views}
          onPointerDown={tabTrack.onPointerDown}
          onKeyDown={tabTrack.onKeyDown}
        >
          <span className="ae-tab-knob" aria-hidden style={tabTrack.knobStyle} />
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              className={view === tab.id ? 'is-on' : ''}
              aria-pressed={view === tab.id}
              /* Numa bancada estreita o rótulo some e sobra o ícone — sem isto
                 o botão fica sem nome para o leitor de tela e sem dica para o
                 ponteiro. */
              aria-label={tab.label}
              title={tab.label}
              onClick={() => setView(tab.id)}
            >
              {tab.icon}
              <span className="ae-tab-text">{tab.label}</span>
            </button>
          ))}
        </div>

        <span className="ae-spacer" />
        {!simple && (
          <span className="ae-meta ae-meta-top">
            {copy.meta(formatMm(spine, 2), album.pages.length)}
          </span>
        )}

        <div className="ae-actions">
          {!simple && (
            <button
              type="button"
              className={`ae-btn${guides ? ' is-on' : ''}`}
              aria-pressed={guides}
              title={copy.guidesTip}
              onClick={() => setGuides((value) => !value)}
            >
              <IconRuler size={13} /> <span className="ae-btn-text">{copy.guides}</span>
            </button>
          )}

          {actions}

          {onExport && (
            <button
              type="button"
              className="ae-btn is-primary"
              aria-label={copy.export}
              title={copy.export}
              onClick={() => onExport(album)}
            >
              <IconDownload size={13} /> <span className="ae-btn-text">{copy.export}</span>
            </button>
          )}
        </div>
      </div>
      )}

      <div className="ae-body">
        {/* Nas etapas 3 e 4 as visões ficam de lado, num cartão só delas: o que
            se vê (centro) e o que se muda (direita) não dividem mais a barra
            do topo com o nome do álbum. */}
        {simple && (
          <nav
            ref={railRef}
            className={`ae-rail${railTrack.dragging ? ' is-dragging' : ''}`}
            aria-label={copy.views}
            onPointerDown={railTrack.onPointerDown}
            onKeyDown={railTrack.onKeyDown}
          >
            <span className="ae-rail-knob" aria-hidden style={railTrack.knobStyle} />
            {tabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                className={view === tab.id ? 'is-on' : ''}
                aria-pressed={view === tab.id}
                aria-label={tab.label}
                title={tab.label}
                onClick={() => setView(tab.id)}
              >
                {tab.icon}
                <span className="ae-rail-text">{tab.label}</span>
              </button>
            ))}
          </nav>
        )}
        <div className="ae-main">
          {/* O visor não rola; o palco dentro dele rola. É essa divisão que
              deixa o controle de escala parado no canto enquanto o álbum
              ampliado corre por baixo. */}
          <div className="ae-viewport" ref={viewportRef}>
            {view === 'board' && renderBoard && (
              <div className="ae-board">{renderBoard(boardApi)}</div>
            )}
            <div
              className="ae-stage"
              ref={stageRef}
              style={view === 'board' ? { display: 'none' } : undefined}
            >
              {view === 'cover' && (
                <CoverWrap
                  album={album}
                  spine={spine}
                  ppm={ppm}
                  guides={guides}
                  selectedId={selectedId}
                  onSelect={setSelectedId}
                  onChange={state.updateElement}
                  snap={snap}
                  setSnap={setSnap}
                  titlePlaceholder={copy.coverTitlePlaceholder}
                />
              )}

              {view === 'book' && (
                <Book3D album={album} spine={spine} ppm={ppm} hint={copy.orbitHint} />
              )}

              {view === 'pages' && leftPage && rightPage && (
                <SheetStage
                  album={album}
                  sheets={sheets}
                  sheetIndex={safeSheet}
                  turn={turn}
                  ppm={ppm}
                  guides={guides}
                  ink={color.ink}
                  resolve={resolve}
                  activeSide={activeSide}
                  onActiveSide={setActiveSide}
                  selectedSlot={selectedSlot}
                  onSelectSlot={setSelectedSlot}
                  onFrame={onFrame}
                  onDropPhoto={onDropPhoto}
                  selectedTextId={selectedTextId}
                  onSelectText={onSelectText}
                  onTextChange={onTextChange}
                  hideNumber={!album.showPageNumbers}
                  hint={copy.flipHint}
                />
              )}

              {view === 'grid' && (
                <div className="ae-grid">
                  {sheets.map(([a, b], index) => (
                    /* A lixeira é **irmã** do botão que abre a folha, nunca
                       filha: botão dentro de botão não é HTML válido, e o
                       clique de dentro nunca chegaria inteiro ao lugar certo. */
                    <div className="ae-grid-item" key={album.pages[a].id}>
                      <button
                        type="button"
                        style={{ display: 'block', textAlign: 'left', width: '100%' }}
                        onClick={() => {
                          setSheetIndex(index);
                          setView('pages');
                        }}
                      >
                        <span
                          className={`ae-grid-cell${safeSheet === index ? ' is-on' : ''}`}
                          style={{
                            display: 'block',
                            aspectRatio: `${SPEC.trim.w * 2} / ${SPEC.trim.h}`,
                          }}
                        >
                          <SheetPreview
                            pages={album.pages}
                            left={a}
                            right={b}
                            ink={color.ink}
                            ppm={0.72}
                            resolve={resolve}
                          />
                        </span>
                        <span className="ae-meta" style={{ display: 'block', marginTop: 6 }}>
                          {a + 1}–{b + 1}
                        </span>
                      </button>
                      <button
                        type="button"
                        className="ae-sheet-del"
                        aria-label={copy.removeSheet}
                        title={copy.removeSheet}
                        disabled={album.pages.length <= minPages}
                        onClick={() => removeSheet(a)}
                      >
                        <IconTrash size={14} />
                      </button>
                    </div>
                  ))}
                  <button
                    type="button"
                    className="ae-grid-add"
                    style={{ aspectRatio: `${SPEC.trim.w * 2} / ${SPEC.trim.h}` }}
                    onClick={addSheet}
                  >
                    <IconPlus size={18} />
                    <span style={{ fontSize: 11.5 }}>{copy.newSheet}</span>
                  </button>
                </div>
              )}
            </div>
            {/* A grade não tem escala própria — as miniaturas dela são de
                tamanho fixo. Um controle que não muda nada é pior que a
                ausência dele. */}
            {view !== 'grid' && view !== 'board' && <ZoomControls zoom={zoom} copy={copy} />}
            <div className="ae-zoom ae-history" role="group" aria-label={copy.historyGroup}>
              <button
                type="button"
                aria-label={copy.undo}
                title={copy.undoTip}
                disabled={!state.canUndo(scope)}
                onClick={() => travel('undo')}
              >
                <IconUndo size={15} />
              </button>
              <button
                type="button"
                aria-label={copy.redo}
                title={copy.redoTip}
                disabled={!state.canRedo(scope)}
                onClick={() => travel('redo')}
              >
                <IconRedo size={15} />
              </button>
            </div>
          </div>

          {(view === 'pages' || view === 'grid') && (
            <div className="ae-strip">
              <button
                type="button"
                className="ae-btn is-icon"
                aria-label={copy.prevSheet}
                disabled={safeSheet === 0}
                onClick={() => turn.go('prev')}
              >
                <IconChevronLeft size={14} />
              </button>

              {sheets.map(([a, b], index) => (
                <span className="ae-thumb-wrap" key={album.pages[a].id}>
                  <button
                    type="button"
                    className={`ae-thumb${safeSheet === index ? ' is-on' : ''}`}
                    aria-pressed={safeSheet === index}
                    aria-label={copy.sheetRange(a + 1, b + 1)}
                    onClick={() => setSheetIndex(index)}
                  >
                    <span
                      style={{
                        position: 'absolute',
                        inset: '0 0 11px 0',
                        overflow: 'hidden',
                        display: 'block',
                      }}
                    >
                      <SheetPreview
                        pages={album.pages}
                        left={a}
                        right={b}
                        ink={color.ink}
                        ppm={0.2}
                        resolve={resolve}
                      />
                    </span>
                    <span className="ae-thumb-label">
                      {a + 1}–{b + 1}
                    </span>
                  </button>
                  <button
                    type="button"
                    className="ae-sheet-del"
                    aria-label={copy.removeSheet}
                    title={copy.removeSheet}
                    disabled={album.pages.length <= minPages}
                    onClick={() => removeSheet(a)}
                  >
                    <IconTrash size={12} />
                  </button>
                </span>
              ))}

              <button
                type="button"
                className="ae-btn is-icon"
                aria-label={copy.newSheet}
                onClick={addSheet}
              >
                <IconPlus size={14} />
              </button>
              <button
                type="button"
                className="ae-btn is-icon"
                aria-label={copy.nextSheet}
                disabled={safeSheet >= sheets.length - 1}
                onClick={() => turn.go('next')}
              >
                <IconChevronRight size={14} />
              </button>
            </div>
          )}
        </div>

        <aside className="ae-inspector">
          {(view === 'cover' || view === 'book') && (
            <CoverInspector
              state={state}
              copy={copy}
              selectedId={selectedId}
              onSelect={setSelectedId}
              name={name}
              onName={renameAlbum}
            />
          )}

          {(view === 'pages' || view === 'grid' || view === 'board') && (
            <PagesInspector
              state={state}
              copy={copy}
              leftIndex={leftIndex}
              rightIndex={rightIndex}
              activeSide={activeSide}
              onActiveSide={setActiveSide}
              selectedSlot={selectedSlot}
              onSelectSlot={setSelectedSlot}
              selectedTextId={selectedTextId}
              onSelectText={setSelectedTextId}
              context={view === 'board' ? 'board' : 'sheet'}
              photos={photos}
              resolve={resolve}
              onGoToPage={selectPage}
            />
          )}
        </aside>
      </div>
    </div>
  );
}
