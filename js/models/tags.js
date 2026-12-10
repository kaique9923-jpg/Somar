Somar.define('models/tags', function (require) {
  const db = require('store/db');

  const listTags = () => db.all('tags').sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
  const getTag = (id) => db.get('tags', id);

  function saveTag(data) {
    const row = { name: data.name.trim(), color: data.color };
    return data.id ? db.update('tags', data.id, row) : db.insert('tags', row);
  }

  function deleteTag(id) {
    db.purge('transaction_tags', (r) => r.tag_id === id);
    db.remove('tags', id);
  }

  function tagsOf(transactionId) {
    const ids = db.all('transaction_tags', { withDeleted: true })
      .filter((r) => r.transaction_id === transactionId).map((r) => r.tag_id);
    return ids.map((id) => db.get('tags', id)).filter(Boolean);
  }

  function setTransactionTags(transactionId, tagIds) {
    db.purge('transaction_tags', (r) => r.transaction_id === transactionId);
    tagIds.forEach((tag_id) => db.insert('transaction_tags', { transaction_id: transactionId, tag_id }, { silent: true }));
  }

  return { listTags, getTag, saveTag, deleteTag, tagsOf, setTransactionTags };
});
