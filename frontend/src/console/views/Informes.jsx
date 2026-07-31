import { useEffect, useState } from "react";
import api from "../api";
import { PageHeader, Card } from "./ui";

export default function Informes() {
  const [d, setD] = useState(null);
  useEffect(() => {
    api.get("/informes").then((r) => setD(r.data)).catch(() => {});
  }, []);

  if (!d) return <div className="p-10 font-mono text-sm text-muted-foreground">Cargando…</div>;

  return (
    <div className="p-6 md:p-10 max-w-[1000px]">
      <PageHeader eyebrow="Análisis" title="Informes" />

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <Card><Metric label="Valor inventario" value={`${d.valor_inventario} €`} /></Card>
        <Card><Metric label="Productos" value={d.num_productos} /></Card>
        <Card><Metric label="Recetas" value={d.num_recetas} /></Card>
        <Card><Metric label="Empleados" value={d.num_empleados} /></Card>
      </div>

      <Card>
        <h3 className="font-serif text-2xl text-foreground mb-4">Productos bajo mínimo</h3>
        {d.productos_bajo_minimo.length === 0 ? (
          <p className="font-mono text-sm text-muted-foreground">Todo el stock está por encima del mínimo.</p>
        ) : (
          <table className="w-full text-sm" data-testid="informes-bajo-minimo">
            <thead>
              <tr className="border-b border-border text-left font-mono text-[10px] uppercase tracking-[0.15em] text-muted-foreground">
                <th className="py-2">Producto</th><th className="py-2">Stock</th><th className="py-2">Mínimo</th>
              </tr>
            </thead>
            <tbody>
              {d.productos_bajo_minimo.map((p, i) => (
                <tr key={i} className="border-b border-border/50">
                  <td className="py-3 text-foreground">{p.nombre}</td>
                  <td className="py-3 text-destructive font-mono">{p.stock}</td>
                  <td className="py-3 text-muted-foreground font-mono">{p.minimo}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
    </div>
  );
}

function Metric({ label, value }) {
  return (
    <>
      <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">{label}</div>
      <div className="mt-2 font-serif text-3xl text-foreground">{value}</div>
    </>
  );
}
