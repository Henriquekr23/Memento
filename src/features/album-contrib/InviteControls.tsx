'use client';

import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';

import { ACCOUNT_COPY } from '@/features/account/copy';
import { CopyField } from '@/features/album-view/CopyField';
import { ALBUM_VIEW_COPY } from '@/features/album-view/copy';
import { useLang } from '@/features/i18n/LangProvider';
import { useOrigin } from '@/hooks/useOrigin';
import type { AlbumInviteRole } from '@/lib/supabase/types';

import { closeInvite, openInvite } from './actions';

/**
 * O segundo link do álbum — o de convite —, visível só para o dono.
 *
 * Vale a pena dizer em voz alta o que ele **não** é, porque a palavra
 * "compartilhar" já está gasta: o link público (`ShareControls`) deixa ver; o
 * de convite deixa **mandar**. São portas opostas, e de propósito não estão no
 * mesmo interruptor — abrir o álbum para visitas e abrir para envios são
 * decisões diferentes, tomadas em momentos diferentes.
 *
 * Quem entra por aqui não vê o álbum e não muda nada nele: as fotos param numa
 * caixa de entrada e o dono decide uma a uma.
 *
 * Fase 3 · A3: o convite passou a ter **papel**. "Só mandar fotos" é o de
 * sempre; "mandar e montar" abre a bancada para quem entrar. Um papel por vez,
 * porque o álbum tem um token por vez — trocar o papel gera outro link, e o
 * anterior morre na hora. Dois links vivos com papéis diferentes pareceriam
 * mais generosos e seriam piores: revogar o de edição deixaria o de envio
 * aberto sem ninguém perceber.
 *
 * Na tela é a mesma linha do link público: interruptor, e o endereço embaixo
 * quando está ligado. Ligar começa sempre por "mandar fotos", o papel que dá
 * menos acesso. Desligar e ligar de novo é o que gera outro link.
 */
export function InviteControls({
  albumId,
  token: initial,
  role: initialRole,
  locked,
}: {
  albumId: string;
  /** `null` quando o convite está fechado. */
  token: string | null;
  /** Papel do convite corrente; `null` junto com o token. */
  role: AlbumInviteRole | null;
  /** Álbum finalizado: o convite continua existindo, mas não recebe mais nada. */
  locked: boolean;
}) {
  const router = useRouter();
  const { lang } = useLang();
  const t = ALBUM_VIEW_COPY[lang];
  const [token, setToken] = useState(initial);
  const [role, setRole] = useState<AlbumInviteRole>(initialRole ?? 'contribute');
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [pending, startTransition] = useTransition();

  const origin = useOrigin();
  const link = token ? `${origin}/contribuir/${token}` : '';

  function open(wanted: AlbumInviteRole) {
    setError(null);
    startTransition(async () => {
      const result = await openInvite(albumId, wanted);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setToken(result.data.token);
      setRole(result.data.role);
      router.refresh();
    });
  }

  function close() {
    setError(null);
    startTransition(async () => {
      const result = await closeInvite(albumId);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setToken(null);
      router.refresh();
    });
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setError(t.copyFailed);
    }
  }

  /** Trocar o papel gera outro link, e o anterior morre. */
  function pick(next: AlbumInviteRole) {
    if (next !== role && !pending) open(next);
  }

  const on = token !== null;
  const hint = locked
    ? t.inviteLocked
    : !on
      ? t.inviteOff
      : role === 'edit'
        ? t.inviteEdit
        : t.inviteContribute;

  return (
    <div className="av-item">
      <div className="av-item-head">
        <div className="av-item-text">
          <h3 className="av-item-title">{t.inviteTitle}</h3>
          <p className="ac-hint">{hint}</p>
        </div>
        {/* Finalizado, dá para encerrar um convite aberto, mas não abrir outro:
            o link nasceria sem receber nada. */}
        <button
          type="button"
          role="switch"
          aria-checked={on}
          aria-label={t.inviteTitle}
          disabled={pending || (locked && !on)}
          onClick={() => (on ? close() : open('contribute'))}
          className="ac-switch"
        >
          <span aria-hidden className="ac-switch-knob" />
        </button>
      </div>

      {on && !locked && (
        <>
          <div className="av-seg" role="group" aria-label={t.inviteRoleLabel}>
            {(['contribute', 'edit'] as const).map((option) => (
              <button
                key={option}
                type="button"
                aria-pressed={role === option}
                disabled={pending}
                onClick={() => pick(option)}
              >
                {option === 'edit' ? t.roleEdit : t.roleContribute}
              </button>
            ))}
          </div>
          <CopyField
            value={link}
            label={copied ? ACCOUNT_COPY[lang].copied : ACCOUNT_COPY[lang].copyLink}
            copied={copied}
            disabled={pending}
            onCopy={copy}
          />
          <p className="ac-hint">{t.inviteReplace}</p>
        </>
      )}

      {error && (
        <p role="alert" className="ac-error">
          {error}
        </p>
      )}
    </div>
  );
}
