Somar.define('app', function (require) {
  const db = require('store/db');
  const { runMigrations } = require('store/migrations');
  const { route, fallback, startRouter, resolve, navigate, currentPath } = require('router');
  const { activeProfileId } = require('state');
  const { getProfile } = require('models/profiles');
  const { applyTheme } = require('shell');
  const { toast } = require('components/toast');
  const { renderProfilePicker } = require('views/profile');
  const { renderDashboard } = require('views/dashboard');
  const { renderTransactions } = require('views/transactions');
  const { renderTransactionForm } = require('views/transaction-form');
  const { renderAccounts } = require('views/accounts');
  const { renderCategories } = require('views/categories');
  const { renderSettings } = require('views/settings');

  runMigrations();
  applyTheme();

  const view = document.getElementById('view');

  // Sem perfil escolhido neste aparelho, sempre começa pela escolha de perfil.
  function guarded(fn) {
    return (params, path) => {
      if (!getProfile(activeProfileId())) return navigate('/perfil', { replace: true });
      window.scrollTo(0, 0);
      fn(view, params, path);
    };
  }

  route('/perfil', () => renderProfilePicker(view));
  route('/dashboard', guarded(renderDashboard));
  route('/transacoes', guarded(renderTransactions));
  route('/nova', guarded((v) => renderTransactionForm(v, {})));
  route('/nova/:type', guarded((v, p) => renderTransactionForm(v, { type: p.type })));
  route('/transacao/:id', guarded((v, p) => renderTransactionForm(v, { id: p.id })));
  route('/contas', guarded(renderAccounts));
  route('/categorias', guarded(renderCategories));
  route('/ajustes', guarded(renderSettings));
  fallback(() => navigate(getProfile(activeProfileId()) ? '/dashboard' : '/perfil', { replace: true }));

  // Redesenha a tela atual quando os dados mudam (exceto formulários, para não perder o que foi digitado).
  let pending = false;
  db.onChange(() => {
    if (pending) return;
    pending = true;
    queueMicrotask(() => {
      pending = false;
      const p = currentPath();
      if (p.startsWith('/nova') || p.startsWith('/transacao/') || p === '/perfil') return;
      const y = window.scrollY;
      resolve();
      window.scrollTo(0, y);
    });
  });

  startRouter();

  // ---------- PWA ----------
  // O manifest só é ligado quando o app vem de um servidor (em file:// o navegador o bloqueia).
  if (/^https?:$/.test(location.protocol)) {
    const link = document.createElement('link');
    link.rel = 'manifest';
    link.href = 'manifest.webmanifest';
    document.head.appendChild(link);
  }
  // Em file:// (abrindo o index.html direto) não há service worker; o app funciona igual, só não instala.
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    window.addEventListener('load', async () => {
      try {
        const reg = await navigator.serviceWorker.register('sw.js');
        const offerUpdate = (worker) => toast('Atualização disponível', {
          action: 'Atualizar', duration: 0, onAction: () => worker.postMessage('skip-waiting'),
        });
        if (reg.waiting && navigator.serviceWorker.controller) offerUpdate(reg.waiting);
        reg.addEventListener('updatefound', () => {
          const w = reg.installing;
          w?.addEventListener('statechange', () => {
            if (w.state === 'installed' && navigator.serviceWorker.controller) offerUpdate(w);
          });
        });
        let reloaded = false;
        navigator.serviceWorker.addEventListener('controllerchange', () => {
          if (reloaded) return;
          reloaded = true;
          location.reload();
        });
      } catch (err) {
        console.warn('Service worker não registrado', err);
      }
    });
  }

  // Android/Chrome: guarda o convite de instalação para o botão em Ajustes.
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    window.__installPrompt = e;
  });

  return {  };
});
