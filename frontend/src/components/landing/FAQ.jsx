import { Reveal } from "./Reveal";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

const FAQS = [
  {
    q: "¿Qué es exactamente GPS5.5 OS?",
    a: "Un sistema operativo inteligente para negocios de hostelería. Reúne inventario, recetas, cocina, compras, personal, informes y TPV en un solo entorno, gobernado por el asistente de IA PARRAKE.",
  },
  {
    q: "¿Necesito conexión a internet o una API de pago?",
    a: "No. PARRAKE responde consultando directamente tu base de datos local, así que funciona sin conexión y sin claves de terceros. Opcionalmente puede conectarse a un LLM si quieres conversación libre.",
  },
  {
    q: "¿Sobre qué está construido?",
    a: "Sobre Ubuntu Server + GNOME, con un backend en Python. Está pensado para vivir en tu propio servidor y darte control total de tus datos.",
  },
  {
    q: "¿En qué versión está?",
    a: "En la 0.0.1 Alpha. Es una fase temprana: al unirte a la lista serás de los primeros en probarlo y en influir en su rumbo.",
  },
  {
    q: "¿Quién está detrás del proyecto?",
    a: "GPS5.5 OS es un proyecto oficial fundado por Leo Minaya.",
  },
];

export default function FAQ() {
  return (
    <section id="faq" data-testid="faq-section" className="relative py-24 md:py-36 border-t border-border">
      <div className="mx-auto max-w-[1400px] px-6 md:px-10 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16">
        <Reveal className="lg:col-span-4">
          <span className="font-mono text-xs uppercase tracking-[0.3em] text-primary">Preguntas</span>
          <h2 className="mt-6 font-serif text-4xl sm:text-5xl lg:text-6xl tracking-tight leading-none text-foreground">
            Lo que quieres saber.
          </h2>
        </Reveal>

        <Reveal delay={0.1} className="lg:col-span-8">
          <Accordion type="single" collapsible className="w-full" data-testid="faq-accordion">
            {FAQS.map((f, i) => (
              <AccordionItem key={i} value={`item-${i}`} className="border-border">
                <AccordionTrigger
                  data-testid={`faq-trigger-${i}`}
                  className="text-left font-serif text-xl md:text-2xl text-foreground hover:no-underline hover:text-primary transition-colors py-6"
                >
                  {f.q}
                </AccordionTrigger>
                <AccordionContent className="text-base text-muted-foreground leading-relaxed pb-6 max-w-2xl">
                  {f.a}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </Reveal>
      </div>
    </section>
  );
}
