Somar.define('views/settings', function (require) {
  const db = require('store/db');
  const { setChrome } = require('shell');
  const { toast } = require('components/toast');
  const { confirmSheet } = require('components/sheet');
  const { todayISO } = require('utils/dates');

  const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
  const isStandalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;

  function renderSettings(view) {
    setChrome({ title: 'Ajustes', back: '/dashboard' });
    const counts = db.TABLES.map((t) => `${t}: ${db.all(t).length}`).join(' · ');
    view.innerHTML = `
      <div class="stack-lg">
        <section class="card stack">
          <h2>Perfil</h2>
          <a class="btn btn-ghost btn-block" href="#/perfil">Trocar perfil</a>
        </section>

        <section class="card stack">
          <h2>Instalar o app</h2>
          ${isStandalone ? '<p class="muted">O Somar já está instalado neste aparelho.</p>'
            : isIOS ? `<p class="muted">No iPhone, abra no Safari, toque em <b>Compartilhar</b> e depois em <b>Adicionar à Tela de Início</b>.</p>`
            : `<p class="muted">No Android, toque no botão abaixo ou use o menu do Chrome e escolha <b>Instalar app</b>.</p>
               <button class="btn btn-primary btn-block" id="install">Instalar app</button>`}
        </section>

        <section class="card stack">
          <h2>Backup</h2>
          <p class="muted">Os dados ficam só neste aparelho. Exporte um arquivo de vez em quando: limpar os dados do navegador apaga tudo.</p>
          <button class="btn btn-primary btn-block" id="export">Exportar backup (JSON)</button>
          <label class="btn btn-ghost btn-block">Importar backup<input type="file" id="import" accept="application/json,.json" hidden></label>
          <p class="muted" style="font-size:.75rem">${counts}</p>
        </section>

        <p class="muted" style="text-align:center;font-size:.8rem">Somar · Fase 1 · esquema v${db.getMeta().schema_version}</p>
      </div>`;

    view.querySelector('#install')?.addEventListener('click', async () => {
      const p = window.__installPrompt;
      if (!p) return toast('Use o menu do navegador e escolha "Instalar app".');
      p.prompt();
      await p.userChoice;
      window.__installPrompt = null;
    });

    view.querySelector('#export').addEventListener('click', () => {
      const blob = new Blob([JSON.stringify(db.exportAll(), null, 2)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `somar-backup-${todayISO()}.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    });

    view.querySelector('#import').addEventListener('change', async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const ok = await confirmSheet('Importar substitui todos os dados deste aparelho. Continuar?', { confirmLabel: 'Importar' });
      if (!ok) { e.target.value = ''; return; }
      try {
        db.importAll(JSON.parse(await file.text()));
        toast('Backup importado.');
      } catch (err) {
        toast(err.message || 'Não foi possível importar.');
      }
    });
  }

  return { renderSettings };
});
