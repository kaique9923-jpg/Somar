Somar.define('models/profiles', function (require) {
  const db = require('store/db');

  const listProfiles = () => db.all('profiles');
  const getProfile = (id) => db.get('profiles', id);
  const updateProfile = (id, patch) => db.update('profiles', id, patch);

  return { listProfiles, getProfile, updateProfile };
});
