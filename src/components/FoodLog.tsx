import { useState } from 'react'
import { Copy, ListChecks, RotateCcw, Trash2, UtensilsCrossed } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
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
import type { LogEntry } from '@/lib/storage'
import { formatNumber, round1 } from '@/lib/nutrition'

interface FoodLogProps {
  entries: LogEntry[]
  onDelete: (id: string) => void
  onReset: () => void
  yesterdayCount: number
  onCopyYesterday: () => void
}

function formatQty(n: number): string {
  return Number.isInteger(n) ? String(n) : String(round1(n))
}

function addedTime(entry: LogEntry, withSeconds = false): string {
  const t = Number(entry.addedAt)
  if (!Number.isFinite(t) || t <= 0) return ''
  return new Date(t).toLocaleTimeString('en-IN', {
    hour: 'numeric',
    minute: '2-digit',
    ...(withSeconds ? { second: '2-digit' } : {}),
  })
}

export function FoodLog({ entries, onDelete, onReset, yesterdayCount, onCopyYesterday }: FoodLogProps) {
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [copyConfirmOpen, setCopyConfirmOpen] = useState(false)

  const totalKcal = Math.round(entries.reduce((sum, e) => sum + e.kcal, 0))
  const totalProtein = round1(entries.reduce((sum, e) => sum + e.protein, 0))

  function handleCopyYesterday() {
    if (yesterdayCount === 0) return
    if (entries.length > 0) {
      setCopyConfirmOpen(true)
      return
    }
    onCopyYesterday()
  }

  return (
    <Card>
      <CardHeader className="p-4 pb-2 sm:p-6 sm:pb-3">
        <div className="flex flex-col gap-3">
          <div className="flex flex-col gap-1.5">
            <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
              <ListChecks className="size-5 text-primary" />
              Today&apos;s log
              {entries.length > 0 && (
                <Badge variant="secondary" className="tabular-nums">
                  {entries.length} {entries.length === 1 ? 'item' : 'items'}
                </Badge>
              )}
            </CardTitle>
            <CardDescription>Your entries for today — a new day starts with an empty log.</CardDescription>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" disabled={yesterdayCount === 0} onClick={handleCopyYesterday}>
              <Copy className="size-3.5" />
              Copy yesterday
            </Button>
            <Button variant="outline" size="sm" disabled={entries.length === 0} onClick={() => setConfirmOpen(true)}>
              <RotateCcw className="size-3.5" />
              Reset
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent className="p-4 pt-2 sm:p-6 sm:pt-2">
        {entries.length === 0 ? (
          <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed border-border px-4 py-8 text-center">
            <UtensilsCrossed className="size-8 text-muted-foreground/60" />
            <p className="text-sm font-medium">Nothing logged yet</p>
            <p className="max-w-xs text-xs text-muted-foreground">
              Pick a dish above and add it — your calories and protein for today will show up here.
            </p>
          </div>
        ) : (
          <div className="flex flex-col">
            <ul className="flex flex-col divide-y divide-border">
              {entries.map((entry) => {
                const timeLabel = addedTime(entry)
                const preciseTime = addedTime(entry, true)
                const deleteLabel =
                  `Delete ${entry.name}, ${formatQty(entry.quantity)} × ${entry.serving}` +
                  (preciseTime ? `, added ${preciseTime}` : '')
                return (
                  <li key={entry.id} className="flex items-center gap-2 py-3 first:pt-0">
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-medium leading-snug break-words">{entry.name}</div>
                      <div className="text-xs text-muted-foreground">
                        {entry.serving} × {formatQty(entry.quantity)}
                        {timeLabel && <span className="whitespace-nowrap"> · {timeLabel}</span>}
                      </div>
                    </div>
                    <div className="shrink-0 text-right text-xs tabular-nums">
                      <div className="text-sm font-semibold">{formatNumber(entry.kcal)} kcal</div>
                      <div className="text-muted-foreground">{round1(entry.protein)} g protein</div>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="-mr-2 h-11 w-11 shrink-0 text-muted-foreground hover:text-destructive"
                      aria-label={deleteLabel}
                      onClick={() => onDelete(entry.id)}
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </li>
                )
              })}
            </ul>
            <div className="mt-1 flex flex-wrap items-baseline justify-between gap-2 border-t border-border pt-3 text-sm">
              <span className="text-muted-foreground">Logged total</span>
              <span className="font-semibold tabular-nums">
                {formatNumber(totalKcal)} kcal · {round1(totalProtein)} g protein
              </span>
            </div>
          </div>
        )}
      </CardContent>

      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent
          role="dialog"
          aria-modal="true"
          aria-labelledby="reset-log-title"
          aria-describedby="reset-log-description"
          className="mx-4 w-[calc(100%-2rem)] max-w-sm"
        >
          <DialogHeader>
            <DialogTitle id="reset-log-title">Reset today&apos;s log?</DialogTitle>
            <DialogDescription id="reset-log-description">
              This removes all {entries.length} {entries.length === 1 ? 'entry' : 'entries'} logged today. Your
              profile and targets stay as they are.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="flex flex-col gap-2 sm:flex-row sm:justify-end">
            <Button variant="outline" autoFocus onClick={() => setConfirmOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                onReset()
                setConfirmOpen(false)
              }}
            >
              Clear log
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={copyConfirmOpen} onOpenChange={setCopyConfirmOpen}>
        <DialogContent
          role="dialog"
          aria-modal="true"
          aria-labelledby="copy-yesterday-title"
          aria-describedby="copy-yesterday-description"
          className="mx-4 w-[calc(100%-2rem)] max-w-sm"
        >
          <DialogHeader>
            <DialogTitle id="copy-yesterday-title">Copy yesterday&apos;s log?</DialogTitle>
            <DialogDescription id="copy-yesterday-description">
              Today already has {entries.length} {entries.length === 1 ? 'entry' : 'entries'}. Yesterday&apos;s{' '}
              {yesterdayCount} {yesterdayCount === 1 ? 'entry' : 'entries'} will be added on top of them.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="flex flex-col gap-2 sm:flex-row sm:justify-end">
            <Button variant="outline" autoFocus onClick={() => setCopyConfirmOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={() => {
                onCopyYesterday()
                setCopyConfirmOpen(false)
              }}
            >
              Copy anyway
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  )
}
