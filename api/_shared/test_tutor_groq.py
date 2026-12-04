"""Panggilan ke Groq (paket gratis) — tanpa jaringan: urlopen dipalsukan."""

import io
import json
import urllib.error

import pytest

from api import tutor

MESSAGES = [{"role": "system", "content": "aturan"}, {"role": "user", "content": "tanya"}]


class FakeResponse(io.BytesIO):
    def __enter__(self):
        return self

    def __exit__(self, *exc):
        return False


@pytest.fixture
def env(monkeypatch):
    monkeypatch.setenv("GROQ_API_KEY", "kunci-uji")
    monkeypatch.setenv("GROQ_MODEL", "model-uji")
    monkeypatch.delenv("DEEPSEEK_API_KEY", raising=False)


def test_request_goes_to_groq(env, monkeypatch):
    seen = {}

    def fake_urlopen(req, timeout):
        seen["url"], seen["headers"] = req.full_url, dict(req.header_items())
        seen["body"], seen["timeout"] = json.loads(req.data), timeout
        return FakeResponse(json.dumps({"choices": [{"message": {"content": "Sisi mana yang sejajar?"}}]}).encode())

    monkeypatch.setattr(tutor.urllib.request, "urlopen", fake_urlopen)
    assert tutor._ask_ai(MESSAGES, max_tokens=180) == "Sisi mana yang sejajar?"
    assert seen["url"] == "https://api.groq.com/openai/v1/chat/completions"
    assert seen["headers"]["Authorization"] == "Bearer kunci-uji"
    assert seen["headers"]["User-agent"] == "GeoLangkah/1.0"
    assert seen["body"]["model"] == "model-uji" and seen["body"]["max_tokens"] == 180
    assert seen["body"]["messages"] == MESSAGES
    assert "thinking" not in seen["body"]


@pytest.mark.parametrize("missing", ["GROQ_API_KEY", "GROQ_MODEL"])
def test_missing_env_returns_none(env, monkeypatch, missing):
    monkeypatch.delenv(missing)
    monkeypatch.setattr(tutor.urllib.request, "urlopen", lambda *a, **k: pytest.fail("tidak boleh memanggil API"))
    assert tutor._ask_ai(MESSAGES) is None


def test_logs_diagnosis_without_key(env, monkeypatch, capsys):
    def denied(req, timeout):
        raise urllib.error.HTTPError(req.full_url, 401, "Unauthorized", {}, io.BytesIO(b'{"error":{"message":"Invalid API Key"}}'))

    monkeypatch.setattr(tutor.urllib.request, "urlopen", denied)
    assert tutor._ask_ai(MESSAGES) is None
    err = capsys.readouterr().err
    assert "[tutor] GROQ_API_KEY terisi: True; GROQ_MODEL: 'model-uji'" in err
    assert "[tutor] HTTPError 401: " in err and "Invalid API Key" in err
    assert "kunci-uji" not in err

    monkeypatch.setattr(tutor.urllib.request, "urlopen", lambda req, timeout: FakeResponse(b"{}"))
    assert tutor._ask_ai(MESSAGES) is None
    assert "[tutor] KeyError" in capsys.readouterr().err


def test_rate_limit_falls_back(env, monkeypatch):
    def limited(req, timeout):
        raise urllib.error.HTTPError(req.full_url, 429, "Too Many Requests", {}, io.BytesIO(b"{}"))

    monkeypatch.setattr(tutor.urllib.request, "urlopen", limited)
    assert tutor._ask_ai(MESSAGES) is None
    payload = {"mode": "chat", "phase": "umum", "question": "Apa itu luas?", "used": 0}
    assert tutor.respond(json.dumps(payload).encode()) == (200, {"fallback": True})
