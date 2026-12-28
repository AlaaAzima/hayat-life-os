import { useState } from 'react';
import { Archive, ArchiveRestore, Compass, Pencil, Plus, Sparkles, Trash2 } from 'lucide-react';
import type { LifeAreaSummary, LifeVision } from '@shared/ipc/contracts';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { EmptyState } from '@/components/ui/empty-state';
import { Input } from '@/components/ui/input';
import { ProgressBar } from '@/components/ui/progress';
import { Textarea } from '@/components/ui/textarea';
import { useHayatStore } from '@/hooks/useHayatStore';

export function MyLifeView(): React.JSX.Element {
  const {
    lifeAreas,
    lifeVisions,
    includeArchivedAreas,
    busy,
    setIncludeArchivedAreas,
    createLifeArea,
    updateLifeArea,
    createLifeVision,
    updateLifeVision,
    deleteLifeVision,
  } = useHayatStore();

  const [areaName, setAreaName] = useState('');
  const [areaDescription, setAreaDescription] = useState('');
  const [areaIcon, setAreaIcon] = useState('');
  const [areaWeight, setAreaWeight] = useState('1');

  const [editingArea, setEditingArea] = useState<LifeAreaSummary | null>(null);
  const [editAreaName, setEditAreaName] = useState('');
  const [editAreaDescription, setEditAreaDescription] = useState('');
  const [editAreaIcon, setEditAreaIcon] = useState('');
  const [editAreaWeight, setEditAreaWeight] = useState('1');

  const [visionTitle, setVisionTitle] = useState('');
  const [visionContent, setVisionContent] = useState('');
  const [editingVision, setEditingVision] = useState<LifeVision | null>(null);
  const [editVisionTitle, setEditVisionTitle] = useState('');
  const [editVisionContent, setEditVisionContent] = useState('');
  const [deletingVision, setDeletingVision] = useState<LifeVision | null>(null);

  async function handleCreateArea(event: React.FormEvent): Promise<void> {
    event.preventDefault();
    const parsedWeight = Number(areaWeight);
    const ok = await createLifeArea({
      name: areaName,
      description: areaDescription,
      icon: areaIcon.trim() ? areaIcon.trim() : null,
      importanceWeight: Number.isFinite(parsedWeight) ? parsedWeight : 1,
    });
    if (ok) {
      setAreaName('');
      setAreaDescription('');
      setAreaIcon('');
      setAreaWeight('1');
    }
  }

  function openEditArea(area: LifeAreaSummary): void {
    setEditingArea(area);
    setEditAreaName(area.name);
    setEditAreaDescription(area.description);
    setEditAreaIcon(area.icon ?? '');
    setEditAreaWeight(String(area.importanceWeight));
  }

  async function handleSaveArea(event: React.FormEvent): Promise<void> {
    event.preventDefault();
    if (!editingArea) {
      return;
    }
    const parsedWeight = Number(editAreaWeight);
    const ok = await updateLifeArea({
      id: editingArea.id,
      name: editAreaName,
      description: editAreaDescription,
      icon: editAreaIcon.trim() ? editAreaIcon.trim() : null,
      importanceWeight: Number.isFinite(parsedWeight) ? parsedWeight : 1,
    });
    if (ok) {
      setEditingArea(null);
    }
  }

  async function handleCreateVision(event: React.FormEvent): Promise<void> {
    event.preventDefault();
    const ok = await createLifeVision({
      title: visionTitle,
      content: visionContent,
    });
    if (ok) {
      setVisionTitle('');
      setVisionContent('');
    }
  }

  async function handleSaveVision(event: React.FormEvent): Promise<void> {
    event.preventDefault();
    if (!editingVision) {
      return;
    }
    const ok = await updateLifeVision({
      id: editingVision.id,
      title: editVisionTitle,
      content: editVisionContent,
    });
    if (ok) {
      setEditingVision(null);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">My Life</h1>
        <p className="text-sm text-muted-foreground">
          Define the key areas of your life, their personal importance weights, and your personal
          life vision.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Compass className="h-4 w-4 text-primary" />
              New Life Area
            </CardTitle>
            <CardDescription>Categorize goals, projects, and tasks intentionally.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={(e) => void handleCreateArea(e)} className="flex flex-col gap-3">
              <div className="flex flex-col gap-1">
                <label htmlFor="life-area-name" className="text-xs font-medium">
                  Name
                </label>
                <Input
                  id="life-area-name"
                  placeholder="e.g. Career, Health, Learning"
                  value={areaName}
                  onChange={(e) => setAreaName(e.target.value)}
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="flex flex-col gap-1">
                  <label htmlFor="life-area-icon" className="text-xs font-medium">
                    Icon / Tag
                  </label>
                  <Input
                    id="life-area-icon"
                    placeholder="Optional"
                    value={areaIcon}
                    onChange={(e) => setAreaIcon(e.target.value)}
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label htmlFor="life-area-weight" className="text-xs font-medium">
                    Weight (0.5–10)
                  </label>
                  <Input
                    id="life-area-weight"
                    type="number"
                    step="0.5"
                    min="0.5"
                    max="10"
                    value={areaWeight}
                    onChange={(e) => setAreaWeight(e.target.value)}
                  />
                </div>
              </div>
              <div className="flex flex-col gap-1">
                <label htmlFor="life-area-desc" className="text-xs font-medium">
                  Description
                </label>
                <Textarea
                  id="life-area-desc"
                  placeholder="What does thriving in this area mean?"
                  value={areaDescription}
                  onChange={(e) => setAreaDescription(e.target.value)}
                />
              </div>
              <Button type="submit" disabled={busy || !areaName.trim()}>
                <Plus className="h-4 w-4" />
                Create life area
              </Button>
            </form>
          </CardContent>
        </Card>

        <div className="flex flex-col gap-4 lg:col-span-2">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Life Areas ({lifeAreas.length})</h2>
            <Button
              variant="outline"
              size="sm"
              onClick={() => void setIncludeArchivedAreas(!includeArchivedAreas)}
            >
              {includeArchivedAreas ? 'Hide archived' : 'Show archived'}
            </Button>
          </div>

          {lifeAreas.length === 0 ? (
            <EmptyState
              title="No life areas configured"
              description="Add at least one life area on the left before creating goals."
            />
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {lifeAreas.map((area) => (
                <Card key={area.id}>
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <CardTitle className="flex items-center gap-2">
                          {area.icon ? <span>{area.icon}</span> : null}
                          {area.name}
                        </CardTitle>
                        {area.description ? (
                          <CardDescription className="mt-1">{area.description}</CardDescription>
                        ) : null}
                      </div>
                      <div className="flex items-center gap-1">
                        <Badge variant="outline">Weight {area.importanceWeight}</Badge>
                        {area.status === 'archived' ? (
                          <Badge variant="warning">Archived</Badge>
                        ) : null}
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="flex flex-col gap-3">
                    <div className="space-y-1">
                      <div className="flex justify-between text-xs text-muted-foreground">
                        <span>
                          {area.activeGoalCount} active goals · {area.openTaskCount} open tasks
                        </span>
                        <span>{area.averageGoalProgress}%</span>
                      </div>
                      <ProgressBar
                        value={area.averageGoalProgress}
                        label={`${area.name} goal progress`}
                      />
                    </div>
                    <div className="flex justify-end gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        aria-label={`Edit ${area.name}`}
                        onClick={() => openEditArea(area)}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Edit
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={busy}
                        onClick={() =>
                          void updateLifeArea({
                            id: area.id,
                            status: area.status === 'archived' ? 'active' : 'archived',
                          })
                        }
                      >
                        {area.status === 'archived' ? (
                          <>
                            <ArchiveRestore className="h-3.5 w-3.5" />
                            Restore
                          </>
                        ) : (
                          <>
                            <Archive className="h-3.5 w-3.5" />
                            Archive
                          </>
                        )}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>

      <section aria-label="Life Vision" className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-primary" />
              Personal Life Vision
            </CardTitle>
            <CardDescription>Articulate your long-term direction and principles.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={(e) => void handleCreateVision(e)} className="flex flex-col gap-3">
              <div className="flex flex-col gap-1">
                <label htmlFor="vision-title" className="text-xs font-medium">
                  Title
                </label>
                <Input
                  id="vision-title"
                  placeholder="e.g. 3-Year Direction"
                  value={visionTitle}
                  onChange={(e) => setVisionTitle(e.target.value)}
                  required
                />
              </div>
              <div className="flex flex-col gap-1">
                <label htmlFor="vision-content" className="text-xs font-medium">
                  Vision statement
                </label>
                <Textarea
                  id="vision-content"
                  placeholder="Write what matters most across your life..."
                  value={visionContent}
                  onChange={(e) => setVisionContent(e.target.value)}
                  required
                />
              </div>
              <Button type="submit" disabled={busy || !visionTitle.trim() || !visionContent.trim()}>
                <Plus className="h-4 w-4" />
                Save vision
              </Button>
            </form>
          </CardContent>
        </Card>

        <div className="flex flex-col gap-4 lg:col-span-2">
          <h2 className="text-lg font-semibold">Saved Visions ({lifeVisions.length})</h2>
          {lifeVisions.length === 0 ? (
            <EmptyState
              title="No life vision written yet"
              description="Capture a vision statement to anchor your annual and quarterly goals."
            />
          ) : (
            lifeVisions.map((vision) => (
              <Card key={vision.id}>
                <CardHeader className="flex flex-row items-start justify-between gap-2 pb-2">
                  <CardTitle>{vision.title}</CardTitle>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setEditingVision(vision);
                        setEditVisionTitle(vision.title);
                        setEditVisionContent(vision.content);
                      }}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      Edit
                    </Button>
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => setDeletingVision(vision)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="whitespace-pre-wrap text-sm text-muted-foreground">
                    {vision.content}
                  </p>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      </section>

      <Dialog open={editingArea !== null} onOpenChange={(open) => !open && setEditingArea(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Life Area</DialogTitle>
            <DialogDescription>Update life area metadata and importance weight.</DialogDescription>
          </DialogHeader>
          <form onSubmit={(e) => void handleSaveArea(e)} className="mt-4 flex flex-col gap-3">
            <Input
              aria-label="Edit life area name"
              value={editAreaName}
              onChange={(e) => setEditAreaName(e.target.value)}
              required
            />
            <div className="grid grid-cols-2 gap-2">
              <Input
                aria-label="Edit life area icon"
                placeholder="Icon"
                value={editAreaIcon}
                onChange={(e) => setEditAreaIcon(e.target.value)}
              />
              <Input
                aria-label="Edit life area weight"
                type="number"
                step="0.5"
                min="0.5"
                max="10"
                value={editAreaWeight}
                onChange={(e) => setEditAreaWeight(e.target.value)}
              />
            </div>
            <Textarea
              aria-label="Edit life area description"
              value={editAreaDescription}
              onChange={(e) => setEditAreaDescription(e.target.value)}
            />
            <div className="flex justify-end gap-2">
              <DialogClose asChild>
                <Button type="button" variant="outline">
                  Cancel
                </Button>
              </DialogClose>
              <Button type="submit" disabled={busy || !editAreaName.trim()}>
                Save changes
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog
        open={editingVision !== null}
        onOpenChange={(open) => !open && setEditingVision(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Life Vision</DialogTitle>
            <DialogDescription>Refine your personal direction statement.</DialogDescription>
          </DialogHeader>
          <form onSubmit={(e) => void handleSaveVision(e)} className="mt-4 flex flex-col gap-3">
            <Input
              aria-label="Edit vision title"
              value={editVisionTitle}
              onChange={(e) => setEditVisionTitle(e.target.value)}
              required
            />
            <Textarea
              aria-label="Edit vision content"
              value={editVisionContent}
              onChange={(e) => setEditVisionContent(e.target.value)}
              required
            />
            <div className="flex justify-end gap-2">
              <DialogClose asChild>
                <Button type="button" variant="outline">
                  Cancel
                </Button>
              </DialogClose>
              <Button type="submit" disabled={busy}>
                Save vision
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog
        open={deletingVision !== null}
        onOpenChange={(open) => !open && setDeletingVision(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Life Vision</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete "{deletingVision?.title}"? This cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <div className="mt-4 flex justify-end gap-2">
            <DialogClose asChild>
              <Button variant="outline">Cancel</Button>
            </DialogClose>
            <Button
              variant="destructive"
              disabled={busy}
              onClick={async () => {
                if (!deletingVision) {
                  return;
                }
                const ok = await deleteLifeVision(deletingVision.id);
                if (ok) {
                  setDeletingVision(null);
                }
              }}
            >
              Delete
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
