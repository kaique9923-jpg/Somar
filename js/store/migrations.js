Somar.define('store/migrations', function (require) {
  // Versão do esquema guardada em somar:meta. Cada mudança futura de formato
  // ganha um passo aqui, para que os dados antigos sejam atualizados ao abrir.
  const db = require('store/db');
  const { PROFILES, EXPENSE_CATEGORIES, INCOME_CATEGORIES } = require('store/seed');

  const SCHEMA_VERSION = 1;

  const steps = {
    1() {
      if (db.all('profiles').length === 0) {
        PROFILES.forEach((p) => db.insert('profiles', p, { silent: true }));
      }
      if (db.all('categories').length === 0) {
        const add = (list, kind) => list.forEach(([name, icon, color, subs]) => {
          const parent = db.insert('categories', { name, kind, parent_id: null, icon, color, archived: false }, { silent: true });
          subs.forEach((sub) => db.insert('categories', { name: sub, kind, parent_id: parent.id, icon, color, archived: false }, { silent: true }));
        });
        add(EXPENSE_CATEGORIES, 'expense');
        add(INCOME_CATEGORIES, 'income');
      }
    },
  };

  function runMigrations() {
    let v = db.getMeta().schema_version || 0;
    while (v < SCHEMA_VERSION) {
      v += 1;
      steps[v]();
      db.setMeta({ schema_version: v });
    }
  }

  return { SCHEMA_VERSION, runMigrations };
});
