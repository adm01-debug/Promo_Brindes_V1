import { useRef } from 'react';
import { Link, type LinkProps } from 'react-router-dom';
import { prefetchRoute } from '../lib/routePrefetch';

// N-083: o primeiro clique no menu pagava o download do pedaço da página.
// Passar o ponteiro ou chegar pelo teclado já começa a mesma importação que o
// clique faria; o clique continua sendo o que navega.
export function PrefetchLink({ to, onPointerEnter, onFocus, ...rest }: LinkProps) {
  const started = useRef(false);

  function start() {
    if (started.current) return;
    started.current = true;
    prefetchRoute(typeof to === 'string' ? to : to.pathname ?? '');
  }

  return (
    <Link
      to={to}
      {...rest}
      onPointerEnter={(event) => {
        start();
        onPointerEnter?.(event);
      }}
      onFocus={(event) => {
        start();
        onFocus?.(event);
      }}
    />
  );
}
