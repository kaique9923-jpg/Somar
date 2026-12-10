Somar.define('views/dashboard', function (require) {
  const { esc } = require('utils/dom');
  const { formatBRL } = require('utils/money');
  const { shiftMonth, lastDayOfMonth, todayISO } = require('utils/dates');
  const { setChrome } = require('shell');
  const { state, visibleProfileIds, activeProfileId } = require('state');
  const { getProfile } = require('models/profiles');
  const { listTransactions, totals } = require('models/transactions');
  const { listAccounts, accountBalance, accountTypeInfo } = require('models/accounts');
  const { getCategory, rootOf } = require('models/categories');
  const { monthSwitch, profileFilter, bindSegmented } = require('components/pickers');
  const { transactionRow, dedupeTransfers } = require('views/transactions');
  const { resolve } = require('router');

  function renderDashboard(view) {
    setChrome({ tab: 'dashboard' });
    const profileIds = visibleProfileIds();
    const from = `${state.month}-01`;
    const to = lastDayOfMonth(state.month);
    const monthList = listTransactions({ from, to, profileIds });
    const paid = monthList.filter((t) => t.paid);
    const tot = totals(paid);
    const pending = totals(monthList.filter((t) => !t.paid));
    const accounts = listAccounts({ profileIds });
    const upTo = to < todayISO() ? to : null; // meses passados: saldo no fim do mês
    const balance = accounts.reduce((s, a) => s + accountBalance(a.id, { upTo }), 0);

    // Gastos por categoria principal (despesas pagas e pendentes do mês)
    const byCat = new Map();
    monthList.filter((t) => t.type === 'expense').forEach((t) => {
      const root = rootOf(getCategory(t.category_id));
      const k = root?.id || 'none';
      const cur = byCat.get(k) || { name: root?.name || 'Sem categoria', icon: root?.icon || '📦', color: root?.color || '#6b7280', total: 0 };
      cur.total += t.amount;
      byCat.set(k, cur);
    });
    const cats = [...byCat.values()].sort((a, b) => b.total - a.total);
    const catTotal = cats.reduce((s, c) => s + c.total, 0);
    const recent = dedupeTransfers(listTransactions({ profileIds })).slice(0, 5);
    const me = getProfile(activeProfileId());
    const hour = new Date().getHours();
    const greet = hour < 12 ? 'Bom dia' : hour < 18 ? 'Boa tarde' : 'Boa noite';

    view.innerHTML = `
      <div class="stack-lg">
        <h1>${greet}, ${esc(me?.name || '')}</h1>
        ${profileFilter(state.profileFilter)}
        ${monthSwitch(state.month)}
        <section class="hero">
          <div class="label">${upTo ? 'Saldo no fim do mês' : 'Saldo atual'}${state.profileFilter === 'all' ? ' · ambos' : ''}</div>
          <div class="big num">${formatBRL(balance)}</div>
          <div class="split">
            <div><div class="label">Receitas</div><div class="v num">${formatBRL(tot.income)}</div></div>
            <div><div class="label">Despesas</div><div class="v num">${formatBRL(tot.expense)}</div></div>
          </div>
        </section>

        ${pending.income || pending.expense ? `<div class="card row-between" style="font-size:.9rem">
          <span class="muted">Pendentes no mês</span>
          <span class="num">${pending.income ? `<span class="income">+ ${formatBRL(pending.income)}</span> ` : ''}${pending.expense ? `<span class="expense">− ${formatBRL(pending.expense)}</span>` : ''}</span>
        </div>` : ''}

        <section class="card">
          <div class="card-title"><h2>Contas</h2><a href="#/contas">Ver todas</a></div>
          <div class="list">${accounts.length ? accounts.map((a) => {
            const b = accountBalance(a.id, { upTo });
            const owner = getProfile(a.profile_id);
            return `<div class="list-item"><span class="cat-icon" style="background:${esc(a.color)}22">${accountTypeInfo(a.type).icon}</span>
              <span class="main"><span style="font-weight:650">${esc(a.name)}</span>${state.profileFilter === 'all' ? `<span class="sub" style="display:block">${esc(owner?.name || '')}</span>` : ''}</span>
              <span class="amount num ${b < 0 ? 'expense' : ''}">${formatBRL(b)}</span></div>`;
          }).join('') : '<div class="empty">Nenhuma conta. <a href="#/contas" style="color:var(--primary-strong);font-weight:650">Criar conta</a></div>'}</div>
        </section>

        <section class="card">
          <div class="card-title"><h2>Gastos por categoria</h2></div>
          ${cats.length ? cats.slice(0, 6).map((c) => {
            const pct = catTotal ? Math.round((c.total / catTotal) * 100) : 0;
            return `<div class="bar-row">
              <div class="row-between"><span>${esc(c.icon)} ${esc(c.name)}</span><span class="num"><b>${formatBRL(c.total)}</b> <span class="muted">${pct}%</span></span></div>
              <div class="bar-track"><div class="bar-fill" style="width:${pct}%;background:${esc(c.color)}"></div></div>
            </div>`;
          }).join('') : '<div class="empty">Sem despesas neste mês.</div>'}
        </section>

        <section class="card">
          <div class="card-title"><h2>Últimas transações</h2><a href="#/transacoes">Ver todas</a></div>
          <div class="list">${recent.length ? recent.map((t) => transactionRow(t, { showDate: true })).join('') : '<div class="empty">Nada lançado ainda.</div>'}</div>
        </section>
      </div>`;

    view.querySelectorAll('[data-month]').forEach((b) => b.addEventListener('click', () => { state.month = shiftMonth(state.month, Number(b.dataset.month)); resolve(); }));
    bindSegmented(view, '[data-role="profile-filter"]', (v) => { state.profileFilter = v; resolve(); });
  }

  return { renderDashboard };
});
