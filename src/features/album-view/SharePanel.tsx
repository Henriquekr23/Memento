'use client';

import { InviteControls } from '@/features/album-contrib/InviteControls';
import { CollaboratorList } from '@/features/album-edit/CollaboratorList';
import { FinishControls } from '@/features/album-edit/FinishControls';
import type { Collaborator } from '@/features/album-edit/loadCollaborators';
import { useLang } from '@/features/i18n/LangProvider';

import { ALBUM_VIEW_COPY } from './copy';
import type { LoadedAlbum } from './loadAlbum';
import { ShareControls } from './ShareControls';

/**
 * O que o dono faz com o álbum pronto: link público, convite e finalizar.
 *
 * Três linhas com o mesmo desenho — nome, uma frase e o controle à direita. O
 * que só importa depois de ligar (o endereço, o papel do convite) só aparece
 * com o interruptor ligado.
 */
export function SharePanel({
  album,
  collaborators,
}: {
  album: Pick<LoadedAlbum, 'id' | 'isPublic' | 'inviteToken' | 'inviteRole' | 'lockedAt'>;
  collaborators: Collaborator[];
}) {
  const { lang } = useLang();

  return (
    <section className="ac-card av-panel" aria-labelledby="av-panel-title">
      <header className="av-panel-head">
        <h2 id="av-panel-title" className="ac-card-title">
          {ALBUM_VIEW_COPY[lang].shareTitle}
        </h2>
      </header>
      <ShareControls albumId={album.id} isPublic={album.isPublic} variant="row" />
      <div className="av-group">
        <InviteControls
          albumId={album.id}
          token={album.inviteToken}
          role={album.inviteRole}
          locked={album.lockedAt !== null}
        />
        <CollaboratorList albumId={album.id} collaborators={collaborators} />
      </div>
      {/* Finalizar por último: é o gesto que encerra os outros. */}
      <FinishControls albumId={album.id} lockedAt={album.lockedAt} />
    </section>
  );
}
