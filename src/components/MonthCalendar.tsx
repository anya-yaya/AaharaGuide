import { useMemo, useState } from 'react'
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/cn'
import type { DayTargets, LogEntry } from '@/lib/storage'
import type { Targets } from '@/lib/nutrition'
import {
  WEEKDAY_LABELS,
  dayTotals,
  evaluateDay,
  formatMonthLabel,
  monthGrid,
  parseDay,
} from '@/lib/history'

interface MonthCalendarProps {
  today: string
  days: Record<string, LogEntry[]>
  dayTargets: Record<string, DayTargets>
  fallbackTargets: Targets | null
  onSelectDay: (day: string) => void
}

type DayState = 'none' | 'logged' | 'goal'

export function MonthCalendar({ today, days, dayTargets, fallbackTargets, onSelectDay }: MonthCalendarProps) {
  const todayDate = parseDay(today)
  const [cursor, setCursor] = useState({ year: todayDate.getFullYear(), month: todayDate.getMonth() })

  const grid = useMemo(() => monthGrid(cursor.year, cursor.month), [cursor])
  const isCurrentMonth = cursor.year === todayDate.getFullYear() && cursor.month === todayDate.getMonth()

  function stateFor(day: string): DayState {
    const entries = days[day]
    if (!entries || entries.length === 0) return 'none'
    const targets = dayTargets[day] ?? fallbackTargets
    if (!targets) return 'logged'
    return evaluateDay(dayTotals(entries), targets).goalMet ? 'goal' : 'logged'
  }

  const monthDays = grid.flat().filter((d): d is string => Boolean(d))
  const loggedCount = monthDays.filter((d) => stateFor(d) !== 'none').length
  const goalCount = monthDays.filter((d) => stateFor(d) === 'goal').length

  function shiftMonth(delta: number) {
    setCursor((prev) => {
      const d = new Date(prev.year, prev.month + delta, 1)
      return { year: d.getFullYear(), month: d.getMonth() }
    })
  }

  return (
    <Card id="history">
      <CardHeader className="p-4 pb-2 sm:p-6 sm:pb-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex flex-col gap-1.5">
            <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
              <CalendarDays className="size-5 text-primary" />
              History
            </CardTitle>
            <CardDescription>Tap a day to see what you ate and whether it met both bands.</CardDescription>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            <Button
              variant="outline"
              size="icon"
              className="size-11"
              onClick={() => shiftMonth(-1)}
              aria-label="Previous month"
            >
              <ChevronLeft className="size-4" />
            </Button>
            <Button
              variant="outline"
              size="icon"
              className="size-11"
              onClick={() => shiftMonth(1)}
              disabled={isCurrentMonth}
              aria-label="Next month"
            >
              <ChevronRight className="size-4" />
            </Button>
          </div>
        </div>
        <p className="pt-1 text-sm font-semibold tabular-nums">{formatMonthLabel(cursor.year, cursor.month)}</p>
      </CardHeader>
      <CardContent className="p-4 pt-2 sm:p-6 sm:pt-2">
        <div className="grid grid-cols-7 gap-1">
          {WEEKDAY_LABELS.map((label, i) => (
            <div key={`${label}-${i}`} className="pb-1 text-center text-[11px] font-medium text-muted-foreground">
              {label}
            </div>
          ))}
          {grid.flat().map((day, i) => {
            if (!day) return <div key={`pad-${i}`} className="h-11" />
            const state = stateFor(day)
            const isToday = day === today
            const isFuture = day > today
            const dayNumber = parseDay(day).getDate()
            return (
              <button
                key={day}
                type="button"
                onClick={() => onSelectDay(day)}
                disabled={isFuture}
                aria-label={`${day}, ${state === 'goal' ? 'goal met' : state === 'logged' ? 'logged, goal not met' : 'nothing logged'}`}
                aria-current={isToday ? 'date' : undefined}
                className={cn(
                  'flex h-11 flex-col items-center justify-center gap-1 rounded-lg text-sm tabular-nums transition-colors',
                  isFuture && 'cursor-default text-muted-foreground/40',
                  !isFuture && state !== 'none' && 'hover:bg-muted',
                  state !== 'none' && !isFuture && 'font-semibold text-foreground',
                  state === 'none' && !isFuture && 'text-muted-foreground',
                  isToday && 'ring-2 ring-primary ring-offset-1 ring-offset-background',
                )}
              >
                <span className="leading-none">{dayNumber}</span>
                <span
                  className={cn(
                    'size-1.5 rounded-full',
                    state === 'goal' && 'bg-primary',
                    state === 'logged' && 'bg-muted-foreground/50',
                    state === 'none' && 'bg-transparent',
                  )}
                />
              </button>
            )
          })}
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-border pt-3 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-primary" /> Both bands met
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-muted-foreground/50" /> Logged, goal not met
          </span>
        </div>

        <p className="mt-2 text-xs text-muted-foreground tabular-nums">
          {loggedCount} {loggedCount === 1 ? 'day' : 'days'} logged · {goalCount}{' '}
          {goalCount === 1 ? 'goal day' : 'goal days'} this month
        </p>
      </CardContent>
    </Card>
  )
}
