import { useEffect, useState, useCallback } from "react";
import { toast } from "sonner";
import { Flame, Check } from "lucide-react";
import api from "../api";
import { PageHeader, Card, Btn } from "./ui";

export default function Cocina() {
  const [items, setItems] = useState([]);

  const load = useCallback(() => {
    api.get("/cocina").then((r) => setItems(r.data)).catch(() => {});
  }, []);
  useEffect(() => { load(); }, [load]);

  const producir = async (id, nombre) => {
    try {
      await api.post(`/cocina/producir/${id}`);
      toast.success(`Producida: ${nombre}. Stock descontado.`);
      load();
    } catch (e) {
      toast.error(e?.response?.data?.detail || "No se pudo producir");
    }
  };

  return (
    <div className="p-6 md:p-10 max-w-[1100px]">
      <PageHeader eyebrow="Producción" title="Cocina" />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4" data-testid="cocina-list">
        {items.map((r) => (
          <Card key={r.id} className={r.puede_producir ? "border-primary/30" : ""}>
            <div className="flex items-start justify-between">
              <div>
                <h3 className="font-serif text-2xl text-foreground">{r.nombre}</h3>
                <p className="font-mono text-xs text-muted-foreground mt-1">{r.raciones} raciones</p>
              </div>
              {r.puede_producir ? (
                <span className="flex items-center gap-1 font-mono text-[10px] uppercase tracking-[0.15em] text-secondary"><Check size={12} /> Lista</span>
              ) : (
                <span className="font-mono text-[10px] uppercase tracking-[0.15em] text-destructive">Falta stock</span>
              )}
            </div>

            {r.faltantes.length > 0 && (
              <ul className="mt-4 space-y-1">
                {r.faltantes.map((f, i) => (
                  <li key={i} className="font-mono text-xs text-muted-foreground">
                    — {f.nombre}: {f.disponible} / {f.necesita}
                  </li>
                ))}
              </ul>
            )}

            <div className="mt-5">
              <Btn testid={`producir-${r.id}`} disabled={!r.puede_producir} onClick={() => producir(r.id, r.nombre)}>
                <Flame size={14} /> Producir 1
              </Btn>
            </div>
          </Card>
        ))}
        {items.length === 0 && <p className="font-mono text-sm text-muted-foreground">No hay recetas activas.</p>}
      </div>
    </div>
  );
}
