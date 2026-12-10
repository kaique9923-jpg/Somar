Somar.define('components/pickers', function (require) {
  // Pequenos pedaços de interface reaproveitados entre telas.
  const { esc, icons } = require('utils/dom');
  const { monthLabel } = require('utils/dates');
  const { PALETTE } = require('store/seed');
  const { listProfiles } = require('models/profiles');

  function monthSwitch(month) {
    return `<div class="month-switch">
      <button class="icon-btn" data-month="-1" aria-label="Mês anterior">${icons.prev}</button>
      <div class="label">${esc(monthLabel(month))}</div>
      <button class="icon-btn" data-month="1" aria-label="Próximo mês">${icons.next}</button>
    </div>`;
  }

  function profileFilter(current) {
    const opts = [{ id: 'all', name: 'Ambos' }, ...listProfiles()];
    return `<div class="segmented" data-role="profile-filter">${opts.map((p) =>
      `<button type="button" data-v="${p.id}" class="${p.id === current ? 'on' : ''}">${esc(p.name)}</button>`).join('')}</div>`;
  }

  function colorOptions(selected, name = 'color') {
    return `<div class="color-options" data-color-name="${name}">${PALETTE.map((c) =>
      `<button type="button" data-color="${c}" class="${c === selected ? 'on' : ''}" style="background:${c}" aria-label="Cor ${c}"></button>`).join('')}
      <input type="hidden" name="${name}" value="${esc(selected)}"></div>`;
  }

  function bindColorOptions(root) {
    root.querySelectorAll('.color-options').forEach((box) => {
      box.addEventListener('click', (e) => {
        const b = e.target.closest('[data-color]');
        if (!b) return;
        box.querySelectorAll('[data-color]').forEach((x) => x.classList.toggle('on', x === b));
        box.querySelector('input').value = b.dataset.color;
      });
    });
  }

  function bindSegmented(root, selector, onPick) {
    root.querySelectorAll(selector).forEach((seg) => {
      seg.addEventListener('click', (e) => {
        const b = e.target.closest('button[data-v]');
        if (!b) return;
        seg.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b));
        onPick(b.dataset.v);
      });
    });
  }

  return { monthSwitch, profileFilter, colorOptions, bindColorOptions, bindSegmented };
});
