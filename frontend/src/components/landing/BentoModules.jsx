import { Reveal } from "./Reveal";
import { Package, ChefHat, Flame, ShoppingCart, Users, BarChart3, CreditCard } from "lucide-react";

const IMG_INTERIOR =
  "https://images.pexels.com/photos/14803087/pexels-photo-14803087.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940";
const IMG_INGREDIENTS =
  "https://images.unsplash.com/photo-1780774450415-b6a93532fca0?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NTY2NzV8MHwxfHNlYXJjaHwzfHxtaW5pbWFsaXN0JTIwZm9vZCUyMGluZ3JlZGllbnRzJTIwZGFya3xlbnwwfHx8fDE3ODUzNzc3NTZ8MA&ixlib=rb-4.1.0&q=85";

const MODULES = [
  {
    id: "inventario",
    name: "Inventario",
    icon: Package,
    desc: "Control de stock en tiempo real con avisos de mínimos y valoración automática.",
    span: "md:col-span-5 md:row-span-2",
    image: IMG_INGREDIENTS,
  },
  {
    id: "recetas",
    name: "Recetas",
    icon: ChefHat,
    desc: "Escandallos con coste por ingrediente y por ración.",
    span: "md:col-span-4",
  },
  {
    id: "cocina",
    name: "Cocina",
    icon: Flame,
    desc: "Producir una receta descuenta el stock al instante. Sin faltantes ocultos.",
    span: "md:col-span-3 md:row-span-2",
    accent: true,
  },
  {
    id: "compras",
    name: "Compras",
    icon: ShoppingCart,
    desc: "Pedidos a proveedores que suman stock al recibirse.",
    span: "md:col-span-4",
  },
  {
    id: "personal",
    name: "Personal",
    icon: Users,
    desc: "Altas, puestos, turnos y salarios de tu equipo.",
    span: "md:col-span-4",
    image: IMG_INTERIOR,
  },
  {
    id: "informes",
    name: "Informes",
    icon: BarChart3,
    desc: "Valor de inventario, márgenes y productos bajo mínimo de un vistazo.",
    span: "md:col-span-4",
  },
  {
    id: "tpv",
    name: "TPV",
    icon: CreditCard,
    desc: "Punto de venta integrado con el resto del sistema.",
    span: "md:col-span-4",
  },
];

function ModuleCard({ m }) {
  const Icon = m.icon;
  return (
    <div
      data-testid={`module-card-${m.id}`}
      className={`group relative flex h-full flex-col justify-between overflow-hidden rounded-2xl border p-6 md:p-8 min-h-[220px] transition-colors duration-500 ${
        m.accent
          ? "border-primary/40 bg-primary/10 hover:bg-primary/15"
          : "border-border bg-card hover:border-primary/40"
      }`}
    >
      {m.image && (
        <>
          <img
            src={m.image}
            alt={m.name}
            className="absolute inset-0 h-full w-full object-cover opacity-30 group-hover:opacity-40 group-hover:scale-105 transition-all duration-700"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-background via-background/70 to-background/20" />
        </>
      )}
      <div className="relative z-10 flex items-center justify-between">
        <Icon size={26} className={m.accent ? "text-primary" : "text-secondary"} strokeWidth={1.5} />
        <span className="font-mono text-[10px] uppercase tracking-[0.25em] text-muted-foreground">
          módulo
        </span>
      </div>
      <div className="relative z-10 mt-8">
        <h3 className="font-serif text-2xl md:text-3xl tracking-tight text-foreground mb-2">{m.name}</h3>
        <p className="text-sm md:text-base text-muted-foreground leading-relaxed max-w-sm">{m.desc}</p>
      </div>
    </div>
  );
}

export default function BentoModules() {
  return (
    <section id="modulos" data-testid="modules-section" className="relative py-24 md:py-36">
      <div className="mx-auto max-w-[1400px] px-6 md:px-10">
        <Reveal className="mb-14 md:mb-20 flex flex-col md:flex-row md:items-end md:justify-between gap-6">
          <div className="max-w-2xl">
            <span className="font-mono text-xs uppercase tracking-[0.3em] text-primary">Los módulos</span>
            <h2 className="mt-6 font-serif text-4xl sm:text-5xl lg:text-6xl tracking-tight leading-none text-foreground">
              Siete piezas, un solo organismo.
            </h2>
          </div>
          <p className="max-w-sm text-base text-muted-foreground leading-relaxed">
            Cada módulo funciona solo, pero brilla cuando conversa con el resto. Así opera un negocio de verdad.
          </p>
        </Reveal>

        <div className="grid grid-cols-1 md:grid-cols-12 auto-rows-[minmax(220px,auto)] gap-4 md:gap-5">
          {MODULES.map((m, i) => (
            <Reveal key={m.id} delay={(i % 3) * 0.06} className={m.span}>
              <div className="h-full">
                <ModuleCard m={m} />
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
