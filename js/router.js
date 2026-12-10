Somar.define('router', function (require) {
  // Navegação por hash (#/rota/parametro): funciona offline e sem servidor.
  const routes = [];
  let notFound = null;

  function route(pattern, handler) {
    const keys = [];
    const re = new RegExp('^' + pattern.replace(/:(\w+)/g, (_, k) => { keys.push(k); return '([^/]+)'; }) + '$');
    routes.push({ re, keys, handler });
  }

  function fallback(handler) { notFound = handler; }

  function navigate(path, { replace = false } = {}) {
    const hash = '#' + path;
    if (replace) history.replaceState(null, '', hash);
    else if (location.hash !== hash) { location.hash = hash; return; }
    resolve();
  }

  function currentPath() {
    return location.hash.replace(/^#/, '') || '/';
  }

  function resolve() {
    const path = currentPath();
    for (const r of routes) {
      const m = path.match(r.re);
      if (m) {
        const params = {};
        r.keys.forEach((k, i) => { params[k] = decodeURIComponent(m[i + 1]); });
        return r.handler(params, path);
      }
    }
    if (notFound) notFound(path);
  }

  function startRouter() {
    window.addEventListener('hashchange', resolve);
    resolve();
  }

  return { route, fallback, navigate, currentPath, resolve, startRouter };
});
