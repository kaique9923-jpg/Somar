Somar.define('components/sheet', function (require) {
  // Folha inferior baseada em <dialog>. Retorna { el, close }.
  function openSheet(html, { onClose } = {}) {
    const dlg = document.createElement('dialog');
    dlg.className = 'sheet';
    dlg.innerHTML = `<div class="sheet-body"><div class="sheet-handle"></div>${html}</div>`;
    document.body.appendChild(dlg);
    const close = () => { if (dlg.open) dlg.close(); };
    dlg.addEventListener('close', () => { dlg.remove(); onClose && onClose(); });
    dlg.addEventListener('click', (e) => { if (e.target === dlg) close(); });
    dlg.showModal();
    return { el: dlg, close };
  }

  function confirmSheet(message, { confirmLabel = 'Excluir', danger = true } = {}) {
    return new Promise((resolve) => {
      let answered = false;
      const { el, close } = openSheet(`
        <div class="stack">
          <h2>${message}</h2>
          <div class="row" style="margin-top:8px">
            <button class="btn btn-ghost grow" data-a="no">Cancelar</button>
            <button class="btn ${danger ? 'btn-danger' : 'btn-primary'} grow" data-a="yes">${confirmLabel}</button>
          </div>
        </div>`, { onClose: () => { if (!answered) resolve(false); } });
      el.addEventListener('click', (e) => {
        const a = e.target.closest('[data-a]')?.dataset.a;
        if (!a) return;
        answered = true; resolve(a === 'yes'); close();
      });
    });
  }

  return { openSheet, confirmSheet };
});
