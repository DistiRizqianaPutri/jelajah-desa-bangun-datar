import { useEffect, useRef } from 'react'

const GREETING = 'Halo! Aku Asisten Belajar. Tanyakan hal tentang keliling dan luas persegi panjang atau trapesium.'
export const LIMIT_MESSAGE = 'Jatah tanya hari ini sudah habis. Kamu hebat sudah banyak bertanya! Coba buka Petunjuk, atau lanjutkan besok.'

/**
 * Panel chat "Asisten Belajar" (tampilan saja; state di AssistantButton).
 * Layar kecil: lebar penuh menempel di bawah. Layar lebar: kartu 24rem di kanan bawah.
 */
export default function AssistantPanel({ messages, question, onQuestion, onSend, onClose, busy, left }) {
  const listRef = useRef(null)
  useEffect(() => {
    const el = listRef.current
    if (el) el.scrollTop = el.scrollHeight
  }, [messages.length, busy])

  const submit = (e) => {
    e.preventDefault()
    onSend()
  }

  return (
    <section
      role="dialog"
      aria-labelledby="assistant-title"
      className="fixed inset-x-0 bottom-0 z-30 flex max-h-[80dvh] flex-col rounded-t-card border-2 border-heading bg-surface shadow-2xl sm:inset-x-auto sm:right-4 sm:bottom-4 sm:w-96 sm:rounded-card"
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
    >
      <header className="flex items-center justify-between border-b border-surface-border px-3">
        <h2 id="assistant-title" className="font-extrabold text-heading">
          Asisten Belajar
        </h2>
        <button type="button" onClick={onClose} className="min-h-12 min-w-12 rounded-button px-2 font-extrabold text-heading underline">
          Tutup
        </button>
      </header>

      <div ref={listRef} aria-live="polite" className="flex-1 space-y-2 overflow-y-auto p-3">
        <p className="max-w-[85%] rounded-card bg-hint-bg p-2">{GREETING}</p>
        {messages.map((m, i) => (
          <p
            key={i}
            className={`max-w-[85%] rounded-card p-2 ${m.role === 'user' ? 'ml-auto bg-heading text-white' : 'bg-hint-bg'}`}
          >
            {m.content}
          </p>
        ))}
        {busy && <p className="text-text-muted">Asisten sedang berpikir…</p>}
      </div>

      {left > 0 ? (
        <form onSubmit={submit} className="space-y-1 border-t border-surface-border p-3">
          <div className="flex gap-2">
            <label className="min-w-0 flex-1">
              <span className="sr-only">Pertanyaanmu untuk Asisten Belajar</span>
              <input
                type="text"
                value={question}
                maxLength={300}
                onChange={(e) => onQuestion(e.target.value)}
                placeholder="Tulis pertanyaanmu"
                className="h-12 w-full rounded-button border-2 border-surface-border bg-white px-3 text-body focus:border-heading focus:outline-none"
              />
            </label>
            <button
              type="submit"
              disabled={busy || !question.trim()}
              className="min-h-12 rounded-button bg-linear-to-b from-primary-from to-primary-to px-4 font-extrabold text-primary-text disabled:opacity-40"
            >
              Kirim
            </button>
          </div>
          <p className="text-base text-text-muted">{`Sisa ${left} pertanyaan hari ini.`}</p>
        </form>
      ) : (
        <p className="border-t border-surface-border p-3 font-extrabold text-hint">{LIMIT_MESSAGE}</p>
      )}
    </section>
  )
}
