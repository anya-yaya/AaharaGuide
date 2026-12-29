// SPDX-License-Identifier: Apache-2.0
// Copyright (C) 2026 Shogo Technologies, Inc.
/**
 * AaharaGuide API
 *
 * - `/api/auth/*` — email + password accounts and bearer sessions. The shapes
 *   match what the Shogo SDK auth client calls (`/sign-up/email`,
 *   `/sign-in/email`, `/session`, `/sign-out`).
 * - `/api/me/*` — the signed-in user's data (profile, log days, weights,
 *   custom foods, celebration flags). Every route requires a bearer token.
 */

import { Hono } from 'hono'
import type { Context } from 'hono'
import { prisma } from './src/lib/db'
import { isActivityLevel, isDietFilter } from './src/lib/nutrition'

const app = new Hono()

const SESSION_TTL_DAYS = 30
const SESSION_TTL_SECONDS = SESSION_TTL_DAYS * 24 * 60 * 60
const DAY_RE = /^\d{4}-\d{2}-\d{2}$/
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function publicUser(user: { id: string; email: string; name: string | null }) {
  return { id: user.id, email: user.email, name: user.name ?? undefined }
}

async function sha256Hex(value: string) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value))
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}

function newToken() {
  const bytes = crypto.getRandomValues(new Uint8Array(32))
  return Buffer.from(bytes).toString('base64url')
}

function bearerToken(c: Context): string | null {
  const header = c.req.header('authorization') ?? ''
  const match = /^Bearer\s+(.+)$/i.exec(header.trim())
  if (match) return match[1]
  // The preview gateway forwards only the URL and body, so the browser also sends
  // the session token as `?token=`.
  const query = c.req.query('token')?.trim()
  if (query) return query
  return c.req.header('x-session-token')?.trim() || null
}

async function startSession(userId: string) {
  const token = newToken()
  const tokenHash = await sha256Hex(token)
  await prisma.session.create({
    data: { userId, tokenHash, expiresAt: new Date(Date.now() + SESSION_TTL_SECONDS * 1000) },
  })
  return token
}

async function userFromRequest(c: Context) {
  const token = bearerToken(c)
  if (!token) return null
  const tokenHash = await sha256Hex(token)
  const session = await prisma.session.findUnique({ where: { tokenHash } })
  if (!session) return null
  if (session.expiresAt.getTime() <= Date.now()) {
    await prisma.session.deleteMany({ where: { id: session.id } })
    return null
  }
  return prisma.user.findUnique({ where: { id: session.userId } })
}

async function requireUser(c: Context) {
  const user = await userFromRequest(c)
  if (!user) return { user: null, denied: c.json({ error: 'Sign in required' }, 401) as Response }
  return { user, denied: null }
}

function readJsonBody<T = Record<string, unknown>>(body: unknown): T {
  return (body && typeof body === 'object' ? body : {}) as T
}

