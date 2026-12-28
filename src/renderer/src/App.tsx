import { useEffect, useState } from 'react';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { useFoundationStore } from '@/hooks/useFoundation';

const THEMES = ['light', 'dark', 'system'] as const;

export function App(): React.JSX.Element {
  const {
    status,
    theme,
    loading,
    busy,
    error,
    notice,
    lastBackup,
    load,
    setTheme,
    createBackup,
    restoreBackup,
    clearFeedback,
  } = useFoundationStore();
  const [backupPath, setBackupPath] = useState('');
  const [restorePath, setRestorePath] = useState('');
  const [restoreOpen, setRestoreOpen] = useState(false);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  return (
    <main className="mx-auto flex max-w-4xl flex-col gap-6 p-8">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">HAYAT</h1>
          <p className="text-sm text-muted-foreground">Local-first foundation</p>
        </div>
        <Button variant="outline" onClick={() => void load()} disabled={loading || busy}>
          Refresh
        </Button>
      </header>

      {error ? (
        <Alert variant="destructive">
          <div className="flex items-center justify-between gap-4">
            <span>{error}</span>
            <Button variant="outline" size="sm" onClick={clearFeedback}>
              Dismiss
            </Button>
          </div>
        </Alert>
      ) : null}
      {notice ? (
        <Alert>
          <div className="flex items-center justify-between gap-4">
            <span>{notice}</span>
            <Button variant="outline" size="sm" onClick={clearFeedback}>
              Dismiss
            </Button>
          </div>
        </Alert>
      ) : null}

      {loading ? (
        <Card>
          <CardContent className="p-6">
            <p className="text-sm text-muted-foreground">Loading local application status...</p>
          </CardContent>
        </Card>
      ) : status ? (
        <Card>
          <CardHeader>
            <CardTitle>System status</CardTitle>
            <CardDescription>Live information from the local main process and database.</CardDescription>
          </CardHeader>
          <CardContent>
            <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-muted-foreground">Application</dt>
                <dd className="font-medium">HAYAT {status.appVersion}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Runtime</dt>
                <dd className="font-medium">Electron {status.electronVersion} / Node {status.nodeVersion}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Database integrity</dt>
                <dd className="font-medium">{status.integrityMessage}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Applied migrations</dt>
                <dd className="font-medium">{status.appliedMigrations}</dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-muted-foreground">Database path</dt>
                <dd className="break-all font-mono text-xs">{status.databasePath}</dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-muted-foreground">Database size</dt>
                <dd className="font-medium">{status.databaseSizeBytes} bytes</dd>
              </div>
            </dl>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-6">
            <p className="text-sm text-muted-foreground">No system status is available.</p>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Appearance</CardTitle>
          <CardDescription>Stored locally in the application database.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          {THEMES.map((option) => (
            <Button
              key={option}
              variant={theme === option ? 'default' : 'outline'}
              disabled={busy || loading}
              onClick={() => void setTheme(option)}
            >
              {option}
            </Button>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Backup and restore</CardTitle>
          <CardDescription>
            Create a verified SQLite snapshot or restore one after explicit confirmation.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="flex flex-col gap-2 sm:flex-row">
            <Input
              aria-label="Backup destination path"
              placeholder="Absolute path to new .db backup"
              value={backupPath}
              onChange={(event) => setBackupPath(event.target.value)}
            />
            <Button
              disabled={busy || !backupPath.trim()}
              onClick={() => void createBackup(backupPath)}
            >
              Create backup
            </Button>
          </div>
          {lastBackup ? (
            <p className="break-all text-xs text-muted-foreground">
              Last backup: {lastBackup.filePath}
            </p>
          ) : null}

          <div className="flex flex-col gap-2 sm:flex-row">
            <Input
              aria-label="Backup file path to restore"
              placeholder="Absolute path to existing .db backup"
              value={restorePath}
              onChange={(event) => setRestorePath(event.target.value)}
            />
            <Dialog open={restoreOpen} onOpenChange={setRestoreOpen}>
              <DialogTrigger asChild>
                <Button variant="destructive" disabled={busy || !restorePath.trim()}>
                  Restore backup
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Confirm backup restore</DialogTitle>
                  <DialogDescription>
                    This replaces the current local database with the selected backup after
                    validation. A temporary safety copy is created automatically.
                  </DialogDescription>
                </DialogHeader>
                <p className="break-all font-mono text-xs text-muted-foreground">{restorePath}</p>
                <div className="flex justify-end gap-2">
                  <DialogClose asChild>
                    <Button variant="outline">Cancel</Button>
                  </DialogClose>
                  <Button
                    variant="destructive"
                    disabled={busy}
                    onClick={() => {
                      setRestoreOpen(false);
                      void restoreBackup(restorePath);
                    }}
                  >
                    Restore and verify
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </CardContent>
      </Card>
    </main>
  );
}
