import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { shell, type WebContents } from 'electron';

const ALLOWED_EXTERNAL_HOSTS = new Set(['github.com', 'electronjs.org', 'modelcontextprotocol.io']);

export interface RendererOriginPolicy {
  readonly isDev: boolean;
  readonly devUrl?: string;
  readonly rendererFilePath: string;
}

function normalizeFsPath(filePath: string): string {
  const resolved = resolve(filePath);
  return process.platform === 'win32' ? resolved.toLowerCase() : resolved;
}

export function isTrustedRendererUrl(url: string, policy: RendererOriginPolicy): boolean {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return false;
  }

  if (parsed.protocol === 'file:') {
    try {
      return normalizeFsPath(fileURLToPath(parsed)) === normalizeFsPath(policy.rendererFilePath);
    } catch {
      return false;
    }
  }

  if (policy.isDev && policy.devUrl) {
    try {
      const devParsed = new URL(policy.devUrl);
      const isHttp = devParsed.protocol === 'http:' || devParsed.protocol === 'https:';
      return isHttp && parsed.origin === devParsed.origin;
    } catch {
      return false;
    }
  }

  return false;
}

export function isAllowedExternalUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' && ALLOWED_EXTERNAL_HOSTS.has(parsed.hostname);
  } catch {
    return false;
  }
}

export function enforceNavigationPolicy(
  webContents: WebContents,
  policy: RendererOriginPolicy,
): void {
  webContents.on('will-navigate', (event, url) => {
    if (!isTrustedRendererUrl(url, policy)) {
      event.preventDefault();
    }
  });

  webContents.setWindowOpenHandler(({ url }) => {
    if (isAllowedExternalUrl(url)) {
      void shell.openExternal(url);
    }
    return { action: 'deny' };
  });
}
