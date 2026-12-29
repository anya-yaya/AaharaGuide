import { useCallback, useEffect, useRef, useState } from 'react'
import { dateKey, isValidProfile, type Goal, type Profile, type Targets } from '@/lib/nutrition'
import type { Food } from '@/lib/foods'
import { api, ApiError } from '@/lib/api'
import { signOut } from '@/lib/auth'

export interface LogEntry {
  id: string
  foodId: string
  name: string
  serving: string
  quantity: number
  kcal: number
  protein: number
  addedAt: number
}

export interface Celebrated {
  kcal: boolean
  protein: boolean
}

/** Targets captured for a day the first time food is logged on it. */
export interface DayTargets extends Targets {
  goal?: Goal
  weightKg?: number
}

export interface ThaliState {
  profile: Profile | null
  days: Record<string, LogEntry[]>
  dayTargets: Record<string, DayTargets>
  weights: Record<string, number>
  customFoods: Food[]
  celebrated: Record<string, Celebrated>
}

export const PROFILE_KEY = 'thali-macro:profile'
export const LOG_KEY_PREFIX = 'thali-macro:log:'
export const CUSTOM_FOODS_KEY = 'thali-macro:custom-foods'
export const CELEBRATED_KEY_PREFIX = 'thali-macro:celebrated:'
export const WEIGHTS_KEY = 'thali-macro:weights'
export const TARGETS_KEY_PREFIX = 'thali-macro:targets:'
export const BACKUP_KEY = 'thali-macro:pre-signin-backup'

const DAY_RE = /^\d{4}-\d{2}-\d{2}$/

function readJson<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return null
    return JSON.parse(raw) as T
  } catch {
    return null
  }
}

function writeJson(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // storage full or blocked — keep the in-memory state working
  }
}

function removeKey(key: string) {
  try {
    localStorage.removeItem(key)
  } catch {
    // ignore
  }
}

function keysWithPrefix(prefix: string): string[] {
  const out: string[] = []
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i)
      if (key && key.startsWith(prefix)) out.push(key.slice(prefix.length))
    }
  } catch {
    // ignore
  }
  return out
}

// ---------------------------------------------------------------------------
// Validators
// ---------------------------------------------------------------------------

function isFood(value: unknown): value is Food {
  if (!value || typeof value !== 'object') return false
  const f = value as Record<string, unknown>
  return (
    typeof f.id === 'string' &&
    typeof f.name === 'string' &&
    typeof f.serving === 'string' &&
    typeof f.kcal === 'number' &&
    Number.isFinite(f.kcal) &&
    typeof f.protein === 'number' &&
    Number.isFinite(f.protein)
  )
}

function isLogEntry(value: unknown): value is LogEntry {
  if (!value || typeof value !== 'object') return false
  const e = value as Record<string, unknown>
  return (
    typeof e.id === 'string' &&
    typeof e.foodId === 'string' &&
    typeof e.name === 'string' &&
    typeof e.serving === 'string' &&
    typeof e.quantity === 'number' &&
    typeof e.kcal === 'number' &&
    typeof e.protein === 'number'
  )
}

function isDayTargets(value: unknown): value is DayTargets {
  if (!value || typeof value !== 'object') return false
  const t = value as Record<string, unknown>
  return (
    typeof t.calorieBandLow === 'number' &&
    typeof t.calorieBandHigh === 'number' &&
    typeof t.proteinMin === 'number' &&
    typeof t.proteinMax === 'number'
  )
}

function cleanWeights(raw: unknown): Record<string, number> {
  const out: Record<string, number> = {}
  if (!raw || typeof raw !== 'object') return out
  for (const [day, kg] of Object.entries(raw as Record<string, unknown>)) {
    if (DAY_RE.test(day) && typeof kg === 'number' && Number.isFinite(kg) && kg >= 25 && kg <= 300) out[day] = kg
  }
  return out
}

