Somar.define('views/profile', function (require) {
  const { esc } = require('utils/dom');
  const { listProfiles } = require('models/profiles');
  const { setActiveProfile, activeProfileId, state } = require('state');
  const { applyTheme, avatar, setChrome } = require('shell');
  const { navigate } = require('router');

  function renderProfilePicker(view) {
    setChrome({ topbar: false, tabbar: false });
    const current = activeProfileId();
    view.innerHTML = `
      <section class="profile-screen">
        <div class="brand"><img src="assets/icons/icon.svg" alt=""><span class="name">Somar</span></div>
        <div class="stack">
          <h1>Quem está usando?</h1>
          <p class="muted">Você pode ver e editar os dados do outro perfil a qualquer momento.</p>
        </div>
        <div class="profile-options">
          ${listProfiles().map((p) => `
            <button class="profile-option" data-id="${p.id}" ${p.id === current ? 'aria-current="true"' : ''}>
              ${avatar(p, 'lg')}
              <span>${esc(p.name)}</span>
              <span class="theme-hint">${p.theme === 'dark' ? 'Tema preto e roxo' : 'Tema roxo e branco'}</span>
            </button>`).join('')}
        </div>
      </section>`;
    view.querySelectorAll('.profile-option').forEach((b) => b.addEventListener('click', () => {
      setActiveProfile(b.dataset.id);
      state.profileFilter = 'all';
      applyTheme();
      navigate('/dashboard');
    }));
  }

  return { renderProfilePicker };
});
