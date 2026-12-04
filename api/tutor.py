"""Tutor AI (Vercel, Python) — ARSITEKTUR §9, PRD F-16, RMT.md §7.

POST /api/tutor  body JSON: {step_id, phase, title, prompt, problem, answer, student_answer,
                             hint_level, question, asked}
-> {"reply": "..."} atau {"fallback": true} (frontend lalu menampilkan petunjuk L2).

Mode "chat" (Asisten Belajar mengambang): body + {mode: "chat", used, history[≤6]}; phase boleh "umum".

Memanggil Groq (paket gratis, format OpenAI). Kunci & model hanya dari env server:
GROQ_API_KEY, GROQ_MODEL. Tidak menerima/mengirim kode atau nama siswa.
Batas gratis terlampaui (HTTP 429) / galat lain → {"fallback": true}.
"""

import json
import os
import sys
import urllib.error
import urllib.request
from http.server import BaseHTTPRequestHandler

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from _shared.tutor_core import (  # noqa: E402
    TutorError,
    build_chat_messages,
    build_messages,
    finalize,
    finalize_chat,
    validate,
    validate_chat,
)

API_URL = "https://api.groq.com/openai/v1/chat/completions"
MAX_BODY = 16000


TUTOR_MAX_TOKENS = 600  # model reasoning: token berpikir ikut terhitung
CHAT_MAX_TOKENS = 800


def _ask_ai(messages, max_tokens=TUTOR_MAX_TOKENS):
    key, model = os.environ.get("GROQ_API_KEY"), os.environ.get("GROQ_MODEL")
    # Log diagnosis (Vercel → Logs). Isi kunci TIDAK PERNAH dicetak, hanya terisi/tidak.
    _log(f"GROQ_API_KEY terisi: {bool(key)}; GROQ_MODEL: {model!r}")
    if not key or not model:
        return None
    body = {
        "model": model,
        "messages": messages,
        "max_tokens": max_tokens,
        "temperature": 0.3,
        "stream": False,
        # openai/gpt-oss-120b (model reasoning): berpikir singkat, teks berpikir tidak ikut dikirim balik.
        "reasoning_effort": "low",
        "include_reasoning": False,
    }
    req = urllib.request.Request(
        API_URL,
        method="POST",
        data=json.dumps(body).encode(),
        # User-Agent eksplisit: sebagian server menolak agen bawaan "Python-urllib".
        headers={"Authorization": f"Bearer {key}", "Content-Type": "application/json", "User-Agent": "GeoLangkah/1.0"},
    )
    try:
        with urllib.request.urlopen(req, timeout=15) as res:
            data = json.loads(res.read().decode())
        choice = data["choices"][0]
        content = choice["message"].get("content")
        if not (content or "").strip():
            _log(f"isi jawaban kosong; finish_reason: {choice.get('finish_reason')!r}")
            return None
        return content
    except urllib.error.HTTPError as err:
        try:
            detail = err.read().decode("utf-8", "replace")[:300]
        except Exception:  # noqa: BLE001 — isi respons galat opsional untuk log
            detail = ""
        _log(f"HTTPError {err.code}: {detail}")
        return None
    except (urllib.error.URLError, TimeoutError) as err:
        _log(f"{type(err).__name__}: {err}")
        return None
    except Exception as err:  # noqa: BLE001 — galat apa pun → fallback, dicatat
        _log(f"{type(err).__name__}: {err}")
        return None


def _log(message):
    print(f"[tutor] {message}", file=sys.stderr, flush=True)


def respond(raw_body):
    """(status, dict) — dipisah dari HTTP agar mudah dibaca."""
    try:
        raw = json.loads(raw_body or b"null")
        chat = isinstance(raw, dict) and raw.get("mode") == "chat"
        payload = validate_chat(raw) if chat else validate(raw)
    except (TutorError, ValueError) as err:
        return 400, {"error": str(err), "fallback": True}
    if chat:
        reply = finalize_chat(_ask_ai(build_chat_messages(payload), max_tokens=CHAT_MAX_TOKENS), payload)
    else:
        reply = finalize(_ask_ai(build_messages(payload), max_tokens=TUTOR_MAX_TOKENS), payload)
    return 200, ({"reply": reply} if reply else {"fallback": True})


class handler(BaseHTTPRequestHandler):  # noqa: N801 — nama wajib dari Vercel
    def do_POST(self):  # noqa: N802
        length = min(int(self.headers.get("Content-Length") or 0), MAX_BODY)
        status, body = respond(self.rfile.read(length))
        data = json.dumps(body, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)
