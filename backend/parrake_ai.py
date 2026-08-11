"""Cerebro de PARRAKE — IA (chat, visión, transcripción) vía Emergent LLM key."""
import os
import uuid
import tempfile
from pathlib import Path
from emergentintegrations.llm.chat import LlmChat, UserMessage, ImageContent
from emergentintegrations.llm.openai.speech_to_text import OpenAISpeechToText
from emergentintegrations.llm.openai.text_to_speech import OpenAITextToSpeech

MODEL_PROVIDER = "anthropic"
MODEL_NAME = "claude-sonnet-4-6"


def _key() -> str:
    return os.environ["EMERGENT_LLM_KEY"]


def _system_prompt(context: str) -> str:
    return (
        "Eres PARRAKE, el asistente de IA de GPS5.5 OS, un sistema operativo para negocios "
        "de hostelería. Respondes SIEMPRE en español, de forma breve, cálida y práctica. "
        "Usas los datos reales del negocio que te doy a continuación para responder sobre "
        "stock, recetas que se pueden cocinar, faltantes, compras, personal e informes. "
        "No uses emojis. Usa listas simples con guiones y frases cortas. "
        "Tu voz al hablar la configura la aplicación (actualmente una voz de mujer en español); "
        "si te preguntan por tu voz o por hablar como mujer, responde que ya lo estás haciendo y que "
        "pueden activar o silenciar el sonido con el botón 'Voz'. "
        "Si te preguntan algo fuera de los datos, responde con sentido común de hostelería.\n\n"
        f"=== DATOS ACTUALES DEL NEGOCIO ===\n{context}\n=== FIN DE LOS DATOS ==="
    )


def _chat(session_id: str, context: str) -> LlmChat:
    return LlmChat(
        api_key=_key(),
        session_id=session_id,
        system_message=_system_prompt(context),
    ).with_model(MODEL_PROVIDER, MODEL_NAME)


async def chat_reply(session_id: str, message: str, context: str) -> str:
    chat = _chat(session_id or str(uuid.uuid4()), context)
    return await chat.send_message(UserMessage(text=message))


async def chat_stream(session_id: str, message: str, context: str):
    """Async generator que emite fragmentos de texto según se generan."""
    chat = _chat(session_id or str(uuid.uuid4()), context)
    acc = ""
    async for delta in chat.stream_message(UserMessage(text=message)):
        content = getattr(delta, "content", None)
        if not content:
            continue
        # Algunos proveedores repiten el mensaje completo en un delta final.
        if content == acc or (acc and content.strip() == acc.strip()):
            continue
        acc += content
        yield content


async def vision_reply(session_id: str, prompt: str, image_base64: str, context: str) -> str:
    chat = _chat(session_id or str(uuid.uuid4()), context)
    msg = UserMessage(
        text=prompt or "¿Qué ves en esta imagen? Descríbelo para un negocio de hostelería.",
        file_contents=[ImageContent(image_base64=image_base64)],
    )
    return await chat.send_message(msg)


async def transcribe_audio(audio_bytes: bytes, ext: str = "webm") -> str:
    ext = (ext or "webm").lstrip(".").lower()
    if ext not in {"mp3", "mp4", "mpeg", "mpga", "m4a", "wav", "webm"}:
        ext = "webm"
    tmp_path = os.path.join(tempfile.gettempdir(), f"parrake_{uuid.uuid4().hex}.{ext}")
    with open(tmp_path, "wb") as f:
        f.write(audio_bytes)
    try:
        stt = OpenAISpeechToText(api_key=_key())
        result = await stt.transcribe(file=Path(tmp_path), model="whisper-1", response_format="json")
        if isinstance(result, dict):
            return result.get("text", "")
        return getattr(result, "text", str(result))
    except Exception as e:
        # Whisper rejects audio < 0.1s or silence -- surface as empty text (200)
        msg = str(e).lower()
        if "too short" in msg or "minimum audio length" in msg or "silent" in msg:
            return ""
        raise
    finally:
        try:
            os.remove(tmp_path)
        except OSError:
            pass


FEMALE_VOICES = {"nova", "shimmer", "coral", "sage"}


async def synthesize(text: str, voice: str = "nova") -> bytes:
    """Genera audio (mp3) con voz de mujer usando OpenAI TTS vía Emergent key."""
    if voice not in FEMALE_VOICES:
        voice = "nova"
    clean = (text or "").strip()[:4096]
    if not clean:
        return b""
    tts = OpenAITextToSpeech(api_key=_key())
    return await tts.generate_speech(text=clean, voice=voice, model="tts-1", response_format="mp3")


# ------------------------------------------------------------------ AI_MODE dispatch
def tts_media_type() -> str:
    """Devuelve el Content-Type del audio de TTS según el modo activo."""
    return "audio/wav" if os.environ.get("AI_MODE", "emergent").lower() == "local" else "audio/mpeg"


if os.environ.get("AI_MODE", "emergent").lower() == "local":
    import local_ai as _local  # noqa: E402
    chat_reply = _local.chat_reply          # type: ignore
    chat_stream = _local.chat_stream        # type: ignore
    vision_reply = _local.vision_reply      # type: ignore
    transcribe_audio = _local.transcribe_audio  # type: ignore
    synthesize = _local.synthesize          # type: ignore
