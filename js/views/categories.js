Somar.define('views/categories', function (require) {
  const { esc } = require('utils/dom');
  const { setChrome } = require('shell');
  const { categoryTree, saveCategory, deleteCategory, getCategory, listCategories } = require('models/categories');
  const { listTags, saveTag, deleteTag, getTag } = require('models/tags');
  const { openSheet, confirmSheet } = require('components/sheet');
  const { colorOptions, bindColorOptions, bindSegmented } = require('components/pickers');
  const { toast } = require('components/toast');
  const { resolve } = require('router');
  const { PALETTE } = require('store/seed');

  const ui = { kind: 'expense' };
  const ICONS = ['🍽️','🛒','🏠','🚗','⛽','🚌','💊','🏥','📚','🎓','🎉','🎬','✈️','🛍️','👕','💇','🐾','🧾','📦','💼','🧑‍💻','📈','🎁','💰','💡','📱','🏋️','☕','🍺','🎮','👶','🔧'];

  function renderCategories(view) {
    setChrome({ tab: 'categorias' });
    const tree = categoryTree(ui.kind);
    const archived = listCategories({ kind: ui.kind, includeArchived: true }).filter((c) => c.archived && !c.parent_id);
    const tags = listTags();

    view.innerHTML = `
      <div class="stack-lg">
        <div class="row-between"><h1>Categorias</h1><button class="btn btn-primary btn-sm" id="add">+ Categoria</button></div>
        <div class="segmented" data-role="kind">
          <button type="button" data-v="expense" class="${ui.kind === 'expense' ? 'on' : ''}">Despesas</button>
          <button type="button" data-v="income" class="${ui.kind === 'income' ? 'on' : ''}">Receitas</button>
        </div>
        <div class="card list">
          ${tree.map((c) => `
            <button class="list-item" data-cat="${c.id}">
              <span class="cat-icon" style="background:${esc(c.color)}26">${esc(c.icon)}</span>
              <span class="main"><span style="font-weight:650">${esc(c.name)}</span>
                <span class="sub" style="display:block">${c.children.length ? c.children.map((s) => esc(s.name)).join(', ') : 'Sem subcategorias'}</span></span>
            </button>`).join('') || '<div class="empty">Nenhuma categoria.</div>'}
        </div>
        ${archived.length ? `<section><div class="section-title">Arquivadas</div><div class="card list">${archived.map((c) => `
          <button class="list-item" data-cat="${c.id}"><span class="cat-icon" style="background:var(--surface-3)">${esc(c.icon)}</span><span class="main muted">${esc(c.name)}</span></button>`).join('')}</div></section>` : ''}

        <section class="stack">
          <div class="row-between"><h2>Tags</h2><button class="btn btn-ghost btn-sm" id="add-tag">+ Tag</button></div>
          <p class="muted" style="font-size:.85rem">Tags marcam transações de qualquer categoria, como "viagem" ou "presente da mãe".</p>
          <div class="chips">${tags.length ? tags.map((t) => `<button class="chip" data-tag="${t.id}"><span class="dot" style="background:${esc(t.color)}"></span>${esc(t.name)}</button>`).join('') : '<span class="muted">Nenhuma tag ainda.</span>'}</div>
        </section>
      </div>`;

    bindSegmented(view, '[data-role="kind"]', (v) => { ui.kind = v; resolve(); });
    view.querySelector('#add').addEventListener('click', () => openCategoryForm({ kind: ui.kind }));
    view.querySelectorAll('[data-cat]').forEach((b) => b.addEventListener('click', () => openCategoryForm(getCategory(b.dataset.cat))));
    view.querySelector('#add-tag').addEventListener('click', () => openTagForm());
    view.querySelectorAll('[data-tag]').forEach((b) => b.addEventListener('click', () => openTagForm(getTag(b.dataset.tag))));
  }

  function openCategoryForm(cat) {
    const isEdit = !!cat.id;
    const c = { icon: '📦', color: PALETTE[0], ...cat };
    const parent = c.parent_id ? getCategory(c.parent_id) : null;
    const children = isEdit && !c.parent_id ? listCategories({ kind: c.kind, includeArchived: true }).filter((x) => x.parent_id === c.id) : [];
    const title = isEdit ? (parent ? `Subcategoria de ${parent.name}` : 'Editar categoria') : (parent ? `Nova subcategoria em ${parent.name}` : 'Nova categoria');

    const { el, close } = openSheet(`
      <form class="stack" id="cat-form">
        <h2>${esc(title)}</h2>
        <div class="field"><label for="c-name">Nome</label><input class="input" id="c-name" name="name" required maxlength="40" value="${esc(c.name || '')}"></div>
        ${parent ? '' : `
        <div class="field"><span class="label">Ícone</span>
          <div class="chips" id="icons">${ICONS.map((i) => `<button type="button" class="chip ${i === c.icon ? 'on' : ''}" data-icon="${i}">${i}</button>`).join('')}</div>
          <input type="hidden" name="icon" value="${esc(c.icon)}"></div>
        <div class="field"><span class="label">Cor</span>${colorOptions(c.color)}</div>`}
        ${isEdit ? `<div class="switch-row"><span>Arquivada</span><label class="switch"><input type="checkbox" name="archived" ${c.archived ? 'checked' : ''}><span></span></label></div>` : ''}
        <button class="btn btn-primary btn-block" type="submit">Salvar</button>
        ${isEdit && !c.parent_id ? `
          <div class="section-title" style="margin-top:12px">Subcategorias</div>
          <div class="list">${children.map((s) => `<button type="button" class="list-item" data-sub="${s.id}"><span class="main ${s.archived ? 'muted' : ''}">${esc(s.name)}${s.archived ? ' (arquivada)' : ''}</span><span class="muted">›</span></button>`).join('') || '<span class="muted">Nenhuma.</span>'}</div>
          <button type="button" class="btn btn-ghost btn-block" id="add-sub">+ Subcategoria</button>` : ''}
        ${isEdit ? '<button class="btn btn-danger btn-block" type="button" id="del">Excluir</button>' : ''}
      </form>`);

    bindColorOptions(el);
    el.querySelector('#icons')?.addEventListener('click', (e) => {
      const b = e.target.closest('[data-icon]');
      if (!b) return;
      el.querySelectorAll('[data-icon]').forEach((x) => x.classList.toggle('on', x === b));
      el.querySelector('input[name="icon"]').value = b.dataset.icon;
    });
    el.querySelector('#cat-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const f = new FormData(e.target);
      saveCategory({
        id: c.id, kind: c.kind, parent_id: c.parent_id || null, name: f.get('name'),
        icon: parent ? parent.icon : f.get('icon'), color: parent ? parent.color : f.get('color'),
        archived: f.get('archived') === 'on',
      });
      close();
      toast('Categoria salva.');
    });
    el.querySelector('#add-sub')?.addEventListener('click', () => { close(); openCategoryForm({ kind: c.kind, parent_id: c.id }); });
    el.querySelectorAll('[data-sub]').forEach((b) => b.addEventListener('click', () => { close(); openCategoryForm(getCategory(b.dataset.sub) || listCategories({ includeArchived: true }).find((x) => x.id === b.dataset.sub)); }));
    el.querySelector('#del')?.addEventListener('click', async () => {
      if (!(await confirmSheet(`Excluir "${esc(c.name)}"${children.length ? ' e suas subcategorias' : ''}?`))) return;
      try { deleteCategory(c.id); close(); toast('Categoria excluída.'); } catch (err) { toast(err.message); }
    });
  }

  function openTagForm(tag = null) {
    const t = tag || { color: PALETTE[1] };
    const { el, close } = openSheet(`
      <form class="stack" id="tag-form">
        <h2>${tag ? 'Editar tag' : 'Nova tag'}</h2>
        <div class="field"><label for="t-name">Nome</label><input class="input" id="t-name" name="name" required maxlength="30" value="${esc(t.name || '')}"></div>
        <div class="field"><span class="label">Cor</span>${colorOptions(t.color)}</div>
        <button class="btn btn-primary btn-block" type="submit">Salvar</button>
        ${tag ? '<button class="btn btn-danger btn-block" type="button" id="del">Excluir tag</button>' : ''}
      </form>`);
    bindColorOptions(el);
    el.querySelector('#tag-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const f = new FormData(e.target);
      saveTag({ id: tag?.id, name: f.get('name'), color: f.get('color') });
      close();
    });
    el.querySelector('#del')?.addEventListener('click', async () => {
      if (!(await confirmSheet(`Excluir a tag "${esc(tag.name)}"? Ela sai de todas as transações.`))) return;
      deleteTag(tag.id); close();
    });
  }

  return { renderCategories };
});
