import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { AlertTriangle, Sparkles } from "lucide-react";
import api from "../api";
import { PageHeader, Card, Btn } from "./ui";

const STATS = [
  { key: "productos", label: "Productos" },
  { key: "recetas", label: "Recetas" },
  { key: "empleados_activos", label: "Personal activo" },
  { key: "valor_inventario", label: "Valor inventario", money: true },
  { key: "productos_bajo_minimo", label: "Bajo mínimo" },
  { key: "compras_pendientes", label: "Compras pendientes" },
];

export default function Panel({ onNavigate }) {
  const [d, setD] = useState(null);

  useEffect(() => {
    api.get("/dashboard").then((r) => setD(r.data)).catch(() => {});
  }, []);

  return (
    <div className="p-6 md:p-10 max-w-[1200px]">
      <PageHeader eyebrow="GPS5.5 OS" title="Panel">
        <Btn testid="panel-ask-parrake" onClick={() => onNavigate("parrake")}>
          <Sparkles size={14} /> Preguntar a PARRAKE
        </Btn>
      </PageHeader>

      <div className="grid grid-cols-2 md:grid-cols-3 gap-4" data-testid="panel-stats">
        {STATS.map((s, i) => (
          <motion.div
            key={s.key}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05 }}
          >
            <Card>
              <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">{s.label}</div>
              <div className="mt-3 font-serif text-4xl text-foreground">
                {d ? (s.money ? `${d[s.key]} €` : d[s.key]) : "—"}
              </div>
            </Card>
          </motion.div>
        ))}
      </div>

      {d?.alertas?.length > 0 && (
        <Card className="mt-6 border-primary/30 bg-primary/5">
          <div className="mb-3 flex items-center gap-2 font-mono text-xs uppercase tracking-[0.2em] text-primary">
            <AlertTriangle size={14} /> Alertas de stock
          </div>
          <ul className="space-y-2">
            {d.alertas.map((a, i) => (
              <li key={i} className="font-mono text-sm text-foreground/80">— {a}</li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
