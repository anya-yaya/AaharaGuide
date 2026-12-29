import { useEffect, useMemo, useState } from 'react'
import { Scale, Trash2, TrendingDown, TrendingUp } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { cn } from '@/lib/cn'
import { formatDayShort, parseDay } from '@/lib/history'
import { round1 } from '@/lib/nutrition'

interface WeightCardProps {
  today: string
  weights: Record<string, number>
  profileWeightKg: number | null
  onSave: (day: string, kg: number) => void
  onRemove: (day: string) => void
  onUseAsProfile: (kg: number) => void
}

function Sparkline({ points }: { points: { day: string; kg: number }[] }) {
  if (points.length === 0) return null
  const W = 200
  const H = 48
  const PAD = 6
  const values = points.map((p) => p.kg)
  const min = Math.min(...values)
  const max = Math.max(...values)
  const span = max - min || 1
  const coords = points.map((p, i) => {
    const x = points.length === 1 ? W / 2 : PAD + (i / (points.length - 1)) * (W - PAD * 2)
    const y = PAD + (1 - (p.kg - min) / span) * (H - PAD * 2)
    return [x, y] as const
  })

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="h-12 w-full text-primary"
      role="img"
      aria-label={`Weight trend across ${points.length} ${points.length === 1 ? 'entry' : 'entries'}`}
    >
      {points.length > 1 && (
        <polyline
          points={coords.map(([x, y]) => `${x},${y}`).join(' ')}
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
      )}
      {coords.map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={i === coords.length - 1 ? 3 : 1.8} fill="currentColor" />
      ))}
    </svg>
  )
}

export function WeightCard({ today, weights, profileWeightKg, onSave, onRemove, onUseAsProfile }: WeightCardProps) {
  const [draft, setDraft] = useState('')

  const entries = useMemo(
    () =>
      Object.entries(weights)
        .map(([day, kg]) => ({ day, kg }))
        .sort((a, b) => a.day.localeCompare(b.day)),
    [weights],
  )

  useEffect(() => {
    setDraft(weights[today] !== undefined ? String(weights[today]) : '')
  }, [weights, today])

  const latest = entries[entries.length - 1]
  const first = entries[0]
  const change = latest && first ? round1(latest.kg - first.kg) : 0
  const draftKg = Number(draft)
  const validDraft = draft.trim() !== '' && Number.isFinite(draftKg) && draftKg >= 25 && draftKg <= 300
  const recent = [...entries].reverse().slice(0, 3)
  const trendPoints = entries.slice(-30)

  function save() {
    if (!validDraft) return
    onSave(today, round1(draftKg))
  }

  return (
    <Card>
      <CardHeader className="p-4 pb-2 sm:p-6 sm:pb-3">
        <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
          <Scale className="size-5 text-primary" />
          Weight
        </CardTitle>
        <CardDescription>Log your weight to see the trend over time.</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4 p-4 pt-2 sm:p-6 sm:pt-2">
        {latest ? (
          <div className="flex flex-col gap-2">
            <div className="flex items-end justify-between gap-3">
              <div>
                <div className="text-2xl font-bold leading-none tabular-nums">
                  {round1(latest.kg)}
                  <span className="ml-1 text-sm font-medium text-muted-foreground">kg</span>
                </div>
                <div className="mt-1 text-xs text-muted-foreground">Latest · {formatDayShort(latest.day)}</div>
              </div>
              {entries.length > 1 && (
                <div
                  className={cn(
                    'flex items-center gap-1 text-xs font-semibold tabular-nums',
                    change < 0 ? 'text-primary' : change > 0 ? 'text-muted-foreground' : 'text-muted-foreground',
                  )}
                >
                  {change < 0 ? (
                    <TrendingDown className="size-3.5" />
                  ) : change > 0 ? (
                    <TrendingUp className="size-3.5" />
                  ) : null}
                  {change > 0 ? '+' : ''}
                  {change} kg since {formatDayShort(first.day)}
                </div>
              )}
            </div>
            <Sparkline points={trendPoints} />
          </div>
        ) : (
          <p className="rounded-lg border border-dashed border-border px-4 py-4 text-center text-xs text-muted-foreground">
            No weight logged yet — add today&apos;s to start the trend.
          </p>
        )}

        <div className="flex flex-col gap-2">
          <Label htmlFor="weight-today">Today&apos;s weight (kg)</Label>
          <div className="flex items-center gap-2">
            <Input
              id="weight-today"
              type="number"
              inputMode="decimal"
              step="0.1"
              min={25}
              max={300}
              placeholder="e.g. 72.5"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              className="tabular-nums"
            />
            <Button type="button" className="shrink-0" disabled={!validDraft} onClick={save}>
              Save
            </Button>
          </div>
          {draft.trim() !== '' && !validDraft && (
            <p className="text-xs text-destructive">Enter a weight between 25 and 300 kg.</p>
          )}
          {latest && profileWeightKg !== null && Math.abs(latest.kg - profileWeightKg) >= 0.05 && (
            <button
              type="button"
              className="-mx-1 inline-flex min-h-11 items-center self-start px-1 text-xs font-medium text-primary underline-offset-4 hover:underline"
              onClick={() => onUseAsProfile(round1(latest.kg))}
            >
              Use {round1(latest.kg)} kg as my profile weight
            </button>
          )}
        </div>

        {recent.length > 0 && (
          <ul className="flex flex-col divide-y divide-border border-t border-border pt-1 text-sm">
            {recent.map((entry) => (
              <li key={entry.day} className="flex items-center justify-between gap-2 py-2">
                <span className="text-xs text-muted-foreground">
                  {parseDay(entry.day).toLocaleDateString('en-IN', {
                    weekday: 'short',
                    day: 'numeric',
                    month: 'short',
                  })}
                </span>
                <span className="flex items-center gap-1">
                  <span className="font-medium tabular-nums">{round1(entry.kg)} kg</span>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="-mr-2 h-11 w-11 text-muted-foreground hover:text-destructive"
                    aria-label={`Delete weight for ${entry.day}`}
                    onClick={() => onRemove(entry.day)}
                  >
                    <Trash2 className="size-3.5" />
                  </Button>
                </span>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}
