const { contextBridge, ipcRenderer, clipboard } = require('electron');

// Safely expose electron bridge for desktop features
if (process.contextIsolated) {
  try {
    contextBridge.exposeInMainWorld('electron', {
      ipcRenderer: {
        send: (channel, ...args) => ipcRenderer.send(channel, ...args),
        on: (channel, func) => ipcRenderer.on(channel, (_event, ...args) => func(...args)),
        invoke: (channel, ...args) => ipcRenderer.invoke(channel, ...args),
      },
      clipboard: {
        readText: () => clipboard.readText(),
        writeText: (text) => clipboard.writeText(text),
      },
    });
  } catch (e) {
    console.warn('Preload contextBridge notice:', e);
  }
} else {
  window.electron = {
    ipcRenderer,
    clipboard,
  };
}
