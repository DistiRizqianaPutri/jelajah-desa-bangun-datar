// Asisten Belajar mengambang ("Tanya AI"), revisi dosen. Memakai /api/tutor mode "chat".
// Hanya data soal yang dikirim; nama, kelas, dan kode siswa tidak pernah masuk payload.
import { tutorPayload } from './tutor.js'

export const MAX_CHAT_PER_DAY = 20
export const HISTORY_LIMIT = 6
export const GENERAL_CTX = 'umum'

/** Tanggal lokal YYYY-MM-DD (jatah tanya kembali setiap hari). */
export function dayStamp(date = new Date()) {
  const pad = (n) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

/** userId = UUID Supabase (bukan nama). */
export const chatCountKey = (userId, date = new Date()) => `geolangkah:chat:${userId ?? 'tamu'}:${dayStamp(date)}`

export function readChatCount(storage, userId, date) {
  const n = Number(storage?.getItem(chatCountKey(userId, date)))
  return Number.isFinite(n) && n > 0 ? n : 0
}

export function writeChatCount(storage, userId, n, date) {
  storage?.setItem(chatCountKey(userId, date), String(n))
}

/** 6 pesan terakhir dari konteks yang sama (langkah sekarang atau umum) → {role, content}. */
export function recentHistory(messages, ctx) {
  return messages
    .filter((m) => m.ctx === ctx)
    .slice(-HISTORY_LIMIT)
    .map(({ role, content }) => ({ role, content }))
}

/** Isi permintaan chat. Tanpa langkah → mode umum (peta/hasil). */
export function chatPayload({ step = null, record = null, question, askedInStep = 0, used = 0, history = [] }) {
  const base = step ? tutorPayload(step, record, question, askedInStep) : { phase: GENERAL_CTX, question: question.trim().slice(0, 300), asked: 0, hint_level: 0 }
  return { ...base, mode: 'chat', used, history: history.slice(-HISTORY_LIMIT) }
}
