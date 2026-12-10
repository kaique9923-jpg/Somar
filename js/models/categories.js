Somar.define('models/categories', function (require) {
  const db = require('store/db');

  function listCategories({ kind, includeArchived = false } = {}) {
    return db.all('categories')
      .filter((c) => (!kind || c.kind === kind) && (includeArchived || !c.archived))
      .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
  }

  // Árvore: categorias principais com as subcategorias em `children`.
  function categoryTree(kind, opts = {}) {
    const all = listCategories({ kind, ...opts });
    return all.filter((c) => !c.parent_id).map((p) => ({ ...p, children: all.filter((c) => c.parent_id === p.id) }));
  }

  const getCategory = (id) => db.get('categories', id);

  function rootOf(cat) {
    if (!cat) return null;
    return cat.parent_id ? db.get('categories', cat.parent_id) || cat : cat;
  }

  function categoryLabel(id) {
    const c = getCategory(id);
    if (!c) return 'Sem categoria';
    const p = c.parent_id ? getCategory(c.parent_id) : null;
    return p ? `${p.name} › ${c.name}` : c.name;
  }

  function saveCategory(data) {
    const row = {
      name: data.name.trim(),
      kind: data.kind,
      parent_id: data.parent_id || null,
      icon: data.icon || '📦',
      color: data.color,
      archived: !!data.archived,
    };
    const saved = data.id ? db.update('categories', data.id, row) : db.insert('categories', row);
    // Subcategorias acompanham o arquivamento da principal.
    if (data.id && !row.parent_id) {
      db.all('categories').filter((c) => c.parent_id === data.id && c.archived !== row.archived)
        .forEach((c) => db.update('categories', c.id, { archived: row.archived }));
    }
    return saved;
  }

  function deleteCategory(id) {
    const ids = [id, ...db.all('categories').filter((c) => c.parent_id === id).map((c) => c.id)];
    const used = db.all('transactions').some((t) => ids.includes(t.category_id));
    if (used) throw new Error('Há transações nesta categoria. Arquive-a em vez de excluir.');
    ids.forEach((cid) => db.remove('categories', cid));
  }

  return { listCategories, categoryTree, getCategory, rootOf, categoryLabel, saveCategory, deleteCategory };
});
