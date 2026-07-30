import { useState, useEffect, useRef } from "react";
import { motion, useInView } from "framer-motion";
import { Reveal } from "./Reveal";
import { Sparkles, CornerDownLeft } from "lucide-react";

const CONVO = [
  { role: "user", text: "¿Qué puedo cocinar hoy con lo que tengo?" },
  {
    role: "parrake",
    text:
      "Con el stock actual puedes producir 3 recetas:\n  · Risotto de setas ........ 12 raciones\n  · Tartar de atún .......... 6 raciones\n  · Crema de calabaza ....... 18 raciones\nTe falta nata para el Alfredo (mínimo 2 L).",
  },
  { role: "user", text: "¿Y qué debería reponer esta semana?" },
  {
    role: "parrake",
    text:
      "3 productos bajo mínimo:\n  · Nata 35% ....... 0.4/2.0 L\n  · Tomate rama .... 1.2/5.0 kg\n  · Aceite AOVE .... 2/8 uds\nHe preparado un pedido borrador para tu proveedor habitual.",
  },
];

function useTypewriter(text, active, speed = 12) {
  const [out, setOut] = useState("");
  useEffect(() => {
    if (!active) return;
    setOut("");
    let i = 0;
    const id = setInterval(() => {
      i++;
      setOut(text.slice(0, i));
      if (i >= text.length) clearInterval(id);
    }, speed);
    return () => clearInterval(id);
  }, [text, active, speed]);
  return out;
}

function ChatLine({ msg, active }) {
  const isUser = msg.role === "user";
  const typed = useTypewriter(msg.text, active && !isUser);
  const content = isUser ? msg.text : typed;
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={active ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: 0.5 }}
      className={`flex ${isUser ? "justify-end" : "justify-start"}`}
    >
      <div
        className={`max-w-[85%] rounded-xl px-4 py-3 font-mono text-xs md:text-sm leading-relaxed whitespace-pre-wrap ${
          isUser
            ? "bg-muted text-foreground/90 rounded-br-sm"
            : "bg-primary/10 border border-primary/30 text-foreground rounded-bl-sm"
        }`}
      >
        {!isUser && (
          <span className="mb-1 flex items-center gap-1.5 text-primary text-[10px] uppercase tracking-[0.25em]">
            <Sparkles size={11} /> PARRAKE
          </span>
        )}
        {content}
        {!isUser && active && content.length < msg.text.length && (
          <span className="cursor-blink">▋</span>
        )}
      </div>
    </motion.div>
  );
}

export default function ParrakeAI() {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: "-120px" });
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (!inView) return;
    const delays = [0, 900, 3200, 4200];
    const timers = delays.map((d, i) => setTimeout(() => setStep(i + 1), d));
    return () => timers.forEach(clearTimeout);
  }, [inView]);

  return (
    <section id="parrake" data-testid="parrake-section" className="relative py-24 md:py-40 overflow-hidden">
      {/* Spotlight */}
      <div className="pointer-events-none absolute left-1/2 top-1/3 -z-0 h-[600px] w-[600px] -translate-x-1/2 rounded-full bg-primary/20 blur-[140px]" />

      <div className="relative z-10 mx-auto max-w-[1400px] px-6 md:px-10 grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16 items-center">
        <Reveal>
          <span className="font-mono text-xs uppercase tracking-[0.3em] text-primary">El asistente</span>
          <h2 className="mt-6 font-serif text-5xl sm:text-6xl lg:text-7xl tracking-tight leading-[0.92] text-foreground">
            Habla con <span className="italic text-primary">PARRAKE</span>.
          </h2>
          <p className="mt-8 text-base md:text-lg text-muted-foreground leading-relaxed max-w-md">
            Pregúntale en lenguaje natural. PARRAKE consulta tu inventario, tus recetas y tus compras en el momento —
            sin dashboards, sin filtros, sin fórmulas.
          </p>
          <ul className="mt-8 space-y-3 font-mono text-sm text-foreground/70">
            <li className="flex items-center gap-3"><span className="h-1.5 w-1.5 rounded-full bg-primary" /> Responde con datos reales, no plantillas</li>
            <li className="flex items-center gap-3"><span className="h-1.5 w-1.5 rounded-full bg-primary" /> Detecta faltantes y prepara pedidos</li>
            <li className="flex items-center gap-3"><span className="h-1.5 w-1.5 rounded-full bg-primary" /> Funciona sin conexión, sobre tu base de datos</li>
          </ul>
        </Reveal>

        <Reveal delay={0.1}>
          <div
            ref={ref}
            data-testid="parrake-chat"
            className="rounded-2xl border border-primary/30 bg-card/80 backdrop-blur-sm shadow-2xl shadow-primary/10 overflow-hidden"
          >
            <div className="flex items-center gap-2 border-b border-border px-4 py-3">
              <span className="h-3 w-3 rounded-full bg-destructive/70" />
              <span className="h-3 w-3 rounded-full bg-secondary/70" />
              <span className="h-3 w-3 rounded-full bg-primary/70" />
              <span className="ml-3 font-mono text-[10px] uppercase tracking-[0.25em] text-muted-foreground">
                parrake@gps55 — chat
              </span>
            </div>
            <div className="p-4 md:p-6 space-y-4 min-h-[420px] flex flex-col justify-end">
              {CONVO.map((m, i) => (
                <ChatLine key={i} msg={m} active={step > i} />
              ))}
            </div>
            <div className="border-t border-border px-4 py-3 flex items-center gap-3">
              <span className="text-primary font-mono text-sm">›</span>
              <span className="flex-1 font-mono text-xs text-muted-foreground">Escribe tu pregunta…</span>
              <CornerDownLeft size={14} className="text-muted-foreground" />
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
