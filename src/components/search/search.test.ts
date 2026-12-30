import { describe, expect, it, vi, afterEach } from 'vitest'
import { findCards } from './findCards'
import { searchIntent } from './intent'
import type { Wallet } from '../mobile/mobileData'
import { listen } from './speech'

const card: Wallet = {
  id: 'id',
  title: 'Travel',
  tone: 'sky',
  owner: 'Owner',
  fields: [
    { id: 'city', label: 'City', value: 'Dubai' },
    { id: 'pass', label: 'Passport number', value: 'AB4399', sensitive: true },
    { id: 'key', label: 'Login', value: 'SeCrEt', type: 'password' },
    {
      id: 'file',
      label: 'Booking',
      value: '',
      attachments: [{ name: 'tickets.pdf', id: '1', size: 5, mimeType: 'application/pdf' }],
    },
  ],
}
describe('bilingual intent', () => {
  it.each([
    'find Dubai travel',
    'दुबई की यात्रा',
    'find my passport',
    'पासपोर्ट',
    'mera passport dikhao',
    'tickets.pdf',
    'show passports',
    'Booking tickets',
  ])('matches %s', (query) => {
    expect(findCards([card], query)).toHaveLength(1)
  })
  it.each(['AB4399', '4399', 'secret', 'Travel secret', 'Dubai passport', 'Tokyo travel'])(
    'does not expose or combine unrelated fields for %s',
    (query) => {
      expect(findCards([card], query)).toEqual([])
    },
  )
  it('supports reverse-language matching and ignores removed cards', () => {
    const child = {
      ...card,
      title: 'यात्रा',
      fields: [{ id: 'x', label: 'पासपोर्ट', value: '123', sensitive: true }],
    }
    expect(
      findCards([{ ...card, fields: [], subcards: [child] }], 'passport')[0].sections[0].card,
    ).toBe(child)
    expect(
      findCards(
        [
          { ...card, archived: true },
          { ...card, deletedAt: '2026-01-01' },
        ],
        'passport',
      ),
    ).toEqual([])
    expect(
      findCards([{ ...card, fields: [], subcards: [{ ...child, archived: true }] }], 'passport'),
    ).toEqual([])
  })
  it('treats scope as a prompt and explicitly personal queries as private', () => {
    expect(searchIntent('Find all passports').all).toBe(true)
    expect(searchIntent('परिवार के पासपोर्ट').all).toBe(true)
    expect(searchIntent('all my passports').all).toBe(false)
  })
})

describe('on-device speech', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.useRealTimers()
  })
  function setup(status = 'available') {
    const abort = vi.fn()
    const start = vi.fn()
    const available = vi.fn().mockResolvedValue(status)
    class Local {
      static available = available
      get processLocally() {
        return true
      }
      set processLocally(_value: boolean) {}
      lang = ''
      onerror!: (event: { error: string }) => void
      onend!: () => void
      onresult!: (event: unknown) => void
      start = start
      abort = abort
      constructor() {
        instances.push(this)
      }
    }
    const instances: Local[] = []
    vi.stubGlobal('window', { SpeechRecognition: Local })
    const text = vi.fn(),
      error = vi.fn()
    const cancel = listen('hi', text, error)
    return { available, abort, start, text, error, cancel, current: () => instances[0] }
  }
  it('never downgrades to network when a language pack is missing', async () => {
    const session = setup('downloadable')
    await Promise.resolve()
    expect(session.available).toHaveBeenCalledWith({ langs: ['hi-IN'], processLocally: true })
    expect(session.start).not.toHaveBeenCalled()
    expect(session.error).toHaveBeenCalledWith('unavailable')
  })
  it('cancels during async availability check', async () => {
    const session = setup()
    session.cancel()
    await Promise.resolve()
    expect(session.start).not.toHaveBeenCalled()
  })
  it.each([
    ['not-allowed', 'denied'],
    ['no-speech', 'retry'],
    ['network', 'unavailable'],
  ])('handles %s and discards late results', async (error, reason) => {
    const session = setup()
    await Promise.resolve()
    session.current().onerror({ error })
    session.current().onresult({ results: [[{ transcript: 'late' }]] })
    session.current().onend()
    expect(session.abort).toHaveBeenCalledOnce()
    expect(session.error).toHaveBeenCalledWith(reason)
    expect(session.text).not.toHaveBeenCalled()
  })
  it('ends an unanswered request', async () => {
    vi.useFakeTimers()
    const session = setup()
    await vi.advanceTimersByTimeAsync(20001)
    expect(session.error).toHaveBeenCalledWith('retry')
    expect(session.abort).toHaveBeenCalledOnce()
  })
})
