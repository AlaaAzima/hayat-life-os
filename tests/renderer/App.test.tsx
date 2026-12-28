import * as React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '@/App';
import { useFoundationStore } from '@/hooks/useFoundation';

const status = {
  appName: 'HAYAT' as const,
  appVersion: '0.1.0',
  electronVersion: '45.8.2',
  nodeVersion: '24.19.0',
  databasePath: 'C:\\data\\hayat.db',
  databaseSizeBytes: 4096,
  appliedMigrations: 1,
  integrity: 'ok' as const,
  integrityMessage: 'ok',
};

const api = {
  version: 1,
  getSystemStatus: vi.fn(async () => ({ ok: true as const, data: status })),
  getSetting: vi.fn(async () => ({ ok: true as const, data: { value: 'system' } })),
  setSetting: vi.fn(async () => ({
    ok: true as const,
    data: { key: 'theme' as const, value: 'dark' },
  })),
  createBackup: vi.fn(async () => ({
    ok: false as const,
    error: { code: 'VALIDATION_ERROR' as const, message: 'Invalid IPC request payload.' },
  })),
  restoreBackup: vi.fn(),
};

describe('App foundation UI', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useFoundationStore.setState({
      status: null,
      theme: null,
      loading: true,
      busy: false,
      error: null,
      notice: null,
      lastBackup: null,
    });
    Object.defineProperty(window, 'hayatApi', {
      configurable: true,
      value: api,
    });
  });

  it('loads real status and persists theme through the typed preload API', async () => {
    render(<App />);
    expect(screen.getByText('Loading local application status...')).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText('HAYAT 0.1.0')).toBeInTheDocument();
    });
    expect(api.getSystemStatus).toHaveBeenCalledTimes(1);
    expect(api.getSetting).toHaveBeenCalledWith('theme');

    fireEvent.click(screen.getByRole('button', { name: 'dark' }));
    await waitFor(() => {
      expect(api.setSetting).toHaveBeenCalledWith('theme', 'dark');
    });
    expect(screen.getByText('Theme preference saved.')).toBeInTheDocument();
    expect(document.documentElement.classList.contains('dark')).toBe(true);
  });

  it('shows structured IPC errors returned by the main process', async () => {
    render(<App />);
    await waitFor(() => {
      expect(screen.getByText('HAYAT 0.1.0')).toBeInTheDocument();
    });

    fireEvent.change(screen.getByLabelText('Backup destination path'), {
      target: { value: 'C:\\backups\\hayat.db' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Create backup' }));

    await waitFor(() => {
      expect(screen.getByText('VALIDATION_ERROR: Invalid IPC request payload.')).toBeInTheDocument();
    });
  });
});
