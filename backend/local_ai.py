"""IA 100% local: Ollama (chat + visión) · faster-whisper (STT) · Piper (TTS).

Se activa con AI_MODE=local en el entorno del backend.
Todas las dependencias se importan de forma perezosa para no romper otros entornos.
"""
import os
import json
import asyncio
import subprocess
import tempfile
import uuid

import httpx


# ------------------------------------------------------------------ Config
OLLAMA_URL = os.environ.get("OLLAMA_URL", "http://127.0.0.1:11434")
OLLAMA_CHAT_MODEL = os.environ.get("OLLAMA_CHAT_MODEL", "qwen2.5:7b-instruct")
OLLAMA_VISION_MODEL = os.environ.get("OLLAMA_VISION_MODEL", "llava:7b")

PIPER_BIN = os.environ.get("PIPER_BIN", "piper")
PIPER_VOICE = os.environ.get("PIPER_VOICE", "/opt/parrake-web/voices/es_AR-daniela-high.onnx")

WHISPER_MODEL = os.environ.get("WHISPER_MODEL", "small")
WHISPER_LANG = os.environ.get("WHISPER_LANG", "es")

_SYSTEM = (
    "Eres PARRAKE, el asistente de IA de GPS5.5 OS para negocios de hostelería. "
    "Respondes siempre en español, en frases cortas y prácticas. "
    "Usas los datos reales del negocio que te doy para responder sobre stock, recetas, "
    "faltantes, compras, personal e informes. No uses emojis."
)


def _messages(context: str, message: str):
    return [
        {"role": "system", "content": f"{_SYSTEM}\n\n=== DATOS ACTUALES ===\n{context}\n=== FIN ==="},
        {"role": "user", "content": message},
    ]


# ------------------------------------------------------------------ Chat (Ollama)
async def chat_reply(session_id: str, message: str, context: str) -> str:
    payload = {"model": OLLAMA_CHAT_MODEL, "messages": _messages(context, message), "stream": False}
    async with httpx.AsyncClient(timeout=180) as client:
        r = await client.post(f"{OLLAMA_URL}/api/chat", json=payload)
        r.raise_for_status()
        data = r.json()
        return (data.get("message") or {}).get("content", "").strip()


async def chat_stream(session_id: str, message: str, context: str):
    payload = {"model": OLLAMA_CHAT_MODEL, "messages": _messages(context, message), "stream": True}
    async with httpx.AsyncClient(timeout=None) as client:
        async with client.stream("POST", f"{OLLAMA_URL}/api/chat", json=payload) as r:
            r.raise_for_status()
            async for line in r.aiter_lines():
                if not line:
                    continue
                try:
                    obj = json.loads(line)
                except json.JSONDecodeError:
                    continue
                piece = (obj.get("message") or {}).get("content", "")
                if piece:
                    yield piece
                if obj.get("done"):
                    break


# ------------------------------------------------------------------ Visión (Ollama llava/llama3.2-vision)
async def vision_reply(session_id: str, prompt: str, image_base64: str, context: str) -> str:
    text = prompt or "¿Qué ves en esta imagen? Descríbelo para un negocio de hostelería."
    payload = {
        "model": OLLAMA_VISION_MODEL,
        "messages": [
            {"role": "system", "content": _SYSTEM + "\n\n=== DATOS ===\n" + context},
            {"role": "user", "content": text, "images": [image_base64]},
        ],
        "stream": False,
    }
    async with httpx.AsyncClient(timeout=240) as client:
        r = await client.post(f"{OLLAMA_URL}/api/chat", json=payload)
        r.raise_for_status()
        data = r.json()
        return (data.get("message") or {}).get("content", "").strip()


# ------------------------------------------------------------------ STT (faster-whisper)
_whisper_model = None


def _load_whisper():
    global _whisper_model
    if _whisper_model is None:
        from faster_whisper import WhisperModel  # lazy import
        _whisper_model = WhisperModel(WHISPER_MODEL, device="cpu", compute_type="int8")
    return _whisper_model


async def transcribe_audio(audio_bytes: bytes, ext: str = "webm") -> str:
    ext = (ext or "webm").lstrip(".").lower()
    path = os.path.join(tempfile.gettempdir(), f"parrake_{uuid.uuid4().hex}.{ext}")
    with open(path, "wb") as f:
        f.write(audio_bytes)
    try:
        def run():
            model = _load_whisper()
            segments, _info = model.transcribe(path, language=WHISPER_LANG, vad_filter=True)
            return "".join(s.text for s in segments).strip()
        return await asyncio.to_thread(run)
    finally:
        try:
            os.remove(path)
        except OSError:
            pass


# ------------------------------------------------------------------ TTS (Piper)
async def synthesize(text: str, voice: str = "nova") -> bytes:
    """Genera audio WAV con Piper. Devuelve bytes WAV (el frontend lo reproduce igual)."""
    clean = (text or "").strip()[:4096]
    if not clean:
        return b""
    voice_path = os.environ.get("PIPER_VOICE", PIPER_VOICE)

    def run() -> bytes:
        proc = subprocess.Popen(
            [PIPER_BIN, "--model", voice_path, "--output_raw"],
            stdin=subprocess.PIPE,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
        )
        raw, err = proc.communicate(input=clean.encode("utf-8"), timeout=60)
        if proc.returncode != 0:
            raise RuntimeError(f"Piper falló: {err.decode('utf-8', 'ignore')[:300]}")
        # raw es PCM s16le mono 22050 Hz; lo envolvemos en WAV
        import wave, io
        buf = io.BytesIO()
        with wave.open(buf, "wb") as w:
            w.setnchannels(1)
            w.setsampwidth(2)
            w.setframerate(22050)
            w.writeframes(raw)
        return buf.getvalue()

    return await asyncio.to_thread(run)
