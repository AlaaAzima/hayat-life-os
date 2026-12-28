import { join } from 'node:path';
import { BrowserWindow, app } from 'electron';
import { getContentSecurityPolicy } from '@shared/security/csp';
import { enforceNavigationPolicy, type RendererOriginPolicy } from './security/navigation';

export function createMainWindow(policy: RendererOriginPolicy): BrowserWindow {
  const window = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 1024,
    minHeight: 720,
    title: 'HAYAT',
    show: false,
    backgroundColor: '#F5F3EF',
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true,
      devTools: !app.isPackaged,
    },
  });

  enforceNavigationPolicy(window.webContents, policy);

  void window.webContents.session.webRequest.onHeadersReceived((details, callback) => {
    callback({
      responseHeaders: {
        ...details.responseHeaders,
        'Content-Security-Policy': [getContentSecurityPolicy(policy.isDev)],
      },
    });
  });

  window.once('ready-to-show', () => {
    window.show();
  });

  if (policy.isDev && policy.devUrl) {
    void window.loadURL(policy.devUrl);
  } else {
    void window.loadFile(join(__dirname, '../renderer/index.html'));
  }

  return window;
}