function parseJson<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback
  try {
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

// ---------------------------------------------------------------------------
// Auth
// ---------------------------------------------------------------------------

app.post('/auth/sign-up/email', async (c) => {
  const body = readJsonBody<{ email?: unknown; password?: unknown; name?: unknown }>(
    await c.req.json().catch(() => null),
  )
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : ''
  const password = typeof body.password === 'string' ? body.password : ''
  const name = typeof body.name === 'string' ? body.name.trim() : ''

  if (!EMAIL_RE.test(email)) return c.json({ error: 'Enter a valid email address' }, 400)
  if (password.length < 8) return c.json({ error: 'Password must be at least 8 characters' }, 400)

  const existing = await prisma.user.findUnique({ where: { email } })
  if (existing) return c.json({ error: 'That email is already registered — sign in instead' }, 409)

  const passwordHash = await Bun.password.hash(password, { algorithm: 'argon2id' })
  const user = await prisma.user.create({ data: { email, name: name || null } })
  await prisma.credential.create({ data: { userId: user.id, passwordHash } })
  const token = await startSession(user.id)

  return c.json({ user: publicUser(user), token, expiresIn: SESSION_TTL_SECONDS }, 201)
})

app.post('/auth/sign-in/email', async (c) => {
  const body = readJsonBody<{ email?: unknown; password?: unknown }>(await c.req.json().catch(() => null))
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : ''
  const password = typeof body.password === 'string' ? body.password : ''

  const user = email ? await prisma.user.findUnique({ where: { email } }) : null
  const credential = user ? await prisma.credential.findUnique({ where: { userId: user.id } }) : null
  if (!user || !credential) return c.json({ error: 'Wrong email or password' }, 401)

  const ok = await Bun.password.verify(password, credential.passwordHash).catch(() => false)
  if (!ok) return c.json({ error: 'Wrong email or password' }, 401)

  const token = await startSession(user.id)
  return c.json({ user: publicUser(user), token, expiresIn: SESSION_TTL_SECONDS })
})

app.get('/auth/session', async (c) => {
  const user = await userFromRequest(c)
  if (!user) return c.json({ error: 'Sign in required' }, 401)
  return c.json({ user: publicUser(user), session: { user: publicUser(user) } })
})

app.post('/auth/sign-out', async (c) => {
  const token = bearerToken(c)
  if (token) await prisma.session.deleteMany({ where: { tokenHash: await sha256Hex(token) } })
  return c.json({ ok: true })
})

// ---------------------------------------------------------------------------
// Me
// ---------------------------------------------------------------------------

app.get('/me/state', async (c) => {
  const { user, denied } = await requireUser(c)
  if (!user) return denied

  const [profile, days, weights, customFoods, celebrated] = await Promise.all([
    prisma.profile.findUnique({ where: { userId: user.id } }),
    prisma.logDay.findMany({ where: { userId: user.id } }),
    prisma.weightEntry.findMany({ where: { userId: user.id } }),
    prisma.customFood.findMany({ where: { userId: user.id } }),
    prisma.celebrated.findMany({ where: { userId: user.id } }),
  ])

  return c.json({
    profile: profile
      ? {
          gender: profile.gender,
          age: profile.age,
          heightCm: profile.heightCm,
          weightKg: profile.weightKg,
          goal: profile.goal,
          activityLevel: profile.activityLevel ?? null,
          dietPreference: profile.dietPreference ?? null,
        }
      : null,
    days: days.map((d) => ({
      day: d.day,
      entries: parseJson<unknown[]>(d.entries, []),
      targets: d.targets ? parseJson<unknown>(d.targets, null) : null,
    })),
    weights: Object.fromEntries(weights.map((w) => [w.day, w.kg])),
    customFoods: customFoods.map((f) => ({
      id: f.foodId,
      name: f.name,
      serving: f.serving,
      kcal: f.kcal,
      protein: f.protein,
    })),
    celebrated: Object.fromEntries(celebrated.map((x) => [x.day, { kcal: x.kcal, protein: x.protein }])),
  })
})

app.put('/me/profile', async (c) => {
  const { user, denied } = await requireUser(c)
  if (!user) return denied

  const body = readJsonBody<{ profile?: Record<string, unknown> }>(await c.req.json().catch(() => null))
  const p = readJsonBody<Record<string, unknown>>(body.profile ?? body)
  const gender = p.gender === 'male' || p.gender === 'female' ? p.gender : null
  const goal = p.goal === 'loss' || p.goal === 'gain' ? p.goal : null
  const age = typeof p.age === 'number' ? p.age : NaN
  const heightCm = typeof p.heightCm === 'number' ? p.heightCm : NaN
  const weightKg = typeof p.weightKg === 'number' ? p.weightKg : NaN
  const hasActivity = 'activityLevel' in p
  const activityLevel = isActivityLevel(p.activityLevel) ? p.activityLevel : null
  const hasDiet = 'dietPreference' in p
  const dietPreference = isDietFilter(p.dietPreference) ? p.dietPreference : null

  if (
    !gender ||
    !goal ||
    !Number.isFinite(age) ||
    age < 10 ||
    age > 100 ||
    !Number.isFinite(heightCm) ||
    heightCm < 100 ||
    heightCm > 250 ||
    !Number.isFinite(weightKg) ||
    weightKg < 25 ||
    weightKg > 300 ||
    (hasActivity && p.activityLevel !== null && !activityLevel) ||
    (hasDiet && p.dietPreference !== null && !dietPreference)
  ) {
    return c.json({ error: 'That profile looks out of range' }, 400)
  }

  const data = {
    gender,
    goal,
    age: Math.round(age),
    heightCm,
    weightKg,
    ...(hasActivity ? { activityLevel } : {}),
    ...(hasDiet ? { dietPreference } : {}),
  }
  const profile = await prisma.profile.upsert({
    where: { userId: user.id },
    create: { userId: user.id, ...data },
    update: data,
  })
  return c.json({ profile: { ...data }, id: profile.id })
})

app.delete('/me/profile', async (c) => {
  const { user, denied } = await requireUser(c)
  if (!user) return denied
  await prisma.profile.deleteMany({ where: { userId: user.id } })
  return c.json({ ok: true })
})

app.put('/me/days/:day', async (c) => {
  const { user, denied } = await requireUser(c)
  if (!user) return denied

  const day = c.req.param('day')
  if (!DAY_RE.test(day)) return c.json({ error: 'Invalid day — expected YYYY-MM-DD' }, 400)

  const body = readJsonBody<{ entries?: unknown; targets?: unknown }>(await c.req.json().catch(() => null))
  const entries = Array.isArray(body.entries) ? body.entries : null
  if (!entries) return c.json({ error: 'entries must be an array' }, 400)

  const targets = body.targets && typeof body.targets === 'object' ? JSON.stringify(body.targets) : null
  const data = { entries: JSON.stringify(entries), targets }

  await prisma.logDay.upsert({
    where: { userId_day: { userId: user.id, day } },
    create: { userId: user.id, day, ...data },
    update: data,
  })
  return c.json({ ok: true })
})

app.delete('/me/days/:day', async (c) => {
  const { user, denied } = await requireUser(c)
  if (!user) return denied
  const day = c.req.param('day')
  if (!DAY_RE.test(day)) return c.json({ error: 'Invalid day — expected YYYY-MM-DD' }, 400)
  await prisma.logDay.deleteMany({ where: { userId: user.id, day } })
  return c.json({ ok: true })
})

app.put('/me/weights/:day', async (c) => {
  const { user, denied } = await requireUser(c)
  if (!user) return denied

  const day = c.req.param('day')
  if (!DAY_RE.test(day)) return c.json({ error: 'Invalid day — expected YYYY-MM-DD' }, 400)

  const body = readJsonBody<{ kg?: unknown }>(await c.req.json().catch(() => null))
  const kg = typeof body.kg === 'number' ? body.kg : NaN
  if (!Number.isFinite(kg) || kg < 25 || kg > 300) {
    return c.json({ error: 'Enter a weight between 25 and 300 kg' }, 400)
  }

  await prisma.weightEntry.upsert({
    where: { userId_day: { userId: user.id, day } },
    create: { userId: user.id, day, kg },
    update: { kg },
  })
  return c.json({ ok: true })
})

app.delete('/me/weights/:day', async (c) => {
  const { user, denied } = await requireUser(c)
  if (!user) return denied
  const day = c.req.param('day')
  if (!DAY_RE.test(day)) return c.json({ error: 'Invalid day — expected YYYY-MM-DD' }, 400)
  await prisma.weightEntry.deleteMany({ where: { userId: user.id, day } })
  return c.json({ ok: true })
})

app.put('/me/custom-foods', async (c) => {
  const { user, denied } = await requireUser(c)
  if (!user) return denied

  const body = readJsonBody<{ foods?: unknown }>(await c.req.json().catch(() => null))
  const foods = Array.isArray(body.foods) ? body.foods : null
  if (!foods) return c.json({ error: 'foods must be an array' }, 400)

  const rows = foods
    .map((raw) => readJsonBody<Record<string, unknown>>(raw))
    .filter(
      (f) =>
        typeof f.id === 'string' &&
        typeof f.name === 'string' &&
        typeof f.serving === 'string' &&
        typeof f.kcal === 'number' &&
        Number.isFinite(f.kcal) &&
        typeof f.protein === 'number' &&
        Number.isFinite(f.protein),
    )
    .map((f) => ({
      userId: user.id,
      foodId: String(f.id),
      name: String(f.name),
      serving: String(f.serving),
      kcal: Number(f.kcal),
      protein: Number(f.protein),
    }))

  const keep = rows.map((r) => r.foodId)
  await prisma.$transaction([
    prisma.customFood.deleteMany({
      where: { userId: user.id, foodId: { notIn: keep.length > 0 ? keep : ['__none__'] } },
    }),
    ...rows.map((r) =>
      prisma.customFood.upsert({
        where: { userId_foodId: { userId: user.id, foodId: r.foodId } },
        create: r,
        update: { name: r.name, serving: r.serving, kcal: r.kcal, protein: r.protein },
      }),
    ),
  ])
  return c.json({ ok: true, count: rows.length })
})

app.put('/me/celebrated/:day', async (c) => {
  const { user, denied } = await requireUser(c)
  if (!user) return denied

  const day = c.req.param('day')
  if (!DAY_RE.test(day)) return c.json({ error: 'Invalid day — expected YYYY-MM-DD' }, 400)

  const body = readJsonBody<{ kcal?: unknown; protein?: unknown }>(await c.req.json().catch(() => null))
  const data = { kcal: body.kcal === true, protein: body.protein === true }
  await prisma.celebrated.upsert({
    where: { userId_day: { userId: user.id, day } },
    create: { userId: user.id, day, ...data },
    update: data,
  })
  return c.json({ ok: true })
})

// One-shot upload of everything a browser had before sign-in.
app.post('/me/migrate', async (c) => {
  const { user, denied } = await requireUser(c)
  if (!user) return denied

  const body = readJsonBody<{
    profile?: unknown
    days?: unknown
    weights?: unknown
    customFoods?: unknown
    celebrated?: unknown
  }>(await c.req.json().catch(() => null))

  const [existingProfile, existingDays, existingWeights, existingFoods, existingCelebrated] = await Promise.all([
    prisma.profile.count({ where: { userId: user.id } }),
    prisma.logDay.count({ where: { userId: user.id } }),
    prisma.weightEntry.count({ where: { userId: user.id } }),
    prisma.customFood.count({ where: { userId: user.id } }),
    prisma.celebrated.count({ where: { userId: user.id } }),
  ])
  if (existingProfile + existingDays + existingWeights + existingFoods + existingCelebrated > 0) {
    return c.json({ error: 'This account already has data — nothing was imported' }, 409)
  }

  let importedDays = 0
  let importedWeights = 0
  let importedFoods = 0

  const p = readJsonBody<Record<string, unknown>>(body.profile ?? null)
  if (
    (p.gender === 'male' || p.gender === 'female') &&
    (p.goal === 'loss' || p.goal === 'gain') &&
    typeof p.age === 'number' &&
    typeof p.heightCm === 'number' &&
    typeof p.weightKg === 'number'
  ) {
    await prisma.profile.create({
      data: {
        userId: user.id,
        gender: p.gender,
        goal: p.goal,
        age: Math.round(p.age),
        heightCm: p.heightCm,
        weightKg: p.weightKg,
        activityLevel: isActivityLevel(p.activityLevel) ? p.activityLevel : null,
        dietPreference: isDietFilter(p.dietPreference) ? p.dietPreference : null,
      },
    })
  }

  const days = Array.isArray(body.days) ? body.days : []
  for (const raw of days) {
    const d = readJsonBody<{ day?: unknown; entries?: unknown; targets?: unknown }>(raw)
    if (typeof d.day !== 'string' || !DAY_RE.test(d.day) || !Array.isArray(d.entries)) continue
    await prisma.logDay.upsert({
      where: { userId_day: { userId: user.id, day: d.day } },
      create: {
        userId: user.id,
        day: d.day,
        entries: JSON.stringify(d.entries),
        targets: d.targets && typeof d.targets === 'object' ? JSON.stringify(d.targets) : null,
      },
      update: {},
    })
    importedDays += 1
  }

  const weights = readJsonBody<Record<string, unknown>>(body.weights ?? {})
  for (const [day, value] of Object.entries(weights)) {
    if (!DAY_RE.test(day) || typeof value !== 'number' || !Number.isFinite(value)) continue
    await prisma.weightEntry.upsert({
      where: { userId_day: { userId: user.id, day } },
      create: { userId: user.id, day, kg: value },
      update: { kg: value },
    })
    importedWeights += 1
  }

  const foods = Array.isArray(body.customFoods) ? body.customFoods : []
  for (const raw of foods) {
    const f = readJsonBody<Record<string, unknown>>(raw)
    if (typeof f.id !== 'string' || typeof f.name !== 'string') continue
    await prisma.customFood.upsert({
      where: { userId_foodId: { userId: user.id, foodId: f.id } },
      create: {
        userId: user.id,
        foodId: f.id,
        name: f.name,
        serving: typeof f.serving === 'string' ? f.serving : '1 serving',
        kcal: typeof f.kcal === 'number' ? f.kcal : 0,
        protein: typeof f.protein === 'number' ? f.protein : 0,
      },
      update: {},
    })
    importedFoods += 1
  }

  const celebrated = readJsonBody<Record<string, unknown>>(body.celebrated ?? {})
  for (const [day, value] of Object.entries(celebrated)) {
    if (!DAY_RE.test(day)) continue
    const v = readJsonBody<{ kcal?: unknown; protein?: unknown }>(value)
    await prisma.celebrated.upsert({
      where: { userId_day: { userId: user.id, day } },
      create: { userId: user.id, day, kcal: v.kcal === true, protein: v.protein === true },
      update: {},
    })
  }

  return c.json({ ok: true, days: importedDays, weights: importedWeights, customFoods: importedFoods })
})

export default app

