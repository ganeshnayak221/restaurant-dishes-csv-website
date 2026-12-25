import { NextResponse } from 'next/server'
import { answerGenie } from '@/lib/genie-ai'
import type { GenieContext, GenieHistoryTurn } from '@/lib/genie'
import { sanitizePreferences } from '@/lib/preferences'
import { checkRateLimit } from '@/lib/rate-limit'

const MAX_MESSAGE_LENGTH = 400
const MAX_HISTORY_TURNS = 12
const MAX_HISTORY_LENGTH = 600

function sanitizeHistory(input: unknown): GenieHistoryTurn[] {
  if (!Array.isArray(input)) return []
  const turns: GenieHistoryTurn[] = []
  for (const entry of input.slice(-MAX_HISTORY_TURNS)) {
    if (!entry || typeof entry !== 'object') continue
    const { role, content } = entry as Record<string, unknown>
    if ((role !== 'user' && role !== 'assistant') || typeof content !== 'string') continue
    const text = content.trim().slice(0, MAX_HISTORY_LENGTH)
    if (text) turns.push({ role, content: text })
  }
  return turns
}

function clientKey(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for')
  const ip = forwarded?.split(',')[0]?.trim() || request.headers.get('x-real-ip')?.trim()
  return ip || 'local'
}

export async function POST(request: Request) {
  const limit = checkRateLimit(clientKey(request))
  if (!limit.allowed) {
    return NextResponse.json(
      { error: 'Too many requests. Give Genie a moment and try again.' },
      { status: 429, headers: { 'Retry-After': String(limit.retryAfterSeconds) } },
    )
  }

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Request body must be JSON.' }, { status: 400 })
  }

  const payload = (body ?? {}) as Record<string, unknown>
  const message = typeof payload.message === 'string' ? payload.message.trim() : ''
  if (!message) {
    return NextResponse.json({ error: 'Tell Genie what you are craving.' }, { status: 400 })
  }
  if (message.length > MAX_MESSAGE_LENGTH) {
    return NextResponse.json({ error: `Keep requests under ${MAX_MESSAGE_LENGTH} characters.` }, { status: 422 })
  }

  // Identity-free, allowlisted preferences: the model can never see or set anything else.
  const preferences = sanitizePreferences(payload.preferences)

  const rawContext = (payload.context ?? {}) as Record<string, unknown>
  const context: GenieContext = {}
  if (typeof rawContext.dishTerm === 'string' && rawContext.dishTerm.trim()) {
    context.dishTerm = rawContext.dishTerm.trim().toLowerCase().slice(0, 60)
  }
  if (typeof rawContext.restaurantId === 'string' && /^R\d{3}$/.test(rawContext.restaurantId)) {
    context.restaurantId = rawContext.restaurantId
  }

  const history = sanitizeHistory(payload.history)

  const { response, engine } = await answerGenie({
    message,
    preferences,
    context: Object.keys(context).length ? context : undefined,
    history: history.length ? history : undefined,
  })
  return NextResponse.json({ ...response, engine })
}
