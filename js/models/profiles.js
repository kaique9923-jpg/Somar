import * as db from '../store/db.js';

export const listProfiles = () => db.all('profiles');
export const getProfile = (id) => db.get('profiles', id);
export const updateProfile = (id, patch) => db.update('profiles', id, patch);
