'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { paperById, spineWidth } from '@/features/album-print/spec';
import type {
  CoverElement,
  EditorAlbum,
  EditorLayoutId,
  EditorPage,
  PageTextBlock,
  PhotoFrame,
} from '@/types/album-editor';
import {
  MAX_SLOTS,
  layoutById,
  makeMotif,
  makePage,
  makeText,
} from '@/types/album-editor';
import type { Photo } from '@/types/photo';

import { emptyAlbum } from './emptyAlbum';
import { emptyHistory, record, step, type History, type HistoryScope } from './history';
import { relayoutPage } from './relayout';

/** Número mínimo de páginas: um álbum precisa de pelo menos uma folha aberta. */
const MIN_PAGES = 4;

/**
 * Quantas folhas o álbum ganha quando entram fotos demais para as que existem.
 * Páginas entram e saem sempre de duas em duas — é como a folha é impressa.
 */
const PAGES_PER_SHEET = 2;

/**
 * Leva a página `from` para a posição `to`; as do meio andam uma casa. A
 * página vai inteira — fotos, enquadramento, tipo e textos —, porque tudo isso
 * é dado da página. O lado da lombada não vai junto: ele é da posição (par à
 * esquerda, ímpar à direita), e a página assume o do lugar novo.
 *
 * Página espelhada (folha de uma foto só, de álbum antigo) ocupa duas casas e
 * não se divide: se o trecho que anda passa por uma, devolve `null` — e quem
 * chama sabe que nada mudou.
 */
export function movePageIn(
  pages: EditorPage[],
  from: number,
  to: number,
): EditorPage[] | null {
  const count = pages.length;
  if (from === to || from < 0 || to < 0 || from >= count || to >= count) return null;
  const lo = Math.min(from, to);
  const hi = Math.max(from, to);
  for (let i = lo; i <= hi; i += 1) {
    const left = i % 2 === 1 ? pages[i - 1] : null;
    if (pages[i].spread || left?.spread) return null;
  }
  const next = [...pages];
  const [page] = next.splice(from, 1);
  next.splice(to, 0, page);
  return next;
}

/** As mudanças já são o que está lá? Então não há o que registrar. */
function sameValues<T extends object>(target: T, changes: Partial<T>): boolean {
  return (Object.keys(changes) as (keyof T)[]).every((key) => target[key] === changes[key]);
}

/**
 * Estado do editor.
 *
 * Aqui mora só a **composição**. O acervo de fotos continua em `useAlbum`
 * (importação, EXIF, ordem cronológica) e chega como parâmetro: o editor sabe
 * *onde* cada foto está, não *de onde* ela veio. É essa divisão que deixa a
 * leitura de EXIF intacta enquanto a montagem muda por completo.
 */
