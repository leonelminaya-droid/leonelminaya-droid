const ITEMS = [
  "INVENTARIO",
  "RECETAS",
  "COCINA",
  "COMPRAS",
  "PERSONAL",
  "INFORMES",
  "TPV",
  "PARRAKE AI",
];

export default function Marquee() {
  const loop = [...ITEMS, ...ITEMS];
  return (
    <div
      data-testid="marquee"
      className="border-y border-border bg-muted/30 py-5 md:py-6 overflow-hidden marquee-mask"
    >
      <div className="flex w-max animate-marquee">
        {loop.map((item, i) => (
          <span key={i} className="flex items-center">
            <span className="font-mono text-sm md:text-base tracking-[0.25em] text-foreground/70 px-6 md:px-10">
              {item}
            </span>
            <span className="h-1.5 w-1.5 rounded-full bg-primary" />
          </span>
        ))}
      </div>
    </div>
  );
}
