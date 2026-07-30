import { useRef } from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import { MaskedLines } from "./Reveal";
import { ArrowDown } from "lucide-react";

const HERO_IMG =
  "https://images.unsplash.com/photo-1621494547944-5ddbc84514b2?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NTY2Nzh8MHwxfHNlYXJjaHwzfHxmaW5lJTIwZGluaW5nJTIwY2hlZiUyMGRhcmslMjBraXRjaGVufGVufDB8fHx8MTc4NTM3Nzc1Nnww&ixlib=rb-4.1.0&q=85";

export default function Hero() {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], ["0%", "28%"]);
  const scale = useTransform(scrollYProgress, [0, 1], [1, 1.15]);
  const overlayOpacity = useTransform(scrollYProgress, [0, 1], [0.3, 0.85]);
  const textY = useTransform(scrollYProgress, [0, 1], ["0%", "-30%"]);

  return (
    <section ref={ref} id="top" data-testid="hero-section" className="relative h-[100svh] min-h-[640px] overflow-hidden">
      {/* Parallax image */}
      <motion.div style={{ y, scale }} className="absolute inset-0 -z-10">
        <img src={HERO_IMG} alt="Cocina de alta cocina" className="h-full w-full object-cover" />
      </motion.div>
      <motion.div style={{ opacity: overlayOpacity }} className="absolute inset-0 -z-10 bg-background" />
      <div className="absolute inset-0 -z-10 bg-gradient-to-t from-background via-background/60 to-background/10" />

      <motion.div
        style={{ y: textY }}
        className="relative z-10 mx-auto max-w-[1400px] h-full px-6 md:px-10 flex flex-col justify-end pb-16 md:pb-24"
      >
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2, duration: 1 }}
          className="mb-8 flex items-center gap-3"
        >
          <span className="h-px w-10 bg-primary" />
          <span className="font-mono text-[10px] md:text-xs uppercase tracking-[0.35em] text-primary">
            v0.0.1 Alpha — por Leo Minaya
          </span>
        </motion.div>

        <MaskedLines
          delay={0.35}
          className="font-serif text-foreground tracking-tighter leading-[0.86]"
          lineClassName="text-6xl sm:text-7xl md:text-8xl lg:text-[8.5vw]"
          lines={["El sistema operativo", "que piensa como tu"]}
        />
        <MaskedLines
          delay={0.7}
          className="font-serif italic text-primary tracking-tighter leading-[0.86] mt-1"
          lineClassName="text-6xl sm:text-7xl md:text-8xl lg:text-[8.5vw]"
          lines={["negocio."]}
        />

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1.2, duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
          className="mt-8 md:mt-10 flex flex-col md:flex-row md:items-end gap-6 md:justify-between"
        >
          <p className="max-w-md text-base md:text-lg text-foreground/75 leading-relaxed">
            GPS5.5 OS unifica inventario, recetas, cocina, compras y personal — y lo dirige{" "}
            <span className="text-foreground">PARRAKE</span>, tu asistente de IA que responde con datos reales.
          </p>
          <div className="flex items-center gap-4">
            <a
              href="#waitlist"
              data-testid="hero-cta-primary"
              className="group font-mono text-xs uppercase tracking-[0.2em] px-7 py-4 rounded-full bg-primary text-primary-foreground hover:bg-primary/90 transition-colors duration-300"
            >
              Únete a la lista Alpha
            </a>
            <a
              href="#modulos"
              data-testid="hero-cta-secondary"
              className="font-mono text-xs uppercase tracking-[0.2em] text-muted-foreground hover:text-foreground transition-colors duration-300"
            >
              Ver módulos
            </a>
          </div>
        </motion.div>
      </motion.div>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.6, duration: 1 }}
        className="absolute bottom-6 right-6 md:right-10 z-10 flex items-center gap-2 text-muted-foreground"
      >
        <span className="font-mono text-[10px] uppercase tracking-[0.3em]">Scroll</span>
        <ArrowDown size={14} className="animate-bounce" />
      </motion.div>
    </section>
  );
}
