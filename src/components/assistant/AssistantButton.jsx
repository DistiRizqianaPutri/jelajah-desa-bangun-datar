import { useState } from 'react'
import { askTutor } from '../../lib/tutor.js'
import { chatPayload, GENERAL_CTX, MAX_CHAT_PER_DAY, readChatCount, recentHistory, writeChatCount } from '../../lib/assistant.js'
import useSession from '../ui/useSession.js'
import AssistantPanel from './AssistantPanel.jsx'

const storage = () => (typeof localStorage === 'undefined' ? null : localStorage)
const FAILED = 'Asisten sedang tidak bisa dihubungi. Coba lagi sebentar, atau buka Petunjuk.'
// Kanan bawah, mengikuti kolom max-w-md (28rem) di layar lebar.
const RIGHT = 'max(1rem, calc((100vw - 28rem) / 2 + 1rem))'

/**
 * Tombol mengambang "Tanya AI" + Asisten Belajar (revisi dosen). Tampil di Peta, Pertemuan, Hasil.
 * Di pertemuan (`step` ada) konteks langkah ikut dikirim; selain itu mode umum.
 * `raised`: naik di atas bar Lanjut agar tidak menutupinya. Batas 20 pertanyaan per hari.
 */
export default function AssistantButton({ step = null, record = null, raised = false, defaultOpen = false }) {
  const userId = useSession()?.session?.userId
  const [open, setOpen] = useState(defaultOpen)
  const [messages, setMessages] = useState([])
  const [question, setQuestion] = useState('')
  const [busy, setBusy] = useState(false)
  const [askedByCtx, setAskedByCtx] = useState({})
  const [used, setUsed] = useState(() => readChatCount(storage(), userId))
  const ctx = step?.id ?? GENERAL_CTX
  const left = Math.max(0, MAX_CHAT_PER_DAY - used)

  const send = async () => {
    const text = question.trim()
    if (!text || busy || left <= 0) return
    const askedInStep = askedByCtx[ctx] ?? 0
    const payload = chatPayload({ step, record, question: text, askedInStep, used, history: recentHistory(messages, ctx) })
    setMessages((list) => [...list, { role: 'user', content: text, ctx }])
    setQuestion('')
    setBusy(true)
    const n = used + 1
    writeChatCount(storage(), userId, n)
    setUsed(n)
    setAskedByCtx((m) => ({ ...m, [ctx]: askedInStep + 1 }))
    const res = await askTutor(payload)
    // Pesan gagal tidak ikut riwayat yang dikirim ke model (ctx berbeda).
    setMessages((list) => [...list, res.reply ? { role: 'assistant', content: res.reply, ctx } : { role: 'assistant', content: FAILED, ctx: null }])
    setBusy(false)
  }

  if (open) {
    return (
      <AssistantPanel
        messages={messages}
        question={question}
        onQuestion={setQuestion}
        onSend={send}
        onClose={() => setOpen(false)}
        busy={busy}
        left={left}
      />
    )
  }

  return (
    <button
      type="button"
      onClick={() => setOpen(true)}
      aria-label="Tanya AI, Asisten Belajar"
      style={{ right: RIGHT, bottom: raised ? 'calc(6rem + env(safe-area-inset-bottom))' : 'calc(1rem + env(safe-area-inset-bottom))' }}
      className="fixed z-20 flex min-h-12 items-center gap-1 rounded-full border-2 border-heading bg-surface px-4 font-extrabold text-heading shadow-lg active:translate-y-0.5"
    >
      <span aria-hidden="true">🤖</span> Tanya AI
    </button>
  )
}
