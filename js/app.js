import * as db from './store/db.js';
import { runMigrations } from './store/migrations.js';
import { route, fallback, startRouter, resolve, navigate, currentPath } from './router.js';
import { activeProfileId } from './state.js';
import { getProfile } from './models/profiles.js';
import { applyTheme } from './shell.js';
import { toast } from './components/toast.js';
import { renderProfilePicker } from './views/profile.js';
import { renderDashboard } from './views/dashboard.js';
import { renderTransactions } from './views/transactions.js';
import { renderTransactionForm } from './views/transaction-form.js';
import { renderAccounts } from './views/accounts.js';
import { renderCategories } from './views/categories.js';
import { renderSettings } from './views/settings.js';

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
if ('serviceWorker' in navigator) {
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
