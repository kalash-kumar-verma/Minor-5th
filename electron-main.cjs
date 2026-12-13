const { app, BrowserWindow, globalShortcut } = require('electron');
const path = require('path');

// Re-export or delegate to electron/main.cjs
require('./electron/main.cjs');
