// Moldura do app: barra superior, barra de abas e tema do perfil ativo.
import { esc, initials, icons } from './utils/dom.js';
import { activeProfileId } from './state.js';
import { getProfile } from './models/profiles.js';

const THEME_COLORS = { dark: '#0b0a0f', light: '#ffffff' };

export function applyTheme() {
  const p = getProfile(activeProfileId());
  const theme = p?.theme || 'dark';
  document.documentElement.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]').setAttribute('content', THEME_COLORS[theme]);
}

export function avatar(profile, cls = '') {
  if (!profile) return '';
  return `<span class="avatar ${cls}" style="background:${esc(profile.color)}">${esc(initials(profile.name))}</span>`;
}

// opts: { title, tab, back, tabbar = true, topbar = true }
export function setChrome({ title = '', tab = null, back = null, tabbar = true, topbar = true } = {}) {
  const top = document.getElementById('topbar');
  const nav = document.getElementById('tabbar');
  const view = document.getElementById('view');
  top.hidden = !topbar;
  nav.hidden = !tabbar;
  view.classList.toggle('no-tabbar', !tabbar);
  nav.querySelectorAll('[data-tab]').forEach((a) => a.classList.toggle('active', a.dataset.tab === tab));
  if (!topbar) return;
  const p = getProfile(activeProfileId());
  top.innerHTML = back
    ? `<a class="icon-btn" href="#${esc(back)}" aria-label="Voltar">${icons.back}</a><div class="title">${esc(title)}</div>`
    : `<a class="profile-pill" href="#/perfil" title="Trocar perfil">${avatar(p)}<span>${esc(p?.name || '')}</span></a>
       <div class="title"></div>
       <a class="icon-btn" href="#/ajustes" aria-label="Ajustes">${icons.settings}</a>`;
}
