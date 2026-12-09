'use strict';
// Throwaway spike 4647-2-drop. Sandboxed preload: resolves File objects
// with webUtils.getPathForFile and sends the results to the main process
// on the drop-resolution channel. Unlike REQ-SEC-015's API it keeps empty
// results and returns them, so the spike can record them.
const { contextBridge, ipcRenderer, webUtils } = require('electron');

function resolveFiles(files, via) {
  const results = [];
  for (const f of files) {
    let p = null;
    let error = null;
    try {
      p = webUtils.getPathForFile(f);
    } catch (e) {
      error = String((e && e.message) || e);
    }
    results.push({
      name: f && f.name,
      isFile: f instanceof File,
      path: p,
      error,
    });
  }
  ipcRenderer.send('drop-resolution', { via, results });
  return results;
}

// The preload's own listener, in the isolated world: the route that never
// lets main-world code hand it anything but the event's own files.
window.addEventListener(
  'drop',
  (e) => {
    const files = e.dataTransfer ? Array.from(e.dataTransfer.files) : [];
    resolveFiles(files, 'preload-listener');
  },
  true,
);

// The bridge route: main-world code passes File objects in an array.
contextBridge.exposeInMainWorld('vs', {
  resolve: (files) => resolveFiles(Array.from(files), 'bridge'),
});
