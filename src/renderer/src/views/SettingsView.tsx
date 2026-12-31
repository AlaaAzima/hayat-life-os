import { useState } from 'react';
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
import { useHayatStore } from '@/hooks/useHayatStore';
import { SETTINGS_STRINGS } from '@/lib/i18n';

const THEMES = ['light', 'dark', 'system'] as const;

export function SettingsView(): React.JSX.Element {
  const {
    status,
    theme,
    language,
    loading,
    busy,
    lastBackup,
    setTheme,
    setLanguage,
    createBackup,
    restoreBackup,
  } = useHayatStore();
  const [backupPath, setBackupPath] = useState('');
  const [restorePath, setRestorePath] = useState('');
  const [restoreOpen, setRestoreOpen] = useState(false);

  const s = SETTINGS_STRINGS[language];

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">{s.title}</h1>
        <p className="text-sm text-muted-foreground">{s.subtitle}</p>
      </div>

      {status ? (
        <Card>
          <CardHeader>
            <CardTitle>{s.systemStatusTitle}</CardTitle>
            <CardDescription>{s.systemStatusDesc}</CardDescription>
          </CardHeader>
          <CardContent>
            <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-muted-foreground">{s.applicationLabel}</dt>
                <dd className="font-medium">HAYAT {status.appVersion}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">{s.runtimeLabel}</dt>
                <dd className="font-medium">
                  Electron {status.electronVersion} / Node {status.nodeVersion}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">{s.integrityLabel}</dt>
                <dd className="font-medium">{status.integrityMessage}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">{s.migrationsLabel}</dt>
                <dd className="font-medium">{status.appliedMigrations}</dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-muted-foreground">{s.dbPathLabel}</dt>
                <dd className="break-all font-mono text-xs">{status.databasePath}</dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-muted-foreground">{s.dbSizeLabel}</dt>
                <dd className="font-medium">{status.databaseSizeBytes} bytes</dd>
              </div>
            </dl>
          </CardContent>
        </Card>
      ) : null}

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>{s.appearanceTitle}</CardTitle>
            <CardDescription>{s.appearanceDesc}</CardDescription>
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
            <CardTitle>{s.languageTitle}</CardTitle>
            <CardDescription>{s.languageDesc}</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            <Button
              variant={language === 'en' ? 'default' : 'outline'}
              disabled={busy || loading}
              onClick={() => void setLanguage('en')}
            >
              English (LTR)
            </Button>
            <Button
              variant={language === 'ar' ? 'default' : 'outline'}
              disabled={busy || loading}
              onClick={() => void setLanguage('ar')}
            >
              العربية (RTL)
            </Button>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{s.backupTitle}</CardTitle>
          <CardDescription>{s.backupDesc}</CardDescription>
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
              {s.createBackupBtn}
            </Button>
          </div>
          {lastBackup ? (
            <p className="break-all text-xs text-muted-foreground">
              {s.lastBackupLabel} {lastBackup.filePath}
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
                  {s.restoreBackupBtn}
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>{s.confirmRestoreTitle}</DialogTitle>
                  <DialogDescription>{s.confirmRestoreDesc}</DialogDescription>
                </DialogHeader>
                <p className="break-all font-mono text-xs text-muted-foreground">{restorePath}</p>
                <div className="flex justify-end gap-2">
                  <DialogClose asChild>
                    <Button variant="outline">{s.cancelBtn}</Button>
                  </DialogClose>
                  <Button
                    variant="destructive"
                    disabled={busy}
                    onClick={() => {
                      setRestoreOpen(false);
                      void restoreBackup(restorePath);
                    }}
                  >
                    {s.restoreVerifyBtn}
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
