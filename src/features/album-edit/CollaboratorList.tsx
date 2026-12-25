'use client';

import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';

import { ALBUM_VIEW_COPY } from '@/features/album-view/copy';
import { useLang } from '@/features/i18n/LangProvider';

import { removeCollaborator } from './actions';
import type { Collaborator } from './loadCollaborators';

/**
 * Quem está montando o álbum junto — e o botão de tirar.
 *
 * Existe porque fechar o convite **não** tira ninguém: o link deixa de deixar
 * gente nova entrar, e quem já entrou continua dentro. Sem esta lista, o dono
 * não teria como saber quem tem acesso à bancada nem como revogá-lo.
 */
export function CollaboratorList({
  albumId,
  collaborators,
}: {
  albumId: string;
  collaborators: Collaborator[];
}) {
  const router = useRouter();
  const { lang } = useLang();
  const t = ALBUM_VIEW_COPY[lang];
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  if (collaborators.length === 0) return null;

  function remove(userId: string) {
    setError(null);
    startTransition(async () => {
      const result = await removeCollaborator(albumId, userId);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      router.refresh();
    });
  }

  return (
    <div className="av-sub">
      <p className="ac-hint">{t.buildingTogether}</p>
      <ul className="av-people">
        {collaborators.map((person) => (
          <li key={person.userId} className="av-person">
            <span aria-hidden className="av-person-avatar">
              {(person.name || 'A').trim().charAt(0).toUpperCase()}
            </span>
            <span className="av-person-name">{person.name || t.someone}</span>
            <button
              type="button"
              onClick={() => remove(person.userId)}
              disabled={pending}
              className="af-link av-person-out"
              aria-label={t.removePersonAria(person.name || t.someone)}
            >
              {t.removePerson}
            </button>
          </li>
        ))}
      </ul>
      {error && (
        <p role="alert" className="ac-error">
          {error}
        </p>
      )}
    </div>
  );
}
