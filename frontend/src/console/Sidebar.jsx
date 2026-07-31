import { LayoutDashboard, Sparkles, Package, ChefHat, Flame, ShoppingCart, Users, BarChart3, LogOut } from "lucide-react";
import { useAuth } from "./AuthContext";

const NAV = [
  { id: "panel", label: "Panel", icon: LayoutDashboard },
  { id: "parrake", label: "PARRAKE", icon: Sparkles },
  { id: "inventario", label: "Inventario", icon: Package },
  { id: "recetas", label: "Recetas", icon: ChefHat },
  { id: "cocina", label: "Cocina", icon: Flame },
  { id: "compras", label: "Compras", icon: ShoppingCart },
  { id: "personal", label: "Personal", icon: Users },
  { id: "informes", label: "Informes", icon: BarChart3 },
];

export default function Sidebar({ active, onChange }) {
  const { user, logout } = useAuth();
  return (
    <aside data-testid="console-sidebar" className="flex h-screen w-16 md:w-60 flex-col border-r border-border bg-card/50 backdrop-blur">
      <div className="flex items-center gap-2 px-4 md:px-6 h-16 border-b border-border">
        <span className="font-serif text-2xl text-foreground">PARRAKE</span>
      </div>

      <nav className="flex-1 py-4 space-y-1 px-2 md:px-3">
        {NAV.map((n) => {
          const Icon = n.icon;
          const is = active === n.id;
          return (
            <button
              key={n.id}
              data-testid={`nav-${n.id}`}
              onClick={() => onChange(n.id)}
              className={`group flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left transition-colors ${
                is ? "bg-primary/15 text-primary" : "text-muted-foreground hover:bg-muted hover:text-foreground"
              }`}
            >
              <Icon size={18} strokeWidth={1.75} />
              <span className="hidden md:block font-mono text-xs uppercase tracking-[0.15em]">{n.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="border-t border-border p-3">
        <div className="hidden md:block px-2 pb-2 font-mono text-[10px] text-muted-foreground truncate">
          {user?.nombre || user?.usuario}
        </div>
        <button
          data-testid="logout-btn"
          onClick={logout}
          className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
        >
          <LogOut size={18} strokeWidth={1.75} />
          <span className="hidden md:block font-mono text-xs uppercase tracking-[0.15em]">Salir</span>
        </button>
      </div>
    </aside>
  );
}
