Somar.define('store/db', function (require) {
  // Camada de dados sobre o localStorage.
  // Cada tabela fica numa chave "somar:<tabela>" como um array de registros,
  // no mesmo formato das futuras tabelas do PostgreSQL (ids UUID, snake_case,
  // created_at / updated_at / deleted_at em ISO 8601).
  const { uuid } = require('utils/ids');
  const { nowISO } = require('utils/dates');

  const PREFIX = 'somar:';
  const TABLES = ['profiles', 'accounts', 'categories', 'tags', 'transactions', 'transaction_tags'];

  const cache = new Map();
  const listeners = new Set();

  function key(table) { return PREFIX + table; }

  function load(table) {
    if (!cache.has(table)) {
      let rows = [];
      try { rows = JSON.parse(localStorage.getItem(key(table)) || '[]'); } catch { rows = []; }
      cache.set(table, Array.isArray(rows) ? rows : []);
    }
    return cache.get(table);
  }

  function persist(table) {
    localStorage.setItem(key(table), JSON.stringify(load(table)));
  }

  function onChange(fn) { listeners.add(fn); return () => listeners.delete(fn); }
  function notify(table) { listeners.forEach((fn) => fn(table)); }

  // ---------- Leitura ----------
  function all(table, { withDeleted = false } = {}) {
    const rows = load(table);
    return withDeleted ? rows.slice() : rows.filter((r) => !r.deleted_at);
  }

  function get(table, id) {
    return load(table).find((r) => r.id === id && !r.deleted_at) || null;
  }

  function where(table, pred) {
    return all(table).filter(pred);
  }

  // ---------- Escrita ----------
  function insert(table, data, { silent = false } = {}) {
    const now = nowISO();
    const row = { id: uuid(), ...data, created_at: now, updated_at: now, deleted_at: null };
    load(table).push(row);
    persist(table);
    if (!silent) notify(table);
    return row;
  }

  function update(table, id, patch) {
    const rows = load(table);
    const i = rows.findIndex((r) => r.id === id);
    if (i < 0) return null;
    rows[i] = { ...rows[i], ...patch, id, updated_at: nowISO() };
    persist(table);
    notify(table);
    return rows[i];
  }

  // Exclusão lógica: o registro continua guardado com deleted_at, o que facilita sincronizar depois.
  function remove(table, id) {
    return update(table, id, { deleted_at: nowISO() });
  }

  // Apaga de verdade registros que casam com o predicado (usado na tabela de ligação).
  function purge(table, pred) {
    const rows = load(table);
    const kept = rows.filter((r) => !pred(r));
    cache.set(table, kept);
    persist(table);
    notify(table);
  }

  // ---------- Metadados (por aparelho) ----------
  function getMeta() {
    try { return JSON.parse(localStorage.getItem(PREFIX + 'meta') || '{}'); } catch { return {}; }
  }

  function setMeta(patch) {
    const meta = { ...getMeta(), ...patch };
    localStorage.setItem(PREFIX + 'meta', JSON.stringify(meta));
    return meta;
  }

  // ---------- Backup ----------
  function exportAll() {
    const data = {};
    TABLES.forEach((t) => { data[t] = all(t, { withDeleted: true }); });
    return { app: 'somar', schema_version: getMeta().schema_version, exported_at: nowISO(), data };
  }

  function importAll(payload) {
    if (!payload || payload.app !== 'somar' || typeof payload.data !== 'object') {
      throw new Error('Arquivo não é um backup do Somar.');
    }
    TABLES.forEach((t) => {
      const rows = Array.isArray(payload.data[t]) ? payload.data[t] : [];
      cache.set(t, rows);
      persist(t);
    });
    setMeta({ schema_version: payload.schema_version });
    notify('*');
  }

  return { TABLES, onChange, all, get, where, insert, update, remove, purge, getMeta, setMeta, exportAll, importAll };
});