function cleanCelebrated(raw: unknown): Record<string, Celebrated> {
  const out: Record<string, Celebrated> = {}
  if (!raw || typeof raw !== 'object') return out
  for (const [day, value] of Object.entries(raw as Record<string, unknown>)) {
    if (!DAY_RE.test(day) || !value || typeof value !== 'object') continue
    const c = value as Record<string, unknown>
    out[day] = { kcal: c.kcal === true, protein: c.protein === true }
  }
  return out
}

// ---------------------------------------------------------------------------
// Local cache (localStorage)
// ---------------------------------------------------------------------------

export function loadProfile(): Profile | null {
  const raw = readJson<unknown>(PROFILE_KEY)
  return isValidProfile(raw) ? raw : null
}

export function loadCustomFoods(): Food[] {
  const raw = readJson<unknown>(CUSTOM_FOODS_KEY)
  return Array.isArray(raw) ? raw.filter(isFood) : []
}

export function loadLog(day: string): LogEntry[] {
  const raw = readJson<unknown>(`${LOG_KEY_PREFIX}${day}`)
  return Array.isArray(raw) ? raw.filter(isLogEntry) : []
}

export function loadCelebrated(day: string): Celebrated {
  const raw = readJson<unknown>(`${CELEBRATED_KEY_PREFIX}${day}`)
  if (!raw || typeof raw !== 'object') return { kcal: false, protein: false }
  const c = raw as Record<string, unknown>
  return { kcal: c.kcal === true, protein: c.protein === true }
}

export function listLogDays(): string[] {
  return keysWithPrefix(LOG_KEY_PREFIX)
    .filter((day) => DAY_RE.test(day))
    .sort()
}

export function emptyState(): ThaliState {
  return { profile: null, days: {}, dayTargets: {}, weights: {}, customFoods: [], celebrated: {} }
}

export function loadLocalSnapshot(): ThaliState {
  const days: Record<string, LogEntry[]> = {}
  for (const day of listLogDays()) {
    const entries = loadLog(day)
    if (entries.length > 0) days[day] = entries
  }

  const dayTargets: Record<string, DayTargets> = {}
  for (const day of keysWithPrefix(TARGETS_KEY_PREFIX)) {
    if (!DAY_RE.test(day)) continue
    const t = readJson<unknown>(`${TARGETS_KEY_PREFIX}${day}`)
    if (isDayTargets(t)) dayTargets[day] = t
  }

  const celebrated: Record<string, Celebrated> = {}
  for (const day of keysWithPrefix(CELEBRATED_KEY_PREFIX)) {
    if (!DAY_RE.test(day)) continue
    celebrated[day] = loadCelebrated(day)
  }

  return {
    profile: loadProfile(),
    days,
    dayTargets,
    weights: cleanWeights(readJson<unknown>(WEIGHTS_KEY)),
    customFoods: loadCustomFoods(),
    celebrated,
  }
}

export function writeLocalSnapshot(state: ThaliState) {
  if (state.profile) writeJson(PROFILE_KEY, state.profile)
  else removeKey(PROFILE_KEY)

  for (const day of listLogDays()) {
    const entries = state.days[day]
    if (!entries || entries.length === 0) removeKey(`${LOG_KEY_PREFIX}${day}`)
  }
  for (const [day, entries] of Object.entries(state.days)) {
    if (entries.length > 0) writeJson(`${LOG_KEY_PREFIX}${day}`, entries)
  }

  for (const day of keysWithPrefix(TARGETS_KEY_PREFIX)) {
    if (!state.dayTargets[day]) removeKey(`${TARGETS_KEY_PREFIX}${day}`)
  }
  for (const [day, targets] of Object.entries(state.dayTargets)) {
    writeJson(`${TARGETS_KEY_PREFIX}${day}`, targets)
  }

  writeJson(WEIGHTS_KEY, state.weights)
  writeJson(CUSTOM_FOODS_KEY, state.customFoods)

  for (const day of keysWithPrefix(CELEBRATED_KEY_PREFIX)) {
    if (!state.celebrated[day]) removeKey(`${CELEBRATED_KEY_PREFIX}${day}`)
  }
  for (const [day, c] of Object.entries(state.celebrated)) {
    writeJson(`${CELEBRATED_KEY_PREFIX}${day}`, c)
  }
}

