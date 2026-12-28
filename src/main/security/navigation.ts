import { shell, type WebContents } from 'electron';

const ALLOWED_EXTERNAL_HOSTS = new Set(['github.com', 'opencode.ai', 'electronjs.org', 'modelcontextprotocol.io']);

export interface RendererOriginPolicy {
  readonly isDev: boolean;
  readonly devUrl?: string;
}

export function isTrustedRendererUrl(url: string, policy: RendererOriginPolicy): boolean {
  if (url.startsWith('file://')) {
    return true;
  }
  if (policy.isDev && policy.devUrl && url.startsWith(policy.devUrl)) {
    return true;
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
