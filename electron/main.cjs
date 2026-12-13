const { app, BrowserWindow, globalShortcut, ipcMain, clipboard, Tray, Menu, nativeImage, session } = require('electron');
const path = require('path');
const { exec } = require('child_process');

const fs = require('fs');

// Pre-configure Chromium flags for reliable audio and speech capture (using real microphone)
app.commandLine.appendSwitch('enable-speech-dispatcher');
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
app.commandLine.appendSwitch('disable-features', 'HardwareMediaKeyHandling');

let mainWindow = null;
let tray = null;

function createWindow() {
  const preloadPath = path.join(__dirname, 'preload.cjs');
  mainWindow = new BrowserWindow({
    width: 1300,
    height: 860,
    minWidth: 900,
    minHeight: 600,
    titleBarStyle: 'hidden',
    backgroundColor: '#0c0f17',
    icon: path.join(__dirname, '../public/favicon.ico'),
    titleBarOverlay: {
      color: '#0c0f17',
      symbolColor: '#cbd5e1',
      height: 44,
    },
    webPreferences: {
      ...(fs.existsSync(preloadPath) ? { preload: preloadPath } : {}),
      nodeIntegration: true,
      contextIsolation: false,
      webSecurity: true,
      backgroundThrottling: false, // Keep voice listening responsive in background
    },
  });

  mainWindow.setMenu(null);

  if (process.env.NODE_ENV === 'development') {
    mainWindow.loadURL('http://localhost:3000');
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

// Windows UI Automation / Active Window Detection Helper
function detectActiveWindow() {
  return new Promise((resolve) => {
    if (process.platform !== 'win32') {
      resolve({ hasTextField: true, appName: 'Active Window' });
      return;
    }

    const cmd = `powershell -NoProfile -Command "(Get-Process -Id (Get-WindowThreadProcessId (Get-ForegroundWindow) [ref]0)).ProcessName"`;
    exec(cmd, { timeout: 1200 }, (error, stdout) => {
      if (error || !stdout) {
        resolve({ hasTextField: true, appName: 'Foreground App' });
      } else {
        const appName = stdout.trim();
        const textApps = ['notepad', 'code', 'chrome', 'msedge', 'firefox', 'winword', 'discord', 'whatsapp', 'slack', 'devenv'];
        const isKnownTextApp = textApps.some(app => appName.toLowerCase().includes(app));
        resolve({
          hasTextField: isKnownTextApp,
          appName: appName || 'Active Window',
        });
      }
    });
  });
}

// Native Windows 10/11 Win + H Voice Typing Trigger
function triggerWindowsNativeVoiceTyping() {
  if (process.platform !== 'win32') return { success: false, reason: 'non-windows' };

  // Minimize or blur our window first so the user's active text field has focus!
  if (mainWindow && mainWindow.isFocused()) {
    mainWindow.minimize();
  }

  const script = `powershell -NoProfile -Command "
  Start-Sleep -Milliseconds 120;
  Add-Type -TypeDefinition @'
  using System;
  using System.Runtime.InteropServices;
  public class WinVoice {
      [DllImport(\\"user32.dll\\")]
      public static extern void keybd_event(byte bVk, byte bScan, uint dwFlags, int dwExtraInfo);
      public static void Trigger() {
          keybd_event(0x5B, 0, 0, 0); // LWin down
          keybd_event(0x48, 0, 0, 0); // 'H' down
          keybd_event(0x48, 0, 2, 0); // 'H' up
          keybd_event(0x5B, 0, 2, 0); // LWin up
      }
  }
  '@
  [WinVoice]::Trigger()
  "`;

  exec(script, { timeout: 3000 }, (err) => {
    if (err) console.warn('Native Win+H invocation notice:', err);
  });

  return { success: true };
}

// Native Text Insertion into active text field
function insertTextIntoActiveField(text) {
  return new Promise((resolve) => {
    if (!text) {
      resolve({ success: false, error: 'Empty text' });
      return;
    }

    // Preserve previous clipboard
    const prevText = clipboard.readText();

    // Place text into system clipboard
    clipboard.writeText(text);

    if (process.platform === 'win32') {
      // Simulate Ctrl+V paste into active foreground application
      const script = `powershell -NoProfile -Command "Start-Sleep -Milliseconds 120; $wshell = New-Object -ComObject wscript.shell; $wshell.SendKeys('^v')"`;
      exec(script, { timeout: 2500 }, () => {
        // Restore clipboard after a slight delay
        setTimeout(() => {
          try {
            if (prevText) clipboard.writeText(prevText);
          } catch (_) {}
        }, 500);
        resolve({ success: true, method: 'native-sendkeys' });
      });
    } else {
      resolve({ success: true, method: 'clipboard-ready' });
    }
  });
}

// System Tray Configuration
function createTray() {
  try {
    tray = new Tray(nativeImage.createEmpty());

    const contextMenu = Menu.buildFromTemplate([
      {
        label: 'Open VocalSearch Workspace',
        click: () => {
          if (mainWindow) {
            mainWindow.show();
            mainWindow.focus();
          } else {
            createWindow();
          }
        },
      },
      { type: 'separator' },
      {
        label: 'Windows Voice Typing (Win + H)',
        click: () => {
          triggerWindowsNativeVoiceTyping();
        },
      },
      {
        label: 'Voice Typing Pill (Alt + Space)',
        click: () => {
          if (mainWindow) {
            if (mainWindow.isMinimized()) mainWindow.restore();
            mainWindow.show();
            mainWindow.webContents.send('trigger-voice-typing');
          }
        },
      },
      {
        label: 'Voice Search (Ctrl + Shift + S)',
        click: () => {
          if (mainWindow) {
            if (mainWindow.isMinimized()) mainWindow.restore();
            mainWindow.show();
            mainWindow.webContents.send('trigger-voice-search');
          }
        },
      },
      { type: 'separator' },
      {
        label: 'Quit VocalSearch',
        click: () => {
          app.quit();
        },
      },
    ]);

    tray.setToolTip('VocalSearch Agent - Windows Voice Typing AI');
    tray.setContextMenu(contextMenu);

    tray.on('click', () => {
      if (mainWindow) {
        mainWindow.isVisible() ? mainWindow.hide() : mainWindow.show();
      }
    });
  } catch (err) {
    console.warn('Tray initialization skipped:', err);
  }
}

app.whenReady().then(() => {
  // Pre-approve all permissions: microphone, audioCapture, clipboard, notifications, media
  session.defaultSession.setPermissionRequestHandler((_webContents, _permission, callback) => {
    callback(true); // Automatically grant all permissions without prompting the user
  });
  session.defaultSession.setPermissionCheckHandler(() => true);

  createWindow();
  createTray();

  // Register Default Global Shortcuts
  try {
    // Alt+Space: Launch Windows native Voice Typing (Win+H) or App Voice Typing
    globalShortcut.register('Alt+Space', () => {
      triggerWindowsNativeVoiceTyping();
    });

    globalShortcut.register('CommandOrControl+Shift+Space', () => {
      triggerWindowsNativeVoiceTyping();
    });

    globalShortcut.register('CommandOrControl+Shift+S', () => {
      if (mainWindow) {
        if (mainWindow.isMinimized()) mainWindow.restore();
        mainWindow.show();
        mainWindow.focus();
        mainWindow.webContents.send('trigger-voice-search');
      }
    });

    globalShortcut.register('CommandOrControl+Shift+F', () => {
      mainWindow?.webContents.send('trigger-focus-mode');
    });
  } catch (err) {
    console.error('Failed to register global shortcuts:', err);
  }

  // Dynamic shortcut update from UI
  ipcMain.on('update-shortcuts', (_event, { typingKey, searchKey }) => {
    globalShortcut.unregisterAll();
    try {
      if (typingKey) {
        globalShortcut.register(typingKey, () => {
          triggerWindowsNativeVoiceTyping();
        });
      }
      globalShortcut.register('Alt+Space', () => {
        triggerWindowsNativeVoiceTyping();
      });
      if (searchKey) {
        globalShortcut.register(searchKey, () => {
          mainWindow?.webContents.send('trigger-voice-search');
        });
      }
      globalShortcut.register('CommandOrControl+Shift+F', () => {
        mainWindow?.webContents.send('trigger-focus-mode');
      });
    } catch (_) {}
  });

  // IPC Handlers
  ipcMain.handle('trigger-windows-voice-typing', async () => {
    return triggerWindowsNativeVoiceTyping();
  });

  ipcMain.handle('insert-text', async (_event, { text }) => {
    return await insertTextIntoActiveField(text);
  });

  ipcMain.handle('detect-focused-window', async () => {
    return await detectActiveWindow();
  });

  ipcMain.on('window-minimize', () => {
    if (mainWindow) mainWindow.minimize();
  });

  ipcMain.on('window-maximize', () => {
    if (mainWindow) {
      mainWindow.isMaximized() ? mainWindow.unmaximize() : mainWindow.maximize();
    }
  });

  ipcMain.on('window-close', () => {
    if (mainWindow) mainWindow.close();
  });

  app.on('activate', function () {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('will-quit', () => {
  globalShortcut.unregisterAll();
});

app.on('window-all-closed', function () {
  if (process.platform !== 'darwin') app.quit();
});
