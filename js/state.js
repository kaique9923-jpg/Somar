// Estado de sessão do app (o que não é dado financeiro).
import * as db from './store/db.js';
import { currentMonth } from './utils/dates.js';

export const state = {
  month: currentMonth(),
  // 'all' = os dois perfis somados (padrão), ou o id de um perfil.
  profileFilter: 'all',
};

export function activeProfileId() { return db.getMeta().active_profile_id || null; }
export function setActiveProfile(id) { db.setMeta({ active_profile_id: id }); }

// Ids dos perfis visíveis segundo o filtro atual.
export function visibleProfileIds() {
  if (state.profileFilter === 'all') return db.all('profiles').map((p) => p.id);
  return [state.profileFilter];
}
