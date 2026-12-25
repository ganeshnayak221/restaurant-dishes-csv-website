import { NextResponse } from 'next/server'
import { runGenie, type GenieContext } from '@/lib/genie'
import { sanitizePreferences } from '@/lib/preferences'

const MAX_MESSAGE_LENGTH = 400

export async function POST(request: Request) {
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

  const response = runGenie({
    message,
    preferences,
    context: Object.keys(context).length ? context : undefined,
  })
  return NextResponse.json(response)
}
