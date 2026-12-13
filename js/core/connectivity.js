import { State } from './state.js';

// Browser connectivity is a hint, not proof of backend availability.
// null means the synchronization subsystem has not been initialized.
const connectivity = State.register('connectivity', {
  online: navigator.onLine,
  syncStatus: 'uninitialized',
  pendingCount: null
});
function refreshConnectivity() { connectivity.online = navigator.onLine; }
window.addEventListener('online', refreshConnectivity);
window.addEventListener('offline', refreshConnectivity);
window.addEventListener('pageshow', refreshConnectivity);