/** Wipes the signed-in user's cached data, keeping any pre-sign-in backup. */
export function clearLiveLocalData() {
  const keys: string[] = []
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i)
      if (key && key.startsWith('thali-macro:') && key !== BACKUP_KEY) keys.push(key)
    }
  } catch {
    // ignore
  }
  for (const key of keys) removeKey(key)
}

export function stateHasData(state: ThaliState): boolean {
  return (
    Boolean(state.profile) ||
    Object.keys(state.days).length > 0 ||
    Object.keys(state.weights).length > 0 ||
    state.customFoods.length > 0
  )
}

// ---------------------------------------------------------------------------
// Pre-sign-in backup (for the migration prompt)
// ---------------------------------------------------------------------------

export function loadBackup(): ThaliState | null {
  const raw = readJson<unknown>(BACKUP_KEY)
  if (!raw || typeof raw !== 'object') return null
  const b = raw as Record<string, unknown>
  return {
    profile: isValidProfile(b.profile) ? b.profile : null,
    days: cleanDays(b.days),
    dayTargets: cleanDayTargets(b.dayTargets),
    weights: cleanWeights(b.weights),
    customFoods: Array.isArray(b.customFoods) ? b.customFoods.filter(isFood) : [],
    celebrated: cleanCelebrated(b.celebrated),
  }
}

function cleanDays(raw: unknown): Record<string, LogEntry[]> {
  const out: Record<string, LogEntry[]> = {}
  if (!raw || typeof raw !== 'object') return out
  for (const [day, entries] of Object.entries(raw as Record<string, unknown>)) {
    if (!DAY_RE.test(day) || !Array.isArray(entries)) continue
    const clean = entries.filter(isLogEntry)
    if (clean.length > 0) out[day] = clean
  }
  return out
}

function cleanDayTargets(raw: unknown): Record<string, DayTargets> {
  const out: Record<string, DayTargets> = {}
  if (!raw || typeof raw !== 'object') return out
  for (const [day, targets] of Object.entries(raw as Record<string, unknown>)) {
    if (DAY_RE.test(day) && isDayTargets(targets)) out[day] = targets
  }
  return out
}

export function saveBackup(state: ThaliState) {
  writeJson(BACKUP_KEY, state)
}

export function clearBackup() {
  removeKey(BACKUP_KEY)
}

// ---------------------------------------------------------------------------
// Server shapes
// ---------------------------------------------------------------------------

interface ServerState {
  profile: unknown
  days: { day: string; entries: unknown; targets: unknown }[]
  weights: Record<string, number>
  customFoods: unknown[]
  celebrated: Record<string, unknown>
}

function stateFromServer(server: ServerState): ThaliState {
  const days: Record<string, LogEntry[]> = {}
  const dayTargets: Record<string, DayTargets> = {}
  for (const d of server.days ?? []) {
    if (!DAY_RE.test(d.day)) continue
    const entries = Array.isArray(d.entries) ? d.entries.filter(isLogEntry) : []
    if (entries.length > 0) days[d.day] = entries
    if (isDayTargets(d.targets)) dayTargets[d.day] = d.targets
  }
  return {
    profile: isValidProfile(server.profile) ? server.profile : null,
    days,
    dayTargets,
    weights: cleanWeights(server.weights),
    customFoods: Array.isArray(server.customFoods) ? server.customFoods.filter(isFood) : [],
    celebrated: cleanCelebrated(server.celebrated),
  }
}

// ---------------------------------------------------------------------------
// The data hook: server is the source of truth, localStorage is the cache
// ---------------------------------------------------------------------------

export interface MigrationInfo {
  days: number
  hasProfile: boolean
  weights: number
  customFoods: number
}

function summarize(state: ThaliState): MigrationInfo {
  return {
    days: Object.keys(state.days).length,
    hasProfile: Boolean(state.profile),
    weights: Object.keys(state.weights).length,
    customFoods: state.customFoods.length,
  }
}

function newEntryId() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
}

