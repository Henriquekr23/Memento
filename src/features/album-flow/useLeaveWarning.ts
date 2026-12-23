'use client';

import { useEffect, useRef } from 'react';

/**
 * A pergunta do navegador antes de fechar ou recarregar a página.
 *
 * `shouldWarn` só é chamada na hora de sair, então pode comparar o álbum
 * inteiro sem pesar em cada mudança.
 */
export function useLeaveWarning(shouldWarn: () => boolean) {
  const check = useRef(shouldWarn);
  useEffect(() => {
    check.current = shouldWarn;
  });
  useEffect(() => {
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      if (check.current()) event.preventDefault();
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, []);
}
