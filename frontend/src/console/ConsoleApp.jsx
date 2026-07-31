import { useState } from "react";
import { AuthProvider, useAuth } from "./AuthContext";
import { Loader2 } from "lucide-react";
import Login from "./Login";
import Sidebar from "./Sidebar";
import Panel from "./views/Panel";
import Parrake from "./views/Parrake";
import Inventario from "./views/Inventario";
import Recetas from "./views/Recetas";
import Cocina from "./views/Cocina";
import Compras from "./views/Compras";
import Personal from "./views/Personal";
import Informes from "./views/Informes";

const VIEWS = {
  panel: Panel,
  parrake: Parrake,
  inventario: Inventario,
  recetas: Recetas,
  cocina: Cocina,
  compras: Compras,
  personal: Personal,
  informes: Informes,
};

function Shell() {
  const { user } = useAuth();
  const [active, setActive] = useState("panel");

  if (user === null) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="animate-spin text-primary" />
      </div>
    );
  }
  if (!user) return <Login />;

  const View = VIEWS[active] || Panel;
  return (
    <div className="flex h-screen overflow-hidden bg-background grain">
      <Sidebar active={active} onChange={setActive} />
      <main data-testid="console-main" className="flex-1 overflow-y-auto">
        <View onNavigate={setActive} />
      </main>
    </div>
  );
}

export default function ConsoleApp() {
  return (
    <AuthProvider>
      <Shell />
    </AuthProvider>
  );
}
