export type Gender = 'male' | 'female'
export type Goal = 'loss' | 'gain'
export type ActivityLevel = 'sedentary' | 'light' | 'moderate' | 'active' | 'extra'
export type DietFilter = 'all' | 'veg'

export interface Profile {
  gender: Gender
  age: number
  heightCm: number
  weightKg: number
  goal: Goal
  /** Missing on profiles saved before the activity question existed. */
  activityLevel?: ActivityLevel | null
  /** Missing on profiles saved before the veg filter existed. */
  dietPreference?: DietFilter | null
}

export function isDietFilter(value: unknown): value is DietFilter {
  return value === 'all' || value === 'veg'
}

export interface ActivityOption {
  key: ActivityLevel
  label: string
  hint: string
  factor: number
}

export const ACTIVITY_LEVELS: ActivityOption[] = [
  { key: 'sedentary', label: 'Sedentary', hint: 'Mostly sitting — desk job, little or no exercise', factor: 1.2 },
  { key: 'light', label: 'Light', hint: 'Light exercise 1–3 days a week', factor: 1.375 },
  { key: 'moderate', label: 'Moderate', hint: 'Exercise 3–5 days a week', factor: 1.55 },
  { key: 'active', label: 'Active', hint: 'Hard exercise 6–7 days a week', factor: 1.725 },
  { key: 'extra', label: 'Very active', hint: 'Twice-a-day training, or a physical job', factor: 1.9 },
]

export const DEFAULT_ACTIVITY_LEVEL: ActivityLevel = 'light'

export interface Targets {
  bmr: number
  maintenance: number
  calorieTarget: number
  /** Lower end of the recommended calorie band (kcal). */
  calorieBandLow: number
  /** Upper end of the recommended calorie band (kcal). */
  calorieBandHigh: number
  proteinTarget: number
  proteinMin: number
  proteinMax: number
}

export const CALORIE_DELTA_TARGET = 400
export const CALORIE_DELTA_MIN = 300
export const CALORIE_DELTA_MAX = 500

export const GOAL_LABEL: Record<Goal, string> = {
  loss: 'Weight Loss',
  gain: 'Weight Gain',
}

export const GENDER_LABEL: Record<Gender, string> = {
  male: 'Male',
  female: 'Female',
}

export function isActivityLevel(value: unknown): value is ActivityLevel {
  return ACTIVITY_LEVELS.some((level) => level.key === value)
}

/** The level the user picked, or the old light-activity default until they answer. */
export function activityOption(level: ActivityLevel | null | undefined): ActivityOption {
  return ACTIVITY_LEVELS.find((l) => l.key === level) ?? ACTIVITY_LEVELS[1]
}

export function activityFactorOf(profile: Profile): number {
  return activityOption(profile.activityLevel).factor
}

export function needsActivity(profile: Profile | null): boolean {
  return Boolean(profile) && !isActivityLevel(profile?.activityLevel)
}

export function computeTargets(profile: Profile): Targets {
  const { gender, age, heightCm, weightKg, goal } = profile
  const base = 10 * weightKg + 6.25 * heightCm - 5 * age
  const bmrRaw = gender === 'male' ? base + 5 : base - 161
  const maintenanceRaw = bmrRaw * activityFactorOf(profile)
  const sign = goal === 'loss' ? -1 : 1
  const calorieTargetRaw = maintenanceRaw + sign * CALORIE_DELTA_TARGET
  const bandA = maintenanceRaw + sign * CALORIE_DELTA_MIN
  const bandB = maintenanceRaw + sign * CALORIE_DELTA_MAX

  return {
    bmr: Math.round(bmrRaw),
    maintenance: Math.round(maintenanceRaw),
    calorieTarget: Math.round(calorieTargetRaw),
    calorieBandLow: Math.round(Math.min(bandA, bandB)),
    calorieBandHigh: Math.round(Math.max(bandA, bandB)),
    proteinTarget: Math.round(1.5 * weightKg),
    proteinMin: Math.round(1 * weightKg),
    proteinMax: Math.round(2 * weightKg),
  }
}

export function isValidProfile(value: unknown): value is Profile {
  if (!value || typeof value !== 'object') return false
  const p = value as Record<string, unknown>
  const num = (v: unknown, lo: number, hi: number) =>
    typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi
  return (
    (p.gender === 'male' || p.gender === 'female') &&
    (p.goal === 'loss' || p.goal === 'gain') &&
    num(p.age, 10, 100) &&
    num(p.heightCm, 100, 250) &&
    num(p.weightKg, 25, 300) &&
    (p.activityLevel === undefined || p.activityLevel === null || isActivityLevel(p.activityLevel)) &&
    (p.dietPreference === undefined || p.dietPreference === null || isDietFilter(p.dietPreference))
  )
}

export function round1(n: number): number {
  return Math.round(n * 10) / 10
}

export function formatNumber(n: number): string {
  return Math.round(n).toLocaleString('en-IN')
}

/** Local calendar date as YYYY-MM-DD (not UTC, so the day rolls over at local midnight). */
export function dateKey(d: Date = new Date()): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}
