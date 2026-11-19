import { StrictMode, useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { NavProvider, hashToPath, pathToHash } from '@/lib/nav';
import { matchRoute } from '@/screens/routes';
import { AppShell } from '@/ui/brand';
import '../app/globals.css';

(window as any).__EWD_HASH_ROUTER__ = true;

/** Hash router for the single-file preview (artifact pages only allow #name routes). */
function App() {
  const [path, setPath] = useState(() => hashToPath(location.hash));
  useEffect(() => {
    const f = () => { setPath(hashToPath(location.hash)); window.scrollTo(0, 0); };
    window.addEventListener('hashchange', f);
    return () => window.removeEventListener('hashchange', f);
  }, []);
  const nav = useMemo(() => ({
    path,
    navigate: (to: string, opts?: { replace?: boolean }) => {
      const p = to.split('#')[0] || '/';
      const h = pathToHash(p);
      if (opts?.replace) { history.replaceState(null, '', h ? `#${h}` : location.pathname + location.search); setPath(p); window.scrollTo(0, 0); }
      else if (('#' + h) === location.hash || (!h && !location.hash)) setPath(p);
      else location.hash = h;
    },
    back: () => history.back(),
  }), [path]);
  return <NavProvider value={nav}><AppShell>{matchRoute(path)}</AppShell></NavProvider>;
}

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);
