Somar.define('views/accounts', function (require) {
  const { esc } = require('utils/dom');
  const { formatBRL, parseToCents } = require('utils/money');
  const { setChrome, avatar } = require('shell');
  const { state, visibleProfileIds, activeProfileId } = require('state');
  const { listProfiles, getProfile } = require('models/profiles');
  const { listAccounts, saveAccount, deleteAccount, accountBalance, accountTypeInfo, getAccount } = require('models/accounts');
  const { ACCOUNT_TYPES, PALETTE } = require('store/seed');
  const { openSheet, confirmSheet } = require('components/sheet');
  const { profileFilter, colorOptions, bindColorOptions, bindSegmented } = require('components/pickers');
  const { toast } = require('components/toast');
  const { resolve } = require('router');

  function renderAccounts(view) {
    setChrome({ tab: 'contas' });
    const profiles = listProfiles().filter((p) => visibleProfileIds().includes(p.id));
    const archived = listAccounts({ profileIds: visibleProfileIds(), includeArchived: true }).filter((a) => a.archived);
    const total = listAccounts({ profileIds: visibleProfileIds() }).reduce((s, a) => s + accountBalance(a.id), 0);

    view.innerHTML = `
      <div class="stack-lg">
        <div class="row-between"><h1>Contas</h1><button class="btn btn-primary btn-sm" id="add">+ Nova conta</button></div>
        ${profileFilter(state.profileFilter)}
        <div class="card row-between"><span class="muted">Saldo total</span><strong class="num ${total < 0 ? 'expense' : ''}">${formatBRL(total)}</strong></div>
        ${profiles.map((p) => {
          const accs = listAccounts({ profileIds: [p.id] });
          return `<section>
            <div class="row" style="margin-bottom:8px">${avatar(p)}<h2>${esc(p.name)}</h2></div>
            <div class="card list">
              ${accs.length ? accs.map(accountRow).join('') : `<div class="empty"><div class="emoji">🏦</div>Nenhuma conta ainda.</div>`}
            </div>
          </section>`;
        }).join('')}
        ${archived.length ? `<section><div class="section-title">Arquivadas</div><div class="card list">${archived.map(accountRow).join('')}</div></section>` : ''}
      </div>`;

    bindSegmented(view, '[data-role="profile-filter"]', (v) => { state.profileFilter = v; resolve(); });
    view.querySelector('#add').addEventListener('click', () => openAccountForm());
    view.querySelectorAll('[data-account]').forEach((el) => el.addEventListener('click', () => openAccountForm(getAccount(el.dataset.account))));
  }

  function accountRow(a) {
    const info = accountTypeInfo(a.type);
    const bal = accountBalance(a.id);
    return `<button class="list-item" data-account="${a.id}">
      <span class="cat-icon" style="background:${esc(a.color)}22">${info.icon}</span>
      <span class="main"><span class="ellipsis" style="display:block;font-weight:650">${esc(a.name)}</span><span class="sub">${info.label}</span></span>
      <span class="amount num ${bal < 0 ? 'expense' : ''}">${formatBRL(bal)}</span>
    </button>`;
  }

  function openAccountForm(acc = null) {
    const a = acc || { profile_id: state.profileFilter !== 'all' ? state.profileFilter : activeProfileId(), type: 'checking', color: PALETTE[0], initial_balance: 0 };
    const initial = (a.initial_balance / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2 });
    const { el, close } = openSheet(`
      <form class="stack" id="acc-form">
        <h2>${acc ? 'Editar conta' : 'Nova conta'}</h2>
        <div class="field"><label for="f-name">Nome</label><input class="input" id="f-name" name="name" required maxlength="40" value="${esc(a.name || '')}" placeholder="Ex.: Nubank, Carteira"></div>
        <div class="field"><span class="label">Tipo</span>
          <select class="input" name="type">${ACCOUNT_TYPES.map((t) => `<option value="${t.value}" ${t.value === a.type ? 'selected' : ''}>${t.icon} ${t.label}</option>`).join('')}</select></div>
        <div class="field"><span class="label">Perfil dono da conta</span>
          <select class="input" name="profile_id">${listProfiles().map((p) => `<option value="${p.id}" ${p.id === a.profile_id ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}</select></div>
        <div class="field"><label for="f-ib">Saldo inicial (R$)</label><input class="input num" id="f-ib" name="initial_balance" inputmode="decimal" value="${initial}"></div>
        <div class="field"><span class="label">Cor</span>${colorOptions(a.color)}</div>
        ${acc ? `<div class="switch-row"><span>Arquivada</span><label class="switch"><input type="checkbox" name="archived" ${a.archived ? 'checked' : ''}><span></span></label></div>` : ''}
        <button class="btn btn-primary btn-block" type="submit">Salvar</button>
        ${acc ? '<button class="btn btn-danger btn-block" type="button" id="del">Excluir conta</button>' : ''}
      </form>`);
    bindColorOptions(el);
    el.querySelector('#acc-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const f = new FormData(e.target);
      saveAccount({
        id: acc?.id, name: f.get('name'), type: f.get('type'), profile_id: f.get('profile_id'),
        initial_balance: parseToCents(f.get('initial_balance')), color: f.get('color'), archived: f.get('archived') === 'on',
      });
      close();
      toast(acc ? 'Conta atualizada.' : 'Conta criada.');
    });
    el.querySelector('#del')?.addEventListener('click', async () => {
      if (!(await confirmSheet(`Excluir a conta "${esc(acc.name)}"?`))) return;
      try { deleteAccount(acc.id); close(); toast('Conta excluída.'); } catch (err) { toast(err.message); }
    });
    return { el, close };
  }

  return { renderAccounts, openAccountForm, getProfile };
});
