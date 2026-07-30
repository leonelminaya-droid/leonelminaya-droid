import { Reveal } from "./Reveal";

const CHAPTERS = [
  {
    n: "01",
    title: "Un cerebro, no un panel más",
    body: "La mayoría del software de gestión te obliga a pensar como una base de datos. GPS5.5 invierte la lógica: hablas en tu idioma y el sistema traduce, calcula y decide contigo.",
  },
  {
    n: "02",
    title: "Todo conectado, nada disperso",
    body: "Cuando recibes una compra, el stock sube. Cuando produces una receta, el inventario baja. Cada módulo alimenta al siguiente en tiempo real — sin hojas de cálculo paralelas.",
  },
  {
    n: "03",
    title: "Datos reales, no respuestas de plantilla",
    body: "PARRAKE no improvisa. Consulta directamente tu inventario, tus recetas y tus pedidos para responder qué puedes cocinar hoy, qué falta y dónde estás perdiendo margen.",
  },
];

export default function Manifesto() {
  return (
    <section id="manifiesto" data-testid="manifesto-section" className="relative py-24 md:py-40">
      <div className="mx-auto max-w-[1400px] px-6 md:px-10">
        <Reveal className="mb-16 md:mb-28 max-w-3xl">
          <span className="font-mono text-xs uppercase tracking-[0.3em] text-primary">Manifiesto</span>
          <h2 className="mt-6 font-serif text-4xl sm:text-5xl lg:text-6xl tracking-tight leading-[1.02] text-foreground">
            Construimos un sistema operativo para la hostelería, no otra app de facturas.
          </h2>
        </Reveal>

        <div className="space-y-px">
          {CHAPTERS.map((c, i) => (
            <Reveal key={c.n} delay={i * 0.05}>
              <div className="grid grid-cols-1 md:grid-cols-12 gap-6 md:gap-10 items-start border-t border-border py-10 md:py-16 group">
                <div className="md:col-span-4">
                  <span className="font-serif text-6xl md:text-8xl text-primary/80 leading-none group-hover:text-primary transition-colors duration-500">
                    {c.n}
                  </span>
                </div>
                <div className="md:col-span-8 md:pl-6">
                  <h3 className="font-serif text-2xl md:text-4xl tracking-tight text-foreground mb-4">
                    {c.title}
                  </h3>
                  <p className="text-base md:text-lg text-muted-foreground leading-relaxed max-w-xl">
                    {c.body}
                  </p>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
