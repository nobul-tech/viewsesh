// Spike 4647-5-pdf (throwaway). Sandboxed preload: a pull channel for
// pages of encoded lines and a report channel back to the main process.
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('spike', {
  pull: () => ipcRenderer.invoke('pull'),
  onStart: (cb) => ipcRenderer.on('start', (_e, info) => cb(info)),
  onClear: (cb) => ipcRenderer.on('clear', () => cb()),
  report: (channel, obj) => ipcRenderer.send('report', channel, obj),
});
