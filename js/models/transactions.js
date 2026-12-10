Somar.define('models/transactions', function (require) {
  // Transações: receitas (income), despesas (expense) e transferências (transfer).
  // Uma transferência gera dois registros ligados pelo mesmo transfer_id:
  // um de saída (direction "out") na conta de origem e um de entrada ("in") na de destino.
  const db = require('store/db');
  const { uuid } = require('utils/ids');
  const { setTransactionTags, tagsOf } = require('models/tags');

  function signedAmount(t) {
    if (t.type === 'income') return t.amount;
    if (t.type === 'expense') return -t.amount;
    return t.direction === 'in' ? t.amount : -t.amount;
  }

  const getTransaction = (id) => db.get('transactions', id);

  function transferPair(t) {
    if (!t || t.type !== 'transfer') return null;
    return db.all('transactions').find((x) => x.transfer_id === t.transfer_id && x.id !== t.id) || null;
  }

  function listTransactions({ from, to, profileIds, accountId, categoryId, tagId, type, query } = {}) {
    const catIds = categoryId
      ? [categoryId, ...db.all('categories').filter((c) => c.parent_id === categoryId).map((c) => c.id)]
      : null;
    const tagged = tagId
      ? new Set(db.all('transaction_tags', { withDeleted: true }).filter((r) => r.tag_id === tagId).map((r) => r.transaction_id))
      : null;
    const q = query ? query.toLowerCase() : null;
    return db.all('transactions')
      .filter((t) => (!from || t.date >= from) && (!to || t.date <= to))
      .filter((t) => !profileIds || profileIds.includes(t.profile_id))
      .filter((t) => !accountId || t.account_id === accountId)
      .filter((t) => !catIds || catIds.includes(t.category_id))
      .filter((t) => !tagged || tagged.has(t.id))
      .filter((t) => !type || t.type === type)
      .filter((t) => !q || (t.description || '').toLowerCase().includes(q))
      .sort((a, b) => (b.date.localeCompare(a.date)) || b.created_at.localeCompare(a.created_at));
  }

  function accountProfile(accountId) {
    const a = db.get('accounts', accountId);
    return a ? a.profile_id : null;
  }

  // data: { id?, type, amount, date, account_id, to_account_id?, category_id?, description, paid, tag_ids }
  function saveTransaction(data) {
    const base = {
      amount: Math.abs(data.amount),
      date: data.date,
      description: (data.description || '').trim(),
      paid: !!data.paid,
    };
    const existing = data.id ? getTransaction(data.id) : null;

    // Mudou de/para transferência: remove o antigo e cria de novo.
    if (existing && (existing.type === 'transfer') !== (data.type === 'transfer')) {
      deleteTransaction(existing.id);
      return saveTransaction({ ...data, id: null });
    }

    if (data.type === 'transfer') {
      if (data.account_id === data.to_account_id) throw new Error('Escolha contas diferentes para a transferência.');
      const outRow = { ...base, type: 'transfer', direction: 'out', account_id: data.account_id, profile_id: accountProfile(data.account_id), category_id: null };
      const inRow = { ...base, type: 'transfer', direction: 'in', account_id: data.to_account_id, profile_id: accountProfile(data.to_account_id), category_id: null };
      let out;
      if (existing) {
        const outId = existing.direction === 'out' ? existing.id : transferPair(existing).id;
        const inId = existing.direction === 'in' ? existing.id : transferPair(existing).id;
        out = db.update('transactions', outId, outRow);
        db.update('transactions', inId, inRow);
        setTransactionTags(inId, data.tag_ids || []);
      } else {
        const transfer_id = uuid();
        out = db.insert('transactions', { ...outRow, transfer_id });
        const inn = db.insert('transactions', { ...inRow, transfer_id });
        setTransactionTags(inn.id, data.tag_ids || []);
      }
      setTransactionTags(out.id, data.tag_ids || []);
      return out;
    }

    const row = {
      ...base,
      type: data.type,
      account_id: data.account_id,
      profile_id: accountProfile(data.account_id),
      category_id: data.category_id || null,
      transfer_id: null,
      direction: null,
    };
    const saved = existing ? db.update('transactions', existing.id, row) : db.insert('transactions', row);
    setTransactionTags(saved.id, data.tag_ids || []);
    return saved;
  }

  function deleteTransaction(id) {
    const t = getTransaction(id);
    if (!t) return;
    const pair = transferPair(t);
    [t, pair].filter(Boolean).forEach((x) => {
      db.purge('transaction_tags', (r) => r.transaction_id === x.id);
      db.remove('transactions', x.id);
    });
  }

  function togglePaid(id) {
    const t = getTransaction(id);
    if (!t) return;
    const pair = transferPair(t);
    [t, pair].filter(Boolean).forEach((x) => db.update('transactions', x.id, { paid: !t.paid }));
  }

  // Totais de receitas e despesas (transferências não entram).
  function totals(list) {
    return list.reduce((acc, t) => {
      if (t.type === 'income') acc.income += t.amount;
      if (t.type === 'expense') acc.expense += t.amount;
      return acc;
    }, { income: 0, expense: 0 });
  }

  return { signedAmount, getTransaction, transferPair, listTransactions, saveTransaction, deleteTransaction, togglePaid, totals, tagsOf };
});