export function useThaliData(userId: string | null) {
  const [state, setState] = useState<ThaliState>(() => loadLocalSnapshot())
  const [ready, setReady] = useState(false)
  const [syncIssue, setSyncIssue] = useState<string | null>(null)
  const [migration, setMigration] = useState<MigrationInfo | null>(null)

  const stateRef = useRef(state)
  stateRef.current = state

  const queueRef = useRef<Array<() => Promise<unknown>>>([])
  const flushingRef = useRef(false)

  const flush = useCallback(async () => {
    if (flushingRef.current) return
    flushingRef.current = true
    try {
      while (queueRef.current.length > 0) {
        await queueRef.current[0]()
        queueRef.current.shift()
      }
      setSyncIssue(null)
    } catch (err) {
      const reason = err instanceof Error && err.message ? err.message : 'Could not save'
      setSyncIssue(`${reason} — saved on this device, will retry`)
    } finally {
      flushingRef.current = false
    }
  }, [])

  const send = useCallback(
    (op: () => Promise<unknown>) => {
      queueRef.current.push(op)
      void flush()
    },
    [flush],
  )

  const commit = useCallback((next: ThaliState) => {
    stateRef.current = next
    writeLocalSnapshot(next)
    setState(next)
  }, [])

  // Hydrate from the server whenever the signed-in user changes.
  useEffect(() => {
    if (!userId) return
    let cancelled = false
    setReady(false)

    void (async () => {
      const local = loadLocalSnapshot()
      if (stateHasData(local) && !loadBackup()) saveBackup(local)

      try {
        const server = await api.get<ServerState>('/api/me/state')
        if (cancelled) return
        const next = stateFromServer(server)
        commit(next)
        setReady(true)

        const backup = loadBackup()
        if (backup && stateHasData(backup)) {
          if (stateHasData(next)) clearBackup()
          else setMigration(summarize(backup))
        }
      } catch (err) {
        if (cancelled) return
        if (err instanceof ApiError && err.status === 401) {
          await signOut()
          return
        }
        setReady(true)
        setSyncIssue('Offline — showing what’s saved on this device')
      }
    })()

    return () => {
      cancelled = true
    }
  }, [userId, commit])

  // Retry queued writes when the tab regains focus or the network comes back.
  useEffect(() => {
    const retry = () => {
      if (queueRef.current.length > 0) void flush()
    }
    window.addEventListener('focus', retry)
    window.addEventListener('online', retry)
    return () => {
      window.removeEventListener('focus', retry)
      window.removeEventListener('online', retry)
    }
  }, [flush])

  const pushDay = useCallback(
    (day: string, entries: LogEntry[], targets: DayTargets | undefined) => {
      if (entries.length === 0) send(() => api.delete(`/api/me/days/${day}`))
      else send(() => api.put(`/api/me/days/${day}`, { entries, targets: targets ?? null }))
    },
    [send],
  )

  const saveProfile = useCallback(
    (profile: Profile | null) => {
      commit({ ...stateRef.current, profile })
      if (profile) send(() => api.put('/api/me/profile', { profile }))
      else send(() => api.delete('/api/me/profile'))
    },
    [commit, send],
  )

  const addEntries = useCallback(
    (day: string, incoming: Omit<LogEntry, 'id' | 'addedAt'>[], targetsSnapshot?: DayTargets) => {
      if (incoming.length === 0) return
      const prev = stateRef.current
      const added: LogEntry[] = incoming.map((entry) => ({
        ...entry,
        id: newEntryId(),
        addedAt: Date.now(),
      }))
      const entries = [...(prev.days[day] ?? []), ...added]
      const dayTargets =
        targetsSnapshot && !prev.dayTargets[day]
          ? { ...prev.dayTargets, [day]: targetsSnapshot }
          : prev.dayTargets
      commit({ ...prev, days: { ...prev.days, [day]: entries }, dayTargets })
      pushDay(day, entries, dayTargets[day])
    },
    [commit, pushDay],
  )

  const removeEntry = useCallback(
    (day: string, id: string) => {
      const prev = stateRef.current
      const entries = (prev.days[day] ?? []).filter((e) => e.id !== id)
      commit({ ...prev, days: { ...prev.days, [day]: entries } })
      pushDay(day, entries, prev.dayTargets[day])
    },
    [commit, pushDay],
  )

  const clearDay = useCallback(
    (day: string) => {
      const prev = stateRef.current
      const days = { ...prev.days }
      delete days[day]
      const dayTargets = { ...prev.dayTargets }
      delete dayTargets[day]
      commit({ ...prev, days, dayTargets })
      send(() => api.delete(`/api/me/days/${day}`))
    },
    [commit, send],
  )

  const updateDayTargets = useCallback(
    (day: string, targets: DayTargets) => {
      const prev = stateRef.current
      const dayTargets = { ...prev.dayTargets, [day]: targets }
      commit({ ...prev, dayTargets })
      const entries = prev.days[day] ?? []
      if (entries.length > 0) pushDay(day, entries, targets)
    },
    [commit, pushDay],
  )

  const deleteDay = useCallback(
    (day: string) => {
      const prev = stateRef.current
      const days = { ...prev.days }
      delete days[day]
      const dayTargets = { ...prev.dayTargets }
      delete dayTargets[day]
      const celebrated = { ...prev.celebrated }
      delete celebrated[day]
      commit({ ...prev, days, dayTargets, celebrated })
      send(() => api.delete(`/api/me/days/${day}`))
    },
    [commit, send],
  )

  const saveCustomFood = useCallback(
    (food: Food) => {
      const prev = stateRef.current
      const next = prev.customFoods.some((f) => f.id === food.id)
        ? prev.customFoods.map((f) => (f.id === food.id ? food : f))
        : [...prev.customFoods, food]
      commit({ ...prev, customFoods: next })
      send(() => api.put('/api/me/custom-foods', { foods: next }))
    },
    [commit, send],
  )

  const saveWeight = useCallback(
    (day: string, kg: number) => {
      const prev = stateRef.current
      commit({ ...prev, weights: { ...prev.weights, [day]: kg } })
      send(() => api.put(`/api/me/weights/${day}`, { kg }))
    },
    [commit, send],
  )

  const removeWeight = useCallback(
    (day: string) => {
      const prev = stateRef.current
      const weights = { ...prev.weights }
      delete weights[day]
      commit({ ...prev, weights })
      send(() => api.delete(`/api/me/weights/${day}`))
    },
    [commit, send],
  )

  const markCelebrated = useCallback(
    (day: string, celebrated: Celebrated) => {
      const prev = stateRef.current
      commit({ ...prev, celebrated: { ...prev.celebrated, [day]: celebrated } })
      send(() => api.put(`/api/me/celebrated/${day}`, celebrated))
    },
    [commit, send],
  )

  const acceptMigration = useCallback(async () => {
    const backup = loadBackup()
    if (!backup) {
      setMigration(null)
      return
    }
    try {
      await api.post('/api/me/migrate', {
        profile: backup.profile,
        days: Object.entries(backup.days).map(([day, entries]) => ({
          day,
          entries,
          targets: backup.dayTargets[day] ?? null,
        })),
        weights: backup.weights,
        customFoods: backup.customFoods,
        celebrated: backup.celebrated,
      })
      commit(backup)
      clearBackup()
      setMigration(null)
      setSyncIssue(null)
    } catch (err) {
      setSyncIssue(err instanceof Error ? err.message : 'Could not import this device’s data')
    }
  }, [commit])

  const dismissMigration = useCallback(() => setMigration(null), [])

  return {
    state,
    ready,
    syncIssue,
    migration,
    acceptMigration,
    dismissMigration,
    saveProfile,
    addEntries,
    removeEntry,
    clearDay,
    updateDayTargets,
    deleteDay,
    saveCustomFood,
    saveWeight,
    removeWeight,
    markCelebrated,
  }
}

/** Current local date key, refreshed every minute and when the tab regains focus. */
export function useToday(): string {
  const [day, setDay] = useState(() => dateKey())
  useEffect(() => {
    const refresh = () => setDay(dateKey())
    const timer = window.setInterval(refresh, 60_000)
    window.addEventListener('focus', refresh)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      window.clearInterval(timer)
      window.removeEventListener('focus', refresh)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [])
  return day
}
