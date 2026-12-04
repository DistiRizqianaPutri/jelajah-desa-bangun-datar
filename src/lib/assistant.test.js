import { describe, expect, it } from 'vitest'
import { chatCountKey, chatPayload, dayStamp, HISTORY_LIMIT, MAX_CHAT_PER_DAY, readChatCount, recentHistory, writeChatCount } from './assistant.js'

const step = {
  id: 'm3-latih-02',
  phase: 'latih',
  title: 'Lengkapi langkahnya',
  text: ['Isi kotak yang kosong.'],
  problem: { shape: 'trapezoid', a: 10, b: 6, t: 4, unit: 'cm' },
  answer: { value: 32, unit: 'cm²' },
}
const memory = () => {
  const mem = new Map()
  return { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v) }
}

describe('hitungan tanya per hari', () => {
  it('kunci memakai userId dan tanggal lokal', () => {
    const d = new Date(2026, 11, 4)
    expect(dayStamp(d)).toBe('2026-12-04')
    expect(chatCountKey('uuid-1', d)).toBe('geolangkah:chat:uuid-1:2026-12-04')
  })
  it('tersimpan per hari, hari baru mulai dari 0', () => {
    const storage = memory()
    const today = new Date(2026, 11, 4)
    const tomorrow = new Date(2026, 11, 5)
    expect(readChatCount(storage, 'u', today)).toBe(0)
    writeChatCount(storage, 'u', MAX_CHAT_PER_DAY, today)
    expect(readChatCount(storage, 'u', today)).toBe(20)
    expect(readChatCount(storage, 'u', tomorrow)).toBe(0)
    expect(readChatCount(storage, 'lain', today)).toBe(0)
  })
})

describe('recentHistory', () => {
  it('hanya konteks yang sama, maksimal 6, tanpa tag ctx', () => {
    const messages = [
      ...Array.from({ length: 8 }, (_, i) => ({ role: i % 2 ? 'assistant' : 'user', content: `p${i}`, ctx: 'a' })),
      { role: 'user', content: 'lain', ctx: 'b' },
      { role: 'assistant', content: 'gagal', ctx: null },
    ]
    const h = recentHistory(messages, 'a')
    expect(h).toHaveLength(HISTORY_LIMIT)
    expect(h[0]).toEqual({ role: 'user', content: 'p2' })
    expect(h.at(-1)).toEqual({ role: 'assistant', content: 'p7' })
  })
})

describe('chatPayload', () => {
  it('di langkah: mode chat + konteks langkah, tanpa nama/kelas', () => {
    const history = Array.from({ length: 9 }, (_, i) => ({ role: 'user', content: `q${i}` }))
    const p = chatPayload({ step, record: { max_hint_level: 1, answer: '64' }, question: ' bingung ', askedInStep: 2, used: 5, history })
    expect(p).toMatchObject({ mode: 'chat', phase: 'latih', step_id: 'm3-latih-02', question: 'bingung', asked: 2, used: 5, hint_level: 1, student_answer: '64' })
    expect(p.history).toHaveLength(HISTORY_LIMIT)
    expect(Object.keys(p)).not.toEqual(expect.arrayContaining(['name']))
    expect(JSON.stringify(p)).not.toMatch(/"(name|kelas|code|nickname)"/)
  })
  it('di peta/hasil: mode umum tanpa data langkah', () => {
    const p = chatPayload({ question: 'Apa itu keliling?', used: 1 })
    expect(p).toEqual({ mode: 'chat', phase: 'umum', question: 'Apa itu keliling?', asked: 0, hint_level: 0, used: 1, history: [] })
  })
})
