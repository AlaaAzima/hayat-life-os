import { describe, expect, it } from 'vitest';
import { getContentSecurityPolicy } from '@shared/security/csp';
import { isAllowedExternalUrl, isTrustedRendererUrl } from '@main/security/navigation';

describe('security policies', () => {
  it('allows only app origins for renderer navigation', () => {
    const rendererFilePath = 'C:\\app\\out\\renderer\\index.html';
    const policy = {
      isDev: true,
      devUrl: 'http://localhost:5173',
      rendererFilePath,
    };
    expect(isTrustedRendererUrl('file:///C:/app/out/renderer/index.html', policy)).toBe(true);
    expect(isTrustedRendererUrl('file:///C:/app/out/renderer/index.html#settings', policy)).toBe(
      true,
    );
    expect(isTrustedRendererUrl('file:///C:/Windows/win.ini', policy)).toBe(false);
    expect(isTrustedRendererUrl('http://localhost:5173/index.html', policy)).toBe(true);
    expect(isTrustedRendererUrl('http://localhost:5173.evil.example/index.html', policy)).toBe(
      false,
    );
    expect(isTrustedRendererUrl('https://evil.example/', policy)).toBe(false);
    expect(
      isTrustedRendererUrl('http://localhost:5173/index.html', {
        isDev: false,
        rendererFilePath,
      }),
    ).toBe(false);
  });

  it('allows only https allowlisted external URLs', () => {
    expect(isAllowedExternalUrl('https://github.com/hayat-life-os')).toBe(true);
    expect(isAllowedExternalUrl('https://modelcontextprotocol.io/docs')).toBe(true);
    expect(isAllowedExternalUrl('https://opencode.ai/')).toBe(false);
    expect(isAllowedExternalUrl('http://github.com/')).toBe(false);
    expect(isAllowedExternalUrl('https://evil.example/')).toBe(false);
    expect(isAllowedExternalUrl('javascript:alert(1)')).toBe(false);
  });

  it('forbids unsafe inline scripts in CSP', () => {
    for (const policy of [getContentSecurityPolicy(false), getContentSecurityPolicy(true)]) {
      const scriptDirective = policy.split('; ').find((part) => part.startsWith('script-src'));
      expect(scriptDirective).toBe("script-src 'self'");
      expect(policy).toContain("object-src 'none'");
      expect(policy).toContain("base-uri 'none'");
    }
    expect(getContentSecurityPolicy(false)).toContain("connect-src 'self'");
    expect(getContentSecurityPolicy(true)).toContain('ws://localhost:*');
  });
});
