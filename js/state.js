Somar.define('state', function (require) {
  // Estado de sessão do app (o que não é dado financeiro).
  const db = require('store/db');
  const { currentMonth } = require('utils/dates');

  const state = {
    month: currentMonth(),
    // 'all' = os dois perfis somados (padrão), ou o id de um perfil.
    profileFilter: 'all',
  };

  function activeProfileId() { return db.getMeta().active_profile_id || null; }
  function setActiveProfile(id) { db.setMeta({ active_profile_id: id }); }

  // Ids dos perfis visíveis segundo o filtro atual.
  function visibleProfileIds() {
    if (state.profileFilter === 'all') return db.all('profiles').map((p) => p.id);
    return [state.profileFilter];
  }

  return { state, activeProfileId, setActiveProfile, visibleProfileIds };
});