export function useEditorAlbum(initial?: EditorAlbum) {
  const [{ album, history }, setState] = useState<{ album: EditorAlbum; history: History }>(
    () => ({ album: initial ?? emptyAlbum(), history: emptyHistory() }),
  );

  /* O gesto em curso, para o arraste inteiro virar uma entrada só na história.
     Escuta na captura da janela: chega antes de qualquer peça reagir ao toque. */
  const gesture = useRef({ id: 0, isHolding: false });
  useEffect(() => {
    const onDown = () => {
      gesture.current = { id: gesture.current.id + 1, isHolding: true };
    };
    const onUp = () => {
      gesture.current.isHolding = false;
    };
    window.addEventListener('pointerdown', onDown, true);
    window.addEventListener('pointerup', onUp, true);
    window.addEventListener('pointercancel', onUp, true);
    return () => {
      window.removeEventListener('pointerdown', onDown, true);
      window.removeEventListener('pointerup', onUp, true);
      window.removeEventListener('pointercancel', onUp, true);
    };
  }, []);

  /**
   * O único caminho de toda mudança feita por quem monta: aplica e registra na
   * história. `key` junta as mudanças seguidas da mesma coisa (digitar).
   * Quem devolve o mesmo álbum não mudou nada, e não vira entrada.
   */
  const setAlbum = useCallback(
    (update: (current: EditorAlbum) => EditorAlbum, key: string | null = null) => {
      const stamp = {
        key,
        at: Date.now(),
        gesture: gesture.current.id,
        isHolding: gesture.current.isHolding,
      };
      setState((current) => {
        const next = update(current.album);
        if (next === current.album) return current;
        return { album: next, history: record(current.history, current.album, next, stamp) };
      });
    },
    [],
  );

  /** Mudança que não é de ninguém (preenchimento automático): fora da história. */
  const setAlbumQuietly = useCallback((update: (current: EditorAlbum) => EditorAlbum) => {
    setState((current) => {
      const next = update(current.album);
      return next === current.album ? current : { ...current, album: next };
    });
  }, []);

  /** Desfaz ou refaz; devolve o álbum que ficou, ou `null` se não havia o quê. */
  const travel = useCallback(
    (scope: HistoryScope, direction: 'undo' | 'redo'): EditorAlbum | null => {
      const result = step(history, album, scope, direction);
      if (!result) return null;
      setState(result);
      return result.album;
    },
    [album, history],
  );

  const patch = useCallback((changes: Partial<EditorAlbum>) => {
    setAlbum((current) => ({ ...current, ...changes }), `album:${Object.keys(changes)}`);
  }, [setAlbum]);

  /* ── capa ────────────────────────────────────────────────────────────── */

  const updateElement = useCallback((id: string, changes: Partial<CoverElement>) => {
    setAlbum((current) => {
      const element = current.elements.find((item) => item.id === id);
      if (!element || sameValues(element, changes)) return current;
      return {
        ...current,
        elements: current.elements.map((item) =>
          item.id === id ? ({ ...item, ...changes } as CoverElement) : item,
        ),
      };
    }, `element:${id}:${Object.keys(changes)}`);
  }, [setAlbum]);

  /**
   * O texto do título acompanhando o nome do álbum que chegou de fora (a etapa
   * 1). Não é uma ação do editor: desfazer não devolve o nome antigo.
   */
  const syncTitle = useCallback((text: string) => {
    setAlbumQuietly((current) => ({
      ...current,
      elements: current.elements.map((element) =>
        element.kind === 'text' && element.role === 'title' ? { ...element, text } : element,
      ),
    }));
  }, [setAlbumQuietly]);

  /** O título nunca é removível: é ele que a lombada reflete. */
  const removeElement = useCallback((id: string) => {
    setAlbum((current) => ({
      ...current,
      elements: current.elements.filter(
        (element) =>
          element.id !== id || (element.kind === 'text' && element.role === 'title'),
      ),
    }));
  }, [setAlbum]);

  const addText = useCallback((text: string) => {
    // Entra embaixo do título, como subtítulo — no y 30 de antes ele caía em
    // cima da forma nova, que também nasce ali.
    const element = makeText({
      text,
      size: 7,
      y: 84,
      font: 'grotesk',
      uppercase: false,
      tracking: 0,
    });
    setAlbum((current) => ({ ...current, elements: [...current.elements, element] }));
    return element.id;
  }, [setAlbum]);

  /**
   * Emoji na capa: um texto de um caractere, sem caixa alta nem entreletra, no
   * terço de cima — onde a forma também nasce, mas menor que ela.
   */
  const addEmoji = useCallback((emoji: string) => {
    const element = makeText({
      role: 'emoji',
      text: emoji,
      size: 24,
      width: 34,
      y: 28,
      font: 'dm',
      uppercase: false,
      tracking: 0,
      leading: 1,
    });
    setAlbum((current) => ({ ...current, elements: [...current.elements, element] }));
    return element.id;
  }, [setAlbum]);

  const addMotif = useCallback(() => {
    const element = makeMotif({ shape: 'disc', y: 30, size: 34 });
    setAlbum((current) => ({ ...current, elements: [...current.elements, element] }));
    return element.id;
  }, [setAlbum]);

  /* ── miolo ───────────────────────────────────────────────────────────── */

  const updatePage = useCallback((index: number, changes: Partial<EditorPage>) => {
    setAlbum((current) => ({
      ...current,
      pages: current.pages.map((page, i) => (i === index ? { ...page, ...changes } : page)),
    }), `page:${index}:${Object.keys(changes)}`);
  }, [setAlbum]);

  /**
   * Troca o tipo da página. A foto que o tipo novo não mostra **não fica
   * escondida**: vai para o fim do álbum (`relayoutPage`). Devolve a página
   * para onde ela foi, para quem chamou poder avisar.
   */
  const changeLayout = useCallback(
    (index: number, layout: EditorLayoutId) => {
      const result = relayoutPage(album, index, layout);
      setAlbum(() => result.album);
      return result;
    },
    [album, setAlbum],
  );

  const updateFrame = useCallback(
    (pageIndex: number, slotIndex: number, changes: Partial<PhotoFrame>) => {
      setAlbum((current) => ({
        ...current,
        pages: current.pages.map((page, i) =>
          i === pageIndex
            ? {
                ...page,
                slots: page.slots.map((slot, k) =>
                  k === slotIndex ? { ...slot, ...changes } : slot,
                ),
              }
            : page,
        ),
      }), `frame:${pageIndex}:${slotIndex}:${Object.keys(changes)}`);
    },
    [setAlbum],
  );

  /* ── texto na página ──────────────────────────────────────────────────── */

  /**
   * Os blocos de texto são da **página**, não do álbum: é a página que carrega
   * a legenda daquela foto, e é ela que some quando a folha é removida. Guardar
   * a lista aqui — e não numa camada à parte indexada por página — é o que faz
   * remover uma folha remover o texto dela sem nenhum código a mais.
   */
  const addTextBlock = useCallback((pageIndex: number, block: PageTextBlock) => {
    setAlbum((current) => ({
      ...current,
      pages: current.pages.map((page, i) =>
        i === pageIndex ? { ...page, textBlocks: [...page.textBlocks, block] } : page,
      ),
    }));
    return block.id;
  }, [setAlbum]);

  const updateTextBlock = useCallback(
    (pageIndex: number, id: string, changes: Partial<PageTextBlock>) => {
      setAlbum((current) => ({
        ...current,
        pages: current.pages.map((page, i) =>
          i === pageIndex
            ? {
                ...page,
                textBlocks: page.textBlocks.map((block) =>
                  block.id === id ? { ...block, ...changes } : block,
                ),
              }
            : page,
        ),
      }), `text:${pageIndex}:${id}:${Object.keys(changes)}`);
    },
    [setAlbum],
  );

  const removeTextBlock = useCallback((pageIndex: number, id: string) => {
    setAlbum((current) => ({
      ...current,
      pages: current.pages.map((page, i) =>
        i === pageIndex
          ? { ...page, textBlocks: page.textBlocks.filter((block) => block.id !== id) }
          : page,
      ),
    }));
  }, [setAlbum]);

  const addSheet = useCallback(() => {
    setAlbum((current) => ({
      ...current,
      pages: [...current.pages, ...Array.from({ length: PAGES_PER_SHEET }, () => makePage())],
    }));
  }, [setAlbum]);

  /** Leva a página `from` para a posição `to` (ver `movePageIn`). */
  const movePage = useCallback((from: number, to: number) => {
    setAlbum((current) => {
      const pages = movePageIn(current.pages, from, to);
      return pages ? { ...current, pages } : current;
    });
  }, [setAlbum]);

  /**
   * Folha nova com uma foto já na primeira página dela — é o "soltar em Nova
   * página" da visão geral. Vindo de um quadro (`from`), a foto **muda** de
   * lugar: o quadro de origem esvazia, com o enquadramento indo junto.
   */
  const addSheetWithPhoto = useCallback(
    (photoId: string, from: { page: number; slot: number } | null) => {
      setAlbum((current) => {
        const source = from ? current.pages[from.page]?.slots[from.slot] : null;
        const pages = current.pages.map((page, i) =>
          from && i === from.page
            ? {
                ...page,
                slots: page.slots.map((slot, k) =>
                  k === from.slot ? { ...slot, photoId: null } : slot,
                ),
              }
            : page,
        );
        const first = makePage();
        first.slots[0] = source && source.photoId === photoId
          ? { ...source }
          : { ...first.slots[0], photoId };
        return { ...current, pages: [...pages, first, makePage()] };
      });
    },
    [setAlbum],
  );

  /** Remove a folha inteira — a página par e a ímpar que a formam. */
  const removeSheet = useCallback((pageIndex: number) => {
    setAlbum((current) => {
      if (current.pages.length <= MIN_PAGES) return current;
      const first = pageIndex - (pageIndex % 2);
      return {
        ...current,
        pages: current.pages.filter((_, i) => i !== first && i !== first + 1),
      };
    });
  }, [setAlbum]);

  /**
   * Distribui as fotos pelas páginas em ordem cronológica.
   *
   * É o primeiro contato do usuário com o álbum: as fotos que ele acabou de
   * enviar já aparecem no lugar certo, uma por página, na ordem em que foram
   * tiradas. Daí em diante ele arrasta o que quiser. Só mexe em quadros vazios
   * e em fotos que ainda não estão em nenhuma página — refazer o auto-preenche
   * nunca desmancha composição feita à mão.
   */
  const fillChronologically = useCallback((photos: Photo[]) => {
    setAlbumQuietly((current) => {
      const placed = new Set(
        current.pages.flatMap((page) =>
          page.slots.map((slot) => slot.photoId).filter((id): id is string => id !== null),
        ),
      );
      const queue = photos.filter((photo) => !placed.has(photo.id));
      if (queue.length === 0) return current;

      const pages = current.pages.map((page) => ({
        ...page,
        slots: page.slots.map((slot) => ({ ...slot })),
      }));

      let cursor = 0;
      for (const page of pages) {
        if (cursor >= queue.length) break;
        const capacity = layoutById(page.layout).slots;
        for (let k = 0; k < capacity && cursor < queue.length; k += 1) {
          if (page.slots[k].photoId === null) {
            page.slots[k].photoId = queue[cursor].id;
            cursor += 1;
          }
        }
      }

      // Sobrou foto: o álbum cresce de folha em folha até caber tudo.
      while (cursor < queue.length) {
        for (let n = 0; n < PAGES_PER_SHEET; n += 1) {
          const page = makePage();
          if (cursor < queue.length) {
            page.slots[0].photoId = queue[cursor].id;
            cursor += 1;
          }
          pages.push(page);
        }
      }

      return { ...current, pages };
    });
  }, [setAlbumQuietly]);

  /**
   * Troca o conteúdo de dois quadros, de qualquer página — foto e
   * enquadramento juntos: a foto leva o recorte escolhido para ela. Um dos dois
   * pode estar vazio, e aí a foto só muda de lugar.
   */
  const swapFrames = useCallback(
    (a: { page: number; slot: number }, b: { page: number; slot: number }) => {
      if (a.page === b.page && a.slot === b.slot) return;
      setAlbum((current) => {
        const first = current.pages[a.page]?.slots[a.slot];
        const second = current.pages[b.page]?.slots[b.slot];
        if (!first || !second) return current;
        return {
          ...current,
          pages: current.pages.map((page, i) => {
            if (i !== a.page && i !== b.page) return page;
            return {
              ...page,
              slots: page.slots.map((slot, k) => {
                if (i === a.page && k === a.slot) return { ...second };
                if (i === b.page && k === b.slot) return { ...first };
                return slot;
              }),
            };
          }),
        };
      });
    },
    [setAlbum],
  );

  /** Tira uma foto de todos os quadros em que ela apareça. */
  const dropPhoto = useCallback((photoId: string) => {
    setAlbum((current) => ({
      ...current,
      pages: current.pages.map((page) => ({
        ...page,
        slots: page.slots.map((slot) =>
          slot.photoId === photoId ? { ...slot, photoId: null } : slot,
        ),
      })),
    }));
  }, [setAlbum]);

  /* ── derivados ───────────────────────────────────────────────────────── */

  /** Espessura efetiva: a informada pela gráfica vence a calculada. */
  const spine = useMemo(() => {
    if (album.spine.mm) return album.spine.mm;
    return spineWidth(album.pages.length, paperById(album.paper).mm);
  }, [album.spine.mm, album.pages.length, album.paper]);

  /** Folhas: pares de páginas, do jeito que a impressão exige. */
  const sheets = useMemo(() => {
    const out: [number, number][] = [];
    for (let i = 0; i < album.pages.length; i += 2) out.push([i, i + 1]);
    return out;
  }, [album.pages.length]);

  /** Ids das fotos já colocadas em alguma página. */
  const usedPhotoIds = useMemo(
    () =>
      new Set(
        album.pages.flatMap((page) =>
          page.slots.map((slot) => slot.photoId).filter((id): id is string => id !== null),
        ),
      ),
    [album.pages],
  );

  return {
    album,
    travel,
    canUndo: (scope: HistoryScope) => history[scope].past.length > 0,
    canRedo: (scope: HistoryScope) => history[scope].future.length > 0,
    syncTitle,
    patch,
    spine,
    sheets,
    usedPhotoIds,
    updateElement,
    removeElement,
    addText,
    addEmoji,
    addMotif,
    updatePage,
    changeLayout,
    updateFrame,
    addTextBlock,
    updateTextBlock,
    removeTextBlock,
    addSheet,
    addSheetWithPhoto,
    removeSheet,
    movePage,
    fillChronologically,
    swapFrames,
    dropPhoto,
    maxSlots: MAX_SLOTS,
    minPages: MIN_PAGES,
  };
}

export type EditorAlbumState = ReturnType<typeof useEditorAlbum>;
