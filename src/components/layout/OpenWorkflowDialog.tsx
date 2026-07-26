import { useEffect, useState } from 'react'
import { FolderOpen, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { useWorkflowStore } from '@/store/useWorkflowStore'
import {
  listSavedWorkflows,
  loadWorkflowFromStorage,
  deleteWorkflowFromStorage,
} from '@/lib/workflow-storage'

export function OpenWorkflowDialog({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (v: boolean) => void
}) {
  const [entries, setEntries] = useState<{ name: string; savedAt: string }[]>(
    [],
  )
  const importWorkflow = useWorkflowStore((s) => s.importWorkflow)
  const setWorkflowName = useWorkflowStore((s) => s.setWorkflowName)

  useEffect(() => {
    if (open) setEntries(listSavedWorkflows())
  }, [open])

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Open Workflow</DialogTitle>
          <DialogDescription>
            Load a workflow previously saved to this browser's local storage.
          </DialogDescription>
        </DialogHeader>
        <div className="max-h-72 space-y-1 overflow-y-auto">
          {entries.length === 0 && (
            <p className="py-6 text-center text-xs text-muted-foreground">
              No saved workflows yet.
            </p>
          )}
          {entries.map((entry) => (
            <div
              key={entry.name}
              className="flex items-center justify-between rounded-md border border-border px-3 py-2"
            >
              <button
                type="button"
                className="flex min-w-0 flex-1 items-center gap-2 text-left"
                onClick={() => {
                  const wf = loadWorkflowFromStorage(entry.name)
                  if (!wf) return
                  importWorkflow(wf)
                  setWorkflowName(entry.name)
                  toast.success(`Loaded "${entry.name}"`)
                  onOpenChange(false)
                }}
              >
                <FolderOpen className="size-4 shrink-0 text-muted-foreground" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm">{entry.name}</span>
                  <span className="block text-[10px] text-muted-foreground">
                    {new Date(entry.savedAt).toLocaleString()}
                  </span>
                </span>
              </button>
              <Button
                variant="ghost"
                size="icon"
                className="size-7 shrink-0 text-muted-foreground hover:text-destructive"
                onClick={() => {
                  deleteWorkflowFromStorage(entry.name)
                  setEntries(listSavedWorkflows())
                }}
              >
                <Trash2 className="size-3.5" />
              </Button>
            </div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  )
}
