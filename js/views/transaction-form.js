Somar.define('views/transaction-form', function (require) {
  const { esc } = require('utils/dom');
  const { maskFromDigits, parseToCents } = require('utils/money');
  const { todayISO } = require('utils/dates');
  const { setChrome } = require('shell');
  const { activeProfileId, state } = require('state');
  const { listProfiles } = require('models/profiles');
  const { listAccounts } = require('models/accounts');
  const { categoryTree } = require('models/categories');
  const { listTags, saveTag, tagsOf } = require('models/tags');
  const { getTransaction, transferPair, saveTransaction, deleteTransaction } = require('models/transactions');
  const { confirmSheet, openSheet } = require('components/sheet');
  const { toast } = require('components/toast');
  const { bindSegmented } = require('components/pickers');
  const { openAccountForm } = require('views/accounts');
  const { PALETTE } = require('store/seed');

  const TYPE_LABEL = { expense: 'Despesa', income: 'Receita', transfer: 'Transferência' };

  function renderTransactionForm(view, { id, type }) {
    const existing = id ? getTransaction(id) : null;
    if (id && !existing) { location.hash = '#/transacoes'; return; }

    // Valores iniciais do formulário
    const f = {
      type: existing?.type || (TYPE_LABEL[type] ? type : 'expense'),
      amount: existing?.amount || 0,
      description: existing?.description || '',
      date: existing?.date || (state.month === todayISO().slice(0, 7) ? todayISO() : `${state.month}-01`),
      account_id: '', to_account_id: '',
      category_id: existing?.category_id || '',
      paid: existing ? existing.paid : true,
      tag_ids: existing ? tagsOf(existing.id).map((t) => t.id) : [],
    };
    const myAccounts = listAccounts({ profileIds: [activeProfileId()] });
    const allAccounts = listAccounts();
    if (existing?.type === 'transfer') {
      const pair = transferPair(existing);
      const out = existing.direction === 'out' ? existing : pair;
      const inn = existing.direction === 'in' ? existing : pair;
      f.account_id = out?.account_id || ''; f.to_account_id = inn?.account_id || '';
    } else {
      f.account_id = existing?.account_id || myAccounts[0]?.id || allAccounts[0]?.id || '';
    }
    if (!f.to_account_id) f.to_account_id = allAccounts.find((a) => a.id !== f.account_id)?.id || '';

    setChrome({ title: existing ? `Editar ${TYPE_LABEL[f.type].toLowerCase()}` : 'Nova transação', back: '/transacoes', tabbar: false });

    if (!allAccounts.length) {
      view.innerHTML = `<div class="empty"><div class="emoji">🏦</div><p>Crie uma conta antes de lançar transações.</p>
        <button class="btn btn-primary" id="new-acc" style="margin-top:16px">Criar conta</button></div>`;
      view.querySelector('#new-acc').addEventListener('click', () => {
        const s = openAccountForm();
        s.el.addEventListener('close', () => renderTransactionForm(view, { id, type }));
      });
      return;
    }

    const accountOptions = (selected) => listProfiles().map((p) => {
      const accs = allAccounts.filter((a) => a.profile_id === p.id);
      if (!accs.length) return '';
      return `<optgroup label="${esc(p.name)}">${accs.map((a) => `<option value="${a.id}" ${a.id === selected ? 'selected' : ''}>${esc(a.name)}</option>`).join('')}</optgroup>`;
    }).join('');

    const categoryOptions = (kind) => {
      const tree = categoryTree(kind);
      return `<option value="">Sem categoria</option>` + tree.map((c) =>
        `<optgroup label="${esc(c.icon + ' ' + c.name)}">
          <option value="${c.id}" ${c.id === f.category_id ? 'selected' : ''}>${esc(c.name)}</option>
          ${c.children.map((s) => `<option value="${s.id}" ${s.id === f.category_id ? 'selected' : ''}>${esc(c.name)} › ${esc(s.name)}</option>`).join('')}
        </optgroup>`).join('');
    };

    const tagChips = () => listTags().map((t) =>
      `<button type="button" class="chip ${f.tag_ids.includes(t.id) ? 'on' : ''}" data-tag="${t.id}"><span class="dot" style="background:${esc(t.color)}"></span>${esc(t.name)}</button>`).join('')
      + `<button type="button" class="chip" id="new-tag">+ Nova tag</button>`;

    view.innerHTML = `
      <form id="tx-form" class="stack-lg" autocomplete="off">
        <div class="segmented" data-role="type">
          ${['expense', 'income', 'transfer'].map((t) => `<button type="button" data-v="${t}" class="${t === f.type ? 'on' : ''}">${TYPE_LABEL[t]}</button>`).join('')}
        </div>
        <div class="card" style="text-align:center">
          <div class="muted" style="font-size:.8rem">Valor</div>
          <input class="amount-input num ${f.type}" id="amount" inputmode="numeric" value="R$ ${maskFromDigits(String(f.amount))}" aria-label="Valor">
        </div>
        <div class="field"><label for="desc">Descrição</label><input class="input" id="desc" name="description" maxlength="80" value="${esc(f.description)}" placeholder="Ex.: Mercado do mês"></div>
        <div class="field"><label for="date">Data</label>
          <div class="row"><input class="input grow" type="date" id="date" name="date" required value="${f.date}">
            <button type="button" class="chip" data-day="0">Hoje</button><button type="button" class="chip" data-day="-1">Ontem</button></div></div>
        <div class="field"><label for="acc" id="acc-label">${f.type === 'transfer' ? 'Da conta' : 'Conta'}</label><select class="input" id="acc" name="account_id">${accountOptions(f.account_id)}</select></div>
        <div class="field" id="to-wrap" ${f.type === 'transfer' ? '' : 'hidden'}><label for="to-acc">Para a conta</label><select class="input" id="to-acc" name="to_account_id">${accountOptions(f.to_account_id)}</select></div>
        <div class="field" id="cat-wrap" ${f.type === 'transfer' ? 'hidden' : ''}><label for="cat">Categoria</label><select class="input" id="cat" name="category_id">${f.type === 'transfer' ? '' : categoryOptions(f.type)}</select></div>
        <div class="field"><span class="label">Tags</span><div class="chips" id="tags">${tagChips()}</div></div>
        <div class="card switch-row" style="padding:8px 16px"><span id="paid-label">${f.type === 'income' ? 'Recebido' : 'Pago'}</span>
          <label class="switch"><input type="checkbox" id="paid" ${f.paid ? 'checked' : ''}><span></span></label></div>
        <button class="btn btn-primary btn-block" type="submit">Salvar</button>
        ${existing ? '<button class="btn btn-danger btn-block" type="button" id="del">Excluir transação</button>' : ''}
      </form>`;

    const $ = (s) => view.querySelector(s);
    const amountEl = $('#amount');
    let digits = String(f.amount);
    const paintAmount = () => { amountEl.value = 'R$ ' + maskFromDigits(digits); };
    amountEl.addEventListener('input', () => {
      digits = amountEl.value.replace(/\D/g, '').replace(/^0+/, '').slice(0, 11) || '0';
      paintAmount();
    });
    amountEl.addEventListener('focus', () => setTimeout(() => amountEl.setSelectionRange(amountEl.value.length, amountEl.value.length)));

    bindSegmented(view, '[data-role="type"]', (v) => {
      f.type = v;
      amountEl.className = `amount-input num ${v}`;
      $('#to-wrap').hidden = v !== 'transfer';
      $('#cat-wrap').hidden = v === 'transfer';
      $('#acc-label').textContent = v === 'transfer' ? 'Da conta' : 'Conta';
      $('#paid-label').textContent = v === 'income' ? 'Recebido' : 'Pago';
      if (v !== 'transfer') { f.category_id = ''; $('#cat').innerHTML = categoryOptions(v); }
    });

    view.querySelectorAll('[data-day]').forEach((b) => b.addEventListener('click', () => {
      const d = new Date(); d.setDate(d.getDate() + Number(b.dataset.day));
      $('#date').value = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    }));

    const tagsBox = $('#tags');
    tagsBox.addEventListener('click', (e) => {
      const b = e.target.closest('[data-tag]');
      if (b) {
        const tid = b.dataset.tag;
        f.tag_ids = f.tag_ids.includes(tid) ? f.tag_ids.filter((x) => x !== tid) : [...f.tag_ids, tid];
        b.classList.toggle('on');
        return;
      }
      if (e.target.closest('#new-tag')) {
        const { el, close } = openSheet(`<form class="stack" id="nt"><h2>Nova tag</h2>
          <input class="input" name="name" required maxlength="30" placeholder="Ex.: viagem">
          <button class="btn btn-primary btn-block" type="submit">Adicionar</button></form>`);
        el.querySelector('input').focus();
        el.querySelector('#nt').addEventListener('submit', (ev) => {
          ev.preventDefault();
          const name = new FormData(ev.target).get('name');
          if (!name.trim()) return;
          const tag = saveTag({ name, color: PALETTE[listTags().length % PALETTE.length] });
          f.tag_ids.push(tag.id);
          tagsBox.innerHTML = tagChips();
          close();
        });
      }
    });

    $('#tx-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const amount = parseToCents(maskFromDigits(digits));
      if (amount <= 0) { toast('Informe um valor maior que zero.'); amountEl.focus(); return; }
      try {
        saveTransaction({
          id: existing?.id, type: f.type, amount, date: $('#date').value,
          account_id: $('#acc').value, to_account_id: $('#to-acc').value,
          category_id: f.type === 'transfer' ? null : $('#cat').value,
          description: $('#desc').value, paid: $('#paid').checked, tag_ids: f.tag_ids,
        });
        state.month = $('#date').value.slice(0, 7);
        toast(existing ? 'Transação atualizada.' : 'Transação salva.');
        location.hash = '#/transacoes';
      } catch (err) {
        toast(err.message);
      }
    });

    $('#del')?.addEventListener('click', async () => {
      const msg = existing.type === 'transfer' ? 'Excluir esta transferência? Os dois lados serão removidos.' : 'Excluir esta transação?';
      if (!(await confirmSheet(msg))) return;
      deleteTransaction(existing.id);
      toast('Transação excluída.');
      location.hash = '#/transacoes';
    });

    if (!existing) setTimeout(() => amountEl.focus(), 50);
  }

  return { renderTransactionForm };
});
