import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { resolveMigrationsFolder } from '@main/db/migrate';

function createMigrationsFixture(root: string): string {
  const drizzleDir = join(root, 'drizzle');
  const metaDir = join(drizzleDir, 'meta');
  mkdirSync(metaDir, { recursive: true });
  writeFileSync(join(metaDir, '_journal.json'), '{}');
  return drizzleDir;
}

describe('resolveMigrationsFolder', () => {
  let tempDir: string;

  beforeEach(() => {
    tempDir = mkdtempSync(join(tmpdir(), 'hayat-migrations-'));
  });

  afterEach(() => {
    rmSync(tempDir, { recursive: true, force: true });
  });

  it('resolves drizzle from appPath when present at root', () => {
    const expected = createMigrationsFixture(tempDir);
    expect(
      resolveMigrationsFolder({
        isPackaged: false,
        appPath: tempDir,
        mainDir: join(tempDir, 'out', 'main'),
      }),
    ).toBe(expected);
  });

  it('falls back to mainDir parent when launched directly via out/main/index.js', () => {
    const expected = createMigrationsFixture(tempDir);
    const outMain = join(tempDir, 'out', 'main');
    mkdirSync(outMain, { recursive: true });
    expect(
      resolveMigrationsFolder({
        isPackaged: false,
        appPath: outMain,
        mainDir: outMain,
      }),
    ).toBe(expected);
  });

  it('prefers resourcesPath/drizzle when packaged', () => {
    const resourcesDir = join(tempDir, 'resources');
    const expected = createMigrationsFixture(resourcesDir);
    expect(
      resolveMigrationsFolder({
        isPackaged: true,
        appPath: join(resourcesDir, 'app.asar'),
        mainDir: join(resourcesDir, 'app.asar', 'out', 'main'),
        resourcesPath: resourcesDir,
      }),
    ).toBe(expected);
  });

  it('throws IO_ERROR when no migrations journal exists', () => {
    expect(() =>
      resolveMigrationsFolder({
        isPackaged: false,
        appPath: tempDir,
        mainDir: join(tempDir, 'out', 'main'),
      }),
    ).toThrowError(expect.objectContaining({ code: 'IO_ERROR' }));
  });
});
