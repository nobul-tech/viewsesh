'use strict';
// Throwaway spike 4647-2-drop (mission 7141-65; never merged).
// Main process: one sandboxed, context-isolated window, as RFC-0001
// REQ-SEC-001 sets it; logs what the preload sends on the
// drop-resolution channel so the test can read it.
const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('node:path');

globalThis.__dropLog = [];

app.whenReady().then(() => {
  const win = new BrowserWindow({
    width: 800,
    height: 600,
    webPreferences: {
      sandbox: true,
      contextIsolation: true,
      nodeIntegration: false,
      spellcheck: false,
      preload: path.join(__dirname, 'preload.cjs'),
    },
  });
  ipcMain.on('drop-resolution', (event, msg) => {
    const fromMainFrame =
      event.sender.id === win.webContents.id &&
      event.senderFrame !== null &&
      event.senderFrame.parent === null;
    globalThis.__dropLog.push({ fromMainFrame, msg });
  });
  win.loadFile(path.join(__dirname, 'index.html'));
});

app.on('window-all-closed', () => app.quit());
