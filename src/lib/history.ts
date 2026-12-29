import { dateKey } from '@/lib/nutrition'
import type { DayTargets, LogEntry } from '@/lib/storage'

export interface DayTotals {
  kcal: number
  protein: number
}

export interface DayEvaluation {
  kcalMet: boolean
  proteinMet: boolean
  goalMet: boolean
}

/** A goal day needs both bands — calories inside the calorie band AND protein inside the protein band. */
export const GOAL_RULE = 'both' as const

export function dayTotals(entries: LogEntry[]): DayTotals {
  const kcal = Math.round(entries.reduce((sum, e) => sum + e.kcal, 0))
  const protein = Math.round(entries.reduce((sum, e) => sum + e.protein, 0) * 10) / 10
  return { kcal, protein }
}

export function evaluateDay(totals: DayTotals, targets: DayTargets): DayEvaluation {
  const kcalMet = totals.kcal >= targets.calorieBandLow && totals.kcal <= targets.calorieBandHigh
  const proteinMet = totals.protein >= targets.proteinMin && totals.protein <= targets.proteinMax
  return { kcalMet, proteinMet, goalMet: kcalMet && proteinMet }
}

export function parseDay(day: string): Date {
  const [y, m, d] = day.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function addDays(day: string, delta: number): string {
  const d = parseDay(day)
  d.setDate(d.getDate() + delta)
  return dateKey(d)
}

export function lastNDays(today: string, n: number): string[] {
  const out: string[] = []
  for (let i = n - 1; i >= 0; i -= 1) out.push(addDays(today, -i))
  return out
}

/**
 * Counts consecutive goal days ending today (or yesterday when today isn't met yet —
 * a day still in progress never breaks the streak). Stops at the first day with no
 * log or a day that missed a band.
 */
export function computeStreak(metByDay: Record<string, boolean>, today: string): number {
  let cursor = metByDay[today] ? today : addDays(today, -1)
  let streak = 0
  while (metByDay[cursor]) {
    streak += 1
    cursor = addDays(cursor, -1)
  }
  return streak
}

/** Weeks (Monday-first) of day keys for a month; `null` fills the padding cells. */
export function monthGrid(year: number, month: number): (string | null)[][] {
  const first = new Date(year, month, 1)
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const offset = (first.getDay() + 6) % 7 // Monday = 0
  const cells: (string | null)[] = []
  for (let i = 0; i < offset; i += 1) cells.push(null)
  for (let d = 1; d <= daysInMonth; d += 1) cells.push(dateKey(new Date(year, month, d)))
  while (cells.length % 7 !== 0) cells.push(null)
  const weeks: (string | null)[][] = []
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7))
  return weeks
}

export function formatDayLabel(day: string): string {
  return parseDay(day).toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

export function formatDayShort(day: string): string {
  return parseDay(day).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
}

export function formatMonthLabel(year: number, month: number): string {
  return new Date(year, month, 1).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })
}

export const WEEKDAY_LABELS = ['M', 'T', 'W', 'T', 'F', 'S', 'S']
