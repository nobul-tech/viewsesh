// Throwaway spike code, mission 7141-65 / 4647-4-rows; never merged.
// Sandboxed preload: a typed bridge with no path or Node access.
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('rows', {
  store: (op, args) => ipcRenderer.invoke('store', { op, args }),
  config: () => ipcRenderer.invoke('config'),
  metrics: () => ipcRenderer.invoke('metrics'),
  trace: (cmd, label) => ipcRenderer.invoke('trace', cmd, label),
  done: (result) => ipcRenderer.send('done', result),
});
