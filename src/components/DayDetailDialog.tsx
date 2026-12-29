import { useEffect, useState } from 'react'
import { Check, Copy, Trash2, UtensilsCrossed } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { cn } from '@/lib/cn'
import { formatNumber, round1 } from '@/lib/nutrition'
import { dayTotals, evaluateDay, formatDayLabel } from '@/lib/history'
import type { DayTargets, LogEntry } from '@/lib/storage'

interface DayDetailDialogProps {
  day: string | null
  entries: LogEntry[]
  targets: DayTargets | null
  today: string
  todayEntryCount: number
  onClose: () => void
  onCopyToToday: (day: string) => void
  onDeleteDay: (day: string) => void
}

function formatQty(n: number): string {
  return Number.isInteger(n) ? String(n) : String(round1(n))
}

export function DayDetailDialog({
  day,
  entries,
  targets,
  today,
  todayEntryCount,
  onClose,
  onCopyToToday,
  onDeleteDay,
}: DayDetailDialogProps) {
  const [confirm, setConfirm] = useState<'copy' | 'delete' | null>(null)

  useEffect(() => {
    setConfirm(null)
  }, [day])

  if (!day) return null

  const isToday = day === today
  const totals = dayTotals(entries)
  const evaluation = targets ? evaluateDay(totals, targets) : null
  const hasEntries = entries.length > 0

  function copy() {
    if (!day) return
    if (todayEntryCount > 0 && confirm !== 'copy') {
      setConfirm('copy')
      return
    }
    onCopyToToday(day)
    onClose()
  }

  return (
    <Dialog open={day !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        role="dialog"
        aria-modal="true"
        aria-labelledby="day-detail-title"
        aria-describedby="day-detail-description"
        className="mx-4 max-h-[85vh] w-[calc(100%-2rem)] max-w-sm overflow-y-auto"
      >
        <DialogHeader>
          <DialogTitle id="day-detail-title">{formatDayLabel(day)}</DialogTitle>
          <DialogDescription id="day-detail-description">
            {isToday ? 'Today' : hasEntries ? `${entries.length} ${entries.length === 1 ? 'entry' : 'entries'}` : 'Nothing logged on this day'}
            {targets?.goal ? ` · ${targets.goal === 'loss' ? 'Weight Loss' : 'Weight Gain'}` : ''}
            {targets?.weightKg ? ` · ${targets.weightKg} kg` : ''}
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-3">
          {targets && hasEntries && (
            <div className="grid grid-cols-1 gap-2 text-sm sm:grid-cols-2">
              <div className="rounded-lg bg-muted/50 p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-muted-foreground">Calories</span>
                  {evaluation?.kcalMet ? (
                    <Badge className="gap-1 bg-primary/15 text-primary hover:bg-primary/15">
                      <Check className="size-3" /> In band
                    </Badge>
                  ) : (
                    <Badge variant="secondary">Not met</Badge>
                  )}
                </div>
                <div className="mt-1 font-semibold tabular-nums">{formatNumber(totals.kcal)} kcal</div>
                <div className="text-xs text-muted-foreground tabular-nums">
                  band {formatNumber(targets.calorieBandLow)}–{formatNumber(targets.calorieBandHigh)}
                </div>
              </div>
              <div className="rounded-lg bg-muted/50 p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-muted-foreground">Protein</span>
                  {evaluation?.proteinMet ? (
                    <Badge className="gap-1 bg-primary/15 text-primary hover:bg-primary/15">
                      <Check className="size-3" /> In band
                    </Badge>
                  ) : (
                    <Badge variant="secondary">Not met</Badge>
                  )}
                </div>
                <div className="mt-1 font-semibold tabular-nums">{round1(totals.protein)} g</div>
                <div className="text-xs text-muted-foreground tabular-nums">
                  band {formatNumber(targets.proteinMin)}–{formatNumber(targets.proteinMax)} g
                </div>
              </div>
            </div>
          )}

          {hasEntries ? (
            <ul className="flex flex-col divide-y divide-border rounded-lg border border-border">
              {entries.map((entry) => (
                <li key={entry.id} className="flex items-center gap-2 px-3 py-2">
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-medium leading-snug break-words">{entry.name}</div>
                    <div className="text-xs text-muted-foreground">
                      {entry.serving} × {formatQty(entry.quantity)}
                    </div>
                  </div>
                  <div className="shrink-0 text-right text-xs tabular-nums">
                    <div className="text-sm font-semibold">{formatNumber(entry.kcal)} kcal</div>
                    <div className="text-muted-foreground">{round1(entry.protein)} g</div>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed border-border px-4 py-6 text-center">
              <UtensilsCrossed className="size-6 text-muted-foreground/60" />
              <p className="text-xs text-muted-foreground">Nothing was logged on this day.</p>
            </div>
          )}

          {confirm === 'copy' && (
            <p className="rounded-lg bg-primary/10 px-3 py-2 text-xs text-primary">
              Today already has {todayEntryCount} {todayEntryCount === 1 ? 'entry' : 'entries'}. Copy these{' '}
              {entries.length} on top of them?
            </p>
          )}
          {confirm === 'delete' && (
            <p className="rounded-lg bg-destructive/10 px-3 py-2 text-xs text-destructive">
              Delete all {entries.length} {entries.length === 1 ? 'entry' : 'entries'} from this day? This cannot be
              undone.
            </p>
          )}
        </div>

        <DialogFooter className="flex flex-col gap-2 sm:flex-row sm:justify-end">
          {confirm === 'copy' ? (
            <>
              <Button variant="outline" className="w-full sm:w-auto" onClick={() => setConfirm(null)}>
                Cancel
              </Button>
              <Button className="w-full sm:w-auto" onClick={copy}>
                Copy anyway
              </Button>
            </>
          ) : confirm === 'delete' ? (
            <>
              <Button variant="outline" className="w-full sm:w-auto" autoFocus onClick={() => setConfirm(null)}>
                Keep it
              </Button>
              <Button
                variant="destructive"
                className="w-full sm:w-auto"
                onClick={() => {
                  onDeleteDay(day)
                  onClose()
                }}
              >
                Delete day
              </Button>
            </>
          ) : (
            <>
              {!isToday && (
                <Button variant="outline" className="w-full sm:w-auto" disabled={!hasEntries} onClick={copy}>
                  <Copy className="size-3.5" /> Copy to today
                </Button>
              )}
              <Button
                variant="ghost"
                className={cn('w-full text-destructive hover:text-destructive sm:w-auto')}
                disabled={!hasEntries}
                onClick={() => setConfirm('delete')}
              >
                <Trash2 className="size-3.5" /> Delete this day
              </Button>
              <Button variant="secondary" className="w-full sm:w-auto" onClick={onClose}>
                Close
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
