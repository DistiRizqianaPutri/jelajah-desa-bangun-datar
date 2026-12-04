// Uji tampilan Asisten Belajar (react-dom/server, lingkungan node seperti StepView.test.jsx).
import { renderToString } from 'react-dom/server'
import { afterEach, describe, expect, it } from 'vitest'
import { chatCountKey, MAX_CHAT_PER_DAY } from '../../lib/assistant.js'
import { SessionContext } from '../ui/sessionContext.js'
import AssistantButton from './AssistantButton.jsx'
import { LIMIT_MESSAGE } from './AssistantPanel.jsx'

const session = { session: { code: 'T01', userId: 'uuid-uji', name: 'Siswa Uji', kelas: 'VII' } }
const render = (props = {}) =>
  renderToString(
    <SessionContext.Provider value={session}>
      <AssistantButton {...props} />
    </SessionContext.Provider>,
  )

afterEach(() => {
  delete globalThis.localStorage
})

describe('AssistantButton', () => {
  it('tertutup: hanya tombol Tanya AI', () => {
    const html = render()
    expect(html).toContain('Tanya AI')
    expect(html).toContain('aria-label="Tanya AI, Asisten Belajar"')
    expect(html).not.toContain('Asisten Belajar</h2>')
  })

  it('dinaikkan di halaman pertemuan agar tidak menutupi Lanjut', () => {
    expect(render({ raised: true })).toContain('6rem')
    expect(render()).not.toContain('6rem')
  })

  it('terbuka: judul, salam, kotak ketik, Kirim, sisa jatah', () => {
    const html = render({ defaultOpen: true })
    expect(html).toContain('Asisten Belajar</h2>')
    expect(html).toContain('Halo! Aku Asisten Belajar')
    expect(html).toContain('<input')
    expect(html).toContain('Kirim')
    expect(html).toContain(`Sisa ${MAX_CHAT_PER_DAY} pertanyaan hari ini`)
    expect(html).not.toContain('Siswa Uji')
  })

  it('jatah habis: pesan ramah, tanpa kotak ketik', () => {
    globalThis.localStorage = { getItem: (k) => (k === chatCountKey('uuid-uji') ? String(MAX_CHAT_PER_DAY) : null), setItem: () => {} }
    const html = render({ defaultOpen: true })
    expect(html).toContain(LIMIT_MESSAGE)
    expect(html).not.toContain('<input')
  })
})
