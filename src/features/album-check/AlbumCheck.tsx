'use client';

import { useMemo } from 'react';

import { IconWarning } from '@/features/album-editor/icons';
import { printedPageCount, type PrintProfile } from '@/features/album-print/profiles';
import { useLang } from '@/features/i18n/LangProvider';
import type { EditorAlbum } from '@/types/album-editor';
import type { Photo } from '@/types/photo';

import { checkAlbum, type Issue } from './checkAlbum';
import { CHECK_COPY } from './copy';

/** O que ainda pede atenção no álbum, cada aviso com o caminho até a página. */
export function AlbumCheck({
  album,
  photos,
  profile,
  onOpenPage,
  onOpenCover,
}: {
  album: EditorAlbum;
  photos: readonly Photo[];
  /** Quando os arquivos da gráfica estão à mão: confere a contagem também. */
  profile?: PrintProfile;
  onOpenPage: (index: number | null) => void;
  onOpenCover: () => void;
}) {
  const { lang } = useLang();
  const t = CHECK_COPY[lang];
  const issues = useMemo(() => checkAlbum(album, photos, profile), [album, photos, profile]);

  if (issues.length === 0) return <p className="af-note">{t.ok}</p>;

  const textOf = ({ kind, count }: Issue) => {
    if (kind === 'unplaced') return t.unplaced(count);
    if (kind === 'pageCount') {
      if (!profile) return '';
      const { min, max } = profile.pages;
      return t.pageCount(printedPageCount(album.pages.length, profile), min, max);
    }
    return t.text[kind];
  };

  return (
    <section className="af-check" aria-labelledby="af-check-title">
      <h2 id="af-check-title" className="lp-h af-check-title">
        <IconWarning size={16} />
        {t.title}
      </h2>
      <ul>
        {issues.map((issue) => (
          <li key={issue.kind}>
            <span>{textOf(issue)}</span>
            <span className="af-check-links">
              {issue.kind === 'coverTextCut' && (
                <button type="button" className="af-link" onClick={onOpenCover}>
                  {t.cover}
                </button>
              )}
              {(issue.kind === 'unplaced' || issue.kind === 'pageCount') && (
                <button type="button" className="af-link" onClick={() => onOpenPage(null)}>
                  {t.pages}
                </button>
              )}
              {issue.pages.map((index) => (
                <button
                  key={index}
                  type="button"
                  className="af-link"
                  aria-label={t.pageAria(index + 1)}
                  onClick={() => onOpenPage(index)}
                >
                  {t.page(index + 1)}
                </button>
              ))}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
