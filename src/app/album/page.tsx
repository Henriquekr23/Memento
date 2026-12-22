import { LocalAlbumFlow } from '@/features/album-draft/LocalAlbumFlow';

/**
 * /album: montar um álbum novo, em cinco etapas.
 *
 * O fluxo inteiro mora em `AlbumFlow`, porque reeditar um álbum guardado
 * (`/album/[id]/editar`) passa pelas mesmas etapas, semeadas com ele. Aqui ele
 * vem com o rascunho do aparelho por fora (`LocalAlbumFlow`).
 */
export default function AlbumPage() {
  return <LocalAlbumFlow />;
}
