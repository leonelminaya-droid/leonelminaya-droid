import { Reveal } from "./Reveal";

export default function Footer() {
  return (
    <footer data-testid="footer" className="relative overflow-hidden border-t border-border pt-24 md:pt-32 pb-10">
      <div className="mx-auto max-w-[1400px] px-6 md:px-10">
        <Reveal>
          <a
            href="#waitlist"
            data-testid="footer-cta"
            className="block font-serif text-[16vw] leading-[0.85] tracking-tighter text-foreground hover:text-primary transition-colors duration-500"
          >
            GPS5.5
          </a>
        </Reveal>

        <div className="mt-16 grid grid-cols-1 md:grid-cols-12 gap-10 border-t border-border pt-10">
          <div className="md:col-span-5">
            <p className="max-w-sm text-muted-foreground leading-relaxed">
              El sistema operativo inteligente para negocios de hostelería. Piensa contigo, no por ti.
            </p>
          </div>

          <div className="md:col-span-3 md:col-start-8">
            <span className="font-mono text-[10px] uppercase tracking-[0.3em] text-muted-foreground">Navegación</span>
            <ul className="mt-5 space-y-3">
              {[
                ["Módulos", "#modulos"],
                ["PARRAKE", "#parrake"],
                ["Manifiesto", "#manifiesto"],
                ["FAQ", "#faq"],
              ].map(([l, h]) => (
                <li key={h}>
                  <a href={h} className="text-foreground/70 hover:text-primary transition-colors">{l}</a>
                </li>
              ))}
            </ul>
          </div>

          <div className="md:col-span-2">
            <span className="font-mono text-[10px] uppercase tracking-[0.3em] text-muted-foreground">Proyecto</span>
            <ul className="mt-5 space-y-3 font-mono text-sm text-foreground/70">
              <li>v0.0.1 Alpha</li>
              <li>Ubuntu + GNOME</li>
              <li>Fundador: Leo Minaya</li>
            </ul>
          </div>
        </div>

        <div className="mt-14 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 border-t border-border pt-8">
          <span className="font-mono text-[10px] uppercase tracking-[0.25em] text-muted-foreground">
            © {new Date().getFullYear()} GPS5.5 OS — Proyecto oficial
          </span>
          <span className="font-mono text-[10px] uppercase tracking-[0.25em] text-muted-foreground">
            Diseñado con intención · Hecho para la cocina real
          </span>
        </div>
      </div>
    </footer>
  );
}
