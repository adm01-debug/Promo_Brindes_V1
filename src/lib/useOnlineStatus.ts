import { useEffect, useState } from 'react';

/**
 * `navigator.onLine` sozinho responde "existe interface de rede?", nao "o
 * servidor responde". Por isso o estado comeca otimista (online) e so vira
 * offline quando o navegador dispara o evento `offline`.
 */
export function useOnlineStatus(): boolean {
  const [online, setOnline] = useState(() => (typeof navigator === 'undefined' ? true : navigator.onLine !== false));

  useEffect(() => {
    const goOnline = () => setOnline(true);
    const goOffline = () => setOnline(false);
    window.addEventListener('online', goOnline);
    window.addEventListener('offline', goOffline);
    setOnline(navigator.onLine !== false);
    return () => {
      window.removeEventListener('online', goOnline);
      window.removeEventListener('offline', goOffline);
    };
  }, []);

  return online;
}
