import { matchesDiet, type Food } from './foods'
import type { DietFilter, Targets } from './nutrition'

export type SuggestionWhy = 'protein' | 'calories' | 'both'

export interface Suggestion {
  food: Food
  quantity: number
  kcal: number
  protein: number
  why: SuggestionWhy
}

export interface GapInfo {
  kcalGap: number
  proteinGap: number
  why: SuggestionWhy | null
}

export interface SuggestionInput {
  consumedKcal: number
  consumedProtein: number
  targets: Targets
  foods: Food[]
  diet?: DietFilter
  limit?: number
}

const MAX_SERVINGS = 3
/** A little room over the band's top edge so a boiled egg stays suggestable when calories are full. */
const MIN_KCAL_CAP = 100
/** A "both short" suggestion has to make a real dent in the protein gap. */
const MIN_PROTEIN_COVERAGE = 0.2

export function gapInfo(consumedKcal: number, consumedProtein: number, targets: Targets): GapInfo {
  const kcalGap = Math.max(0, targets.calorieBandLow - consumedKcal)
  const proteinGap = Math.max(0, targets.proteinMin - consumedProtein)
  let why: SuggestionWhy | null = null
  if (kcalGap > 0 && proteinGap > 0) why = 'both'
  else if (proteinGap > 0) why = 'protein'
  else if (kcalGap > 0) why = 'calories'
  return { kcalGap, proteinGap, why }
}

function toHalf(n: number): number {
  return Math.round(n * 2) / 2
}

function clamp(n: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, n))
}

export function suggestFoods(input: SuggestionInput): Suggestion[] {
  const { consumedKcal, consumedProtein, targets, foods, diet = 'all', limit = 3 } = input
  const { kcalGap, proteinGap, why } = gapInfo(consumedKcal, consumedProtein, targets)
  if (!why) return []

  const headroom = Math.max(0, targets.calorieBandHigh - consumedKcal)
  const kcalCap = Math.max(headroom, MIN_KCAL_CAP)

  const scored: { suggestion: Suggestion; score: number }[] = []

  for (const food of foods) {
    if (!matchesDiet(food, diet)) continue
    if (food.kcal <= 0 && food.protein <= 0) continue

    const maxByKcal = Math.floor((kcalCap / food.kcal) * 2) / 2
    const maxQty = Math.min(MAX_SERVINGS, food.kcal > 0 ? maxByKcal : MAX_SERVINGS)
    if (maxQty < 0.5) continue

    let wanted: number
    if (why === 'protein') {
      wanted = food.protein > 0 ? proteinGap / food.protein : maxQty
    } else if (why === 'calories') {
      wanted = kcalGap / food.kcal
    } else {
      const byKcal = food.kcal > 0 ? kcalGap / food.kcal : maxQty
      const byProtein = food.protein > 0 ? proteinGap / food.protein : maxQty
      wanted = Math.min(byKcal, byProtein)
    }

    let quantity = clamp(toHalf(wanted), 0.5, maxQty)
    while (quantity * food.kcal > kcalCap && quantity > 0.5) quantity -= 0.5
    if (quantity * food.kcal > kcalCap) continue

    const kcal = Math.round(quantity * food.kcal)
    const protein = Math.round(quantity * food.protein * 10) / 10
    if (kcal <= 0 && protein <= 0) continue

    const proteinCoverage = proteinGap > 0 ? Math.min(1, protein / proteinGap) : 0
    const kcalCoverage = kcalGap > 0 ? Math.min(1, kcal / kcalGap) : 0
    const density = protein / Math.max(kcal, 25)

    if (why === 'both' && proteinCoverage < MIN_PROTEIN_COVERAGE) continue

    let score: number
    if (why === 'protein') {
      score = proteinCoverage + density * 4
    } else if (why === 'calories') {
      const closeness = 1 - Math.min(1, Math.abs(kcal - kcalGap) / Math.max(kcalGap, 1))
      score = kcalCoverage + closeness * 0.3
    } else {
      score = proteinCoverage * 0.7 + kcalCoverage * 0.3 + density * 2
    }

    scored.push({ suggestion: { food, quantity, kcal, protein, why }, score })
  }

  scored.sort((a, b) => b.score - a.score || a.suggestion.food.name.localeCompare(b.suggestion.food.name))
  return scored.slice(0, limit).map((s) => s.suggestion)
}
