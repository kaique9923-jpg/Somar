Somar.define('models/accounts', function (require) {
  const db = require('store/db');
  const { ACCOUNT_TYPES } = require('store/seed');
  const { signedAmount } = require('models/transactions');

  function listAccounts({ profileIds, includeArchived = false } = {}) {
    return db.all('accounts')
      .filter((a) => (includeArchived || !a.archived) && (!profileIds || profileIds.includes(a.profile_id)))
      .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
  }

  const getAccount = (id) => db.get('accounts', id);

  function saveAccount(data) {
    const row = {
      profile_id: data.profile_id,
      name: data.name.trim(),
      type: data.type,
      initial_balance: data.initial_balance || 0,
      color: data.color,
      archived: !!data.archived,
    };
    return data.id ? db.update('accounts', data.id, row) : db.insert('accounts', row);
  }

  function deleteAccount(id) {
    const used = db.all('transactions').some((t) => t.account_id === id);
    if (used) throw new Error('Esta conta tem transações. Arquive-a em vez de excluir.');
    db.remove('accounts', id);
  }

  // Saldo = saldo inicial + transações pagas até a data (inclusive). Nunca é guardado.
  function accountBalance(id, { upTo } = {}) {
    const acc = db.get('accounts', id) || db.all('accounts', { withDeleted: true }).find((a) => a.id === id);
    if (!acc) return 0;
    return db.all('transactions')
      .filter((t) => t.account_id === id && t.paid && (!upTo || t.date <= upTo))
      .reduce((sum, t) => sum + signedAmount(t), acc.initial_balance || 0);
  }

  function accountTypeInfo(type) {
    return ACCOUNT_TYPES.find((t) => t.value === type) || ACCOUNT_TYPES[0];
  }

  return { listAccounts, getAccount, saveAccount, deleteAccount, accountBalance, accountTypeInfo };
});
