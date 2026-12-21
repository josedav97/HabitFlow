import { useCallback, useEffect, useState } from 'react';
import { hashForView, viewFromHash, type AppView } from './navigation';

/**
 * Enrutado mínimo basado en el hash de la URL: permite enlaces directos,
 * recarga en la misma vista y los botones atrás/adelante del navegador.
 */
export function useHashRoute(): [AppView, (view: AppView) => void] {
  const [view, setView] = useState<AppView>(() => viewFromHash(window.location.hash));

  useEffect(() => {
    const handleHashChange = () => setView(viewFromHash(window.location.hash));
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const navigate = useCallback((next: AppView) => {
    const hash = hashForView(next);
    if (window.location.hash !== hash) {
      window.location.hash = hash;
    }
    setView(next);
  }, []);

  return [view, navigate];
}
