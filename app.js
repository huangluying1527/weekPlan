App({
  onLaunch() {
    const storage = require('./utils/storage.js');
    storage.initDefaults();
  },
  globalData: {}
});