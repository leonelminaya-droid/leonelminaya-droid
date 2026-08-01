import { useState, useRef, useEffect } from "react";
import { toast } from "sonner";
import { Send, Mic, Square, Volume2, VolumeX, Camera, Sparkles, Loader2 } from "lucide-react";
import api, { getToken } from "../api";
import { PageHeader, Btn } from "./ui";
import VisionPanel from "./VisionPanel";

const BACKEND = process.env.REACT_APP_BACKEND_URL;
const VOICES = [
  { id: "nova", label: "Nova" },
  { id: "shimmer", label: "Shimmer" },
  { id: "coral", label: "Coral" },
  { id: "sage", label: "Sage" },
];

export default function Parrake() {
  const [messages, setMessages] = useState([
    { role: "parrake", text: "Hola, soy PARRAKE. Pregúntame por tu stock, qué puedes cocinar hoy o qué te falta reponer." },
  ]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [recording, setRecording] = useState(false);
  const [speakOn, setSpeakOn] = useState(true);
  const [voice, setVoice] = useState("nova");
  const [showVision, setShowVision] = useState(false);
  const sessionRef = useRef("");
  const scrollRef = useRef(null);
  const mediaRef = useRef(null);
  const chunksRef = useRef([]);
  const speakOnRef = useRef(true);
  const voiceRef = useRef("nova");
  const abortRef = useRef(null);
  const audioRef = useRef(null);

  useEffect(() => { speakOnRef.current = speakOn; }, [speakOn]);
  useEffect(() => { voiceRef.current = voice; }, [voice]);
  useEffect(() => () => { abortRef.current?.abort(); stopAudio(); }, []);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, sending]);

  const stopAudio = () => {
    if (audioRef.current) { try { audioRef.current.pause(); } catch { /* noop */ } audioRef.current = null; }
  };

  const playTTS = async (text) => {
    if (!speakOnRef.current) return;
    const clean = (text || "").replace(/[#*_`>|~]/g, " ").replace(/\s+/g, " ").trim();
    if (!clean) return;
    try {
      const res = await fetch(`${BACKEND}/api/parrake/tts`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${getToken()}` },
        body: JSON.stringify({ text: clean.slice(0, 4096), voice: voiceRef.current }),
      });
      if (!res.ok) return;
      const blob = await res.blob();
      if (!speakOnRef.current) return;
      stopAudio();
      const a = new Audio(URL.createObjectURL(blob));
      audioRef.current = a;
      a.play().catch(() => {});
    } catch { /* noop */ }
  };

  const send = async (text) => {
    const msg = (text ?? input).trim();
    if (!msg || sending) return;
    setMessages((m) => [...m, { role: "user", text: msg }, { role: "parrake", text: "" }]);
    setInput("");
    setSending(true);
    stopAudio();
    abortRef.current?.abort();
    const ac = new AbortController();
    abortRef.current = ac;

    let buffer = "";
    const appendDelta = (d) => {
      buffer += d;
      setMessages((m) => { const c = [...m]; c[c.length - 1] = { role: "parrake", text: buffer }; return c; });
    };

    try {
      const res = await fetch(`${BACKEND}/api/parrake/chat/stream`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${getToken()}` },
        body: JSON.stringify({ message: msg, session_id: sessionRef.current }),
        signal: ac.signal,
      });
      if (!res.ok || !res.body) throw new Error("stream unavailable");
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let sse = "";
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        sse += decoder.decode(value, { stream: true });
        const parts = sse.split("\n\n");
        sse = parts.pop();
        for (const p of parts) {
          const line = p.replace(/^data:\s?/, "").trim();
          if (!line) continue;
          try {
            const data = JSON.parse(line);
            if (data.session_id) sessionRef.current = data.session_id;
            if (data.delta) appendDelta(data.delta);
          } catch { /* partial */ }
        }
      }
      playTTS(buffer);
    } catch (err) {
      if (err?.name === "AbortError") { setSending(false); return; }
      try {
        const { data } = await api.post("/parrake/chat", { message: msg, session_id: sessionRef.current });
        sessionRef.current = data.session_id;
        setMessages((m) => { const c = [...m]; c[c.length - 1] = { role: "parrake", text: data.reply }; return c; });
        playTTS(data.reply);
      } catch {
        setMessages((m) => { const c = [...m]; c[c.length - 1] = { role: "parrake", text: "No pude responder ahora mismo." }; return c; });
      }
    } finally {
      setSending(false);
    }
  };

  const toggleMic = async () => {
    if (recording) { mediaRef.current?.stop(); return; }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream);
      mediaRef.current = mr;
      chunksRef.current = [];
      mr.ondataavailable = (e) => e.data.size && chunksRef.current.push(e.data);
      mr.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        setRecording(false);
        const blob = new Blob(chunksRef.current, { type: "audio/webm" });
        const b64 = await blobToBase64(blob);
        toast.loading("Escuchando…", { id: "tr" });
        try {
          const { data } = await api.post("/parrake/transcribe-body", { audio_base64: b64, format: "webm" });
          toast.dismiss("tr");
          if (data.text?.trim()) send(data.text.trim());
          else toast.error("No te he oído bien");
        } catch { toast.dismiss("tr"); toast.error("Error al transcribir"); }
      };
      mr.start();
      setRecording(true);
    } catch { toast.error("No se pudo acceder al micrófono"); }
  };

  const onVisionResult = (userLabel, reply) => {
    setMessages((m) => [...m, { role: "user", text: userLabel }, { role: "parrake", text: reply }]);
    playTTS(reply);
  };

  const toggleVoice = () => {
    setSpeakOn((s) => {
      const next = !s;
      if (!next) stopAudio();
      return next;
    });
  };

  return (
    <div className="flex flex-col h-screen">
      <div className="p-6 md:p-10 pb-0">
        <PageHeader eyebrow="Asistente IA" title="PARRAKE">
          <div className="flex flex-wrap items-center gap-2">
            <select
              data-testid="voice-select"
              value={voice}
              onChange={(e) => setVoice(e.target.value)}
              title="Voz de mujer"
              className="rounded-lg border border-border bg-card px-3 py-2.5 font-mono text-xs uppercase tracking-[0.1em] text-foreground outline-none focus:border-primary"
            >
              {VOICES.map((v) => <option key={v.id} value={v.id}>Voz · {v.label}</option>)}
            </select>
            <Btn variant="outline" testid="vision-open" onClick={() => setShowVision(true)}><Camera size={14} /> Que me vea</Btn>
            <Btn variant={speakOn ? "primary" : "outline"} testid="tts-toggle" onClick={toggleVoice}>
              {speakOn ? <Volume2 size={14} /> : <VolumeX size={14} />} Voz
            </Btn>
          </div>
        </PageHeader>
      </div>

      <div ref={scrollRef} data-testid="chat-messages" className="flex-1 overflow-y-auto px-6 md:px-10 py-4 space-y-4">
        <div className="max-w-3xl mx-auto space-y-4">
          {messages.map((m, i) => (
            <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
              <div className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                m.role === "user" ? "bg-muted text-foreground rounded-br-sm" : "bg-primary/10 border border-primary/25 text-foreground rounded-bl-sm font-mono"
              }`}>
                {m.role === "parrake" && (
                  <span className="mb-1.5 flex items-center gap-1.5 text-primary text-[10px] uppercase tracking-[0.2em]"><Sparkles size={11} /> PARRAKE</span>
                )}
                {m.text || (m.role === "parrake" && sending ? <Loader2 size={14} className="animate-spin text-primary" /> : "")}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="border-t border-border p-4 md:px-10 md:py-5">
        <div className="max-w-3xl mx-auto flex items-center gap-2">
          <button
            data-testid="mic-btn"
            onClick={toggleMic}
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition-colors ${recording ? "bg-destructive text-white animate-pulse" : "bg-muted text-foreground hover:bg-muted/70"}`}
            title="Hablar"
          >
            {recording ? <Square size={16} /> : <Mic size={18} />}
          </button>
          <input
            data-testid="chat-input"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && send()}
            placeholder="Escribe o pulsa el micro para hablar…"
            className="flex-1 rounded-full border border-input bg-background px-5 py-3 text-sm text-foreground outline-none focus:border-primary transition-colors"
          />
          <button
            data-testid="send-btn"
            onClick={() => send()}
            disabled={sending || !input.trim()}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground hover:bg-primary/90 transition-colors disabled:opacity-50"
          >
            <Send size={18} />
          </button>
        </div>
      </div>

      {showVision && <VisionPanel onClose={() => setShowVision(false)} onResult={onVisionResult} />}
    </div>
  );
}

function blobToBase64(blob) {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result.split(",")[1]);
    reader.readAsDataURL(blob);
  });
}
