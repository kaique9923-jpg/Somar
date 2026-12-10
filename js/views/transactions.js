Somar.define('views/transactions', function (require) {
  const { esc, icons } = require('utils/dom');
  const { formatBRL } = require('utils/money');
  const { shiftMonth, lastDayOfMonth, dayLabel } = require('utils/dates');
  const { setChrome } = require('shell');
  const { state, visibleProfileIds } = require('state');
  const { listTransactions, totals, signedAmount, transferPair, tagsOf } = require('models/transactions');
  const { listAccounts, getAccount } = require('models/accounts');
  const { categoryTree, getCategory, rootOf, categoryLabel } = require('models/categories');
  const { listTags } = require('models/tags');
  const { monthSwitch, profileFilter, bindSegmented } = require('components/pickers');
  const { resolve } = require('router');

  const filters = { type: '', accountId: '', categoryId: '', tagId: '', query: '' };

  // Com os dois lados de uma transferência visíveis, mostra só o de saída.
  function dedupeTransfers(list) {
    const ids = new Set(list.map((t) => t.id));
    return list.filter((t) => {
      if (t.type !== 'transfer' || t.direction === 'out') return true;
      const pair = transferPair(t);
      return !pair || !ids.has(pair.id);
    });
  }

  function transactionRow(t, { showDate = false } = {}) {
    const acc = getAccount(t.account_id);
    let icon = '↔️'; let color = '#8b5cf6'; let title; let sub; let amountCls; let amount;
    const tags = tagsOf(t.id);
    if (t.type === 'transfer') {
      const pair = transferPair(t);
      const other = pair ? getAccount(pair.account_id) : null;
      const [fromA, toA] = t.direction === 'out' ? [acc, other] : [other, acc];
      title = t.description || 'Transferência';
      sub = `${esc(fromA?.name || '?')} → ${esc(toA?.name || '?')}`;
      const bothVisible = pair && visibleProfileIds().includes(pair.profile_id) && visibleProfileIds().includes(t.profile_id);
      if (bothVisible) { amount = formatBRL(t.amount); amountCls = ''; }
      else { amount = (t.direction === 'in' ? '+ ' : '− ') + formatBRL(t.amount); amountCls = t.direction === 'in' ? 'income' : 'expense'; }
    } else {
      const cat = getCategory(t.category_id);
      const root = rootOf(cat);
      icon = root?.icon || '📦'; color = root?.color || '#6b7280';
      title = t.description || cat?.name || 'Sem descrição';
      sub = `${esc(categoryLabel(t.category_id))} · ${esc(acc?.name || 'Conta removida')}`;
      amount = (t.type === 'expense' ? '− ' : '+ ') + formatBRL(t.amount);
      amountCls = t.type;
    }
    return `<a class="list-item" href="#/transacao/${t.id}">
      <span class="cat-icon" style="background:${esc(color)}26">${esc(icon)}</span>
      <span class="main">
        <span class="ellipsis" style="display:block;font-weight:650">${esc(title)}${t.paid ? '' : '<span class="pending-badge">pendente</span>'}</span>
        <span class="sub ellipsis" style="display:block">${showDate ? esc(dayLabel(t.date)) + ' · ' : ''}${sub}${tags.length ? ' · ' + tags.map((g) => '#' + esc(g.name)).join(' ') : ''}</span>
      </span>
      <span class="amount num ${amountCls}">${amount}</span>
    </a>`;
  }

  function renderTransactions(view) {
    setChrome({ tab: 'transacoes' });
    const profileIds = visibleProfileIds();
    const list = dedupeTransfers(listTransactions({
      from: `${state.month}-01`, to: lastDayOfMonth(state.month), profileIds,
      accountId: filters.accountId || null, categoryId: filters.categoryId || null,
      tagId: filters.tagId || null, type: filters.type || null, query: filters.query || null,
    }));
    const tot = totals(list);
    const byDay = new Map();
    list.forEach((t) => { if (!byDay.has(t.date)) byDay.set(t.date, []); byDay.get(t.date).push(t); });

    const accounts = listAccounts({ profileIds });
    const tree = [...categoryTree('expense'), ...categoryTree('income')];
    const tags = listTags();
    const opt = (v, label, cur) => `<option value="${esc(v)}" ${v === cur ? 'selected' : ''}>${esc(label)}</option>`;

    view.innerHTML = `
      <div class="stack-lg">
        ${monthSwitch(state.month)}
        ${profileFilter(state.profileFilter)}
        <div class="card" style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;text-align:center">
          <div><div class="muted" style="font-size:.75rem">Receitas</div><div class="num income" style="font-weight:700">${formatBRL(tot.income)}</div></div>
          <div><div class="muted" style="font-size:.75rem">Despesas</div><div class="num expense" style="font-weight:700">${formatBRL(tot.expense)}</div></div>
          <div><div class="muted" style="font-size:.75rem">Resultado</div><div class="num" style="font-weight:700">${formatBRL(tot.income - tot.expense)}</div></div>
        </div>
        <div class="stack">
          <div class="row" style="position:relative">
            <input class="input" id="q" type="search" placeholder="Buscar pela descrição" value="${esc(filters.query)}" style="padding-left:42px">
            <span style="position:absolute;left:12px;top:13px;width:22px;height:22px;fill:var(--muted)">${icons.search}</span>
          </div>
          <div class="filter-bar">
            <select class="input" data-f="type">${opt('', 'Todos os tipos', filters.type)}${opt('income', 'Receitas', filters.type)}${opt('expense', 'Despesas', filters.type)}${opt('transfer', 'Transferências', filters.type)}</select>
            <select class="input" data-f="accountId">${opt('', 'Todas as contas', filters.accountId)}${accounts.map((a) => opt(a.id, a.name, filters.accountId)).join('')}</select>
            <select class="input" data-f="categoryId">${opt('', 'Todas as categorias', filters.categoryId)}${tree.map((c) =>
              opt(c.id, `${c.icon} ${c.name}`, filters.categoryId) + c.children.map((s) => opt(s.id, `   ${s.name}`, filters.categoryId)).join('')).join('')}</select>
            <select class="input" data-f="tagId">${opt('', 'Todas as tags', filters.tagId)}${tags.map((g) => opt(g.id, '#' + g.name, filters.tagId)).join('')}</select>
          </div>
        </div>
        <section>
          ${list.length ? [...byDay.entries()].map(([day, items]) => {
            const net = items.reduce((s, t) => s + (t.type === 'transfer' ? 0 : signedAmount(t)), 0);
            return `<div class="day-header"><span>${esc(dayLabel(day))}</span><span class="num">${formatBRL(net)}</span></div>
              <div class="list">${items.map((t) => transactionRow(t)).join('')}</div>`;
          }).join('') : `<div class="empty"><div class="emoji">🧾</div>Nenhuma transação neste mês.<br><a class="btn btn-primary btn-sm" style="margin-top:12px" href="#/nova">Lançar transação</a></div>`}
        </section>
      </div>`;

    view.querySelectorAll('[data-month]').forEach((b) => b.addEventListener('click', () => { state.month = shiftMonth(state.month, Number(b.dataset.month)); resolve(); }));
    bindSegmented(view, '[data-role="profile-filter"]', (v) => { state.profileFilter = v; filters.accountId = ''; resolve(); });
    view.querySelectorAll('[data-f]').forEach((s) => s.addEventListener('change', () => { filters[s.dataset.f] = s.value; resolve(); }));
    let t;
    const q = view.querySelector('#q');
    q.addEventListener('input', () => {
      clearTimeout(t);
      t = setTimeout(() => {
        filters.query = q.value; resolve();
        const nq = document.getElementById('q'); nq.focus(); nq.setSelectionRange(nq.value.length, nq.value.length);
      }, 250);
    });
  }

  return { dedupeTransfers, transactionRow, renderTransactions };
});
