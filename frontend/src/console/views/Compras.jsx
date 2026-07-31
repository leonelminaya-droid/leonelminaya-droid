import { useEffect, useState, useCallback } from "react";
import { toast } from "sonner";
import { Plus, PackageCheck, Trash2 } from "lucide-react";
import api from "../api";
import { PageHeader, Card, Btn, Field } from "./ui";
import { Modal } from "./Inventario";

export default function Compras() {
  const [compras, setCompras] = useState([]);
  const [productos, setProductos] = useState([]);
  const [open, setOpen] = useState(false);
  const [proveedor, setProveedor] = useState("");
  const [lineas, setLineas] = useState([{ producto_id: "", cantidad: 1, precio: 0 }]);

  const load = useCallback(() => {
    api.get("/compras").then((r) => setCompras(r.data)).catch(() => {});
    api.get("/productos").then((r) => setProductos(r.data)).catch(() => {});
  }, []);
  useEffect(() => { load(); }, [load]);

  const crear = async (e) => {
    e.preventDefault();
    const validLines = lineas.filter((l) => l.producto_id).map((l) => ({ ...l, cantidad: Number(l.cantidad), precio: Number(l.precio) }));
    if (!proveedor || validLines.length === 0) return toast.error("Proveedor y al menos una línea");
    await api.post("/compras", { proveedor, lineas: validLines });
    toast.success("Pedido creado");
    setOpen(false); setProveedor(""); setLineas([{ producto_id: "", cantidad: 1, precio: 0 }]); load();
  };

  const recibir = async (id) => {
    try {
      await api.post(`/compras/${id}/recibir`);
      toast.success("Compra recibida — stock actualizado");
      load();
    } catch (e) {
      toast.error(e?.response?.data?.detail || "Error");
    }
  };

  const setLinea = (i, patch) => setLineas((ls) => ls.map((l, idx) => (idx === i ? { ...l, ...patch } : l)));

  return (
    <div className="p-6 md:p-10 max-w-[1100px]">
      <PageHeader eyebrow="Proveedores" title="Compras">
        <Btn testid="add-compra" onClick={() => setOpen(true)}><Plus size={14} /> Nuevo pedido</Btn>
      </PageHeader>

      <div className="space-y-4" data-testid="compras-list">
        {compras.map((c) => (
          <Card key={c.id}>
            <div className="flex items-start justify-between">
              <div>
                <h3 className="font-serif text-xl text-foreground">{c.proveedor}</h3>
                <p className="font-mono text-xs text-muted-foreground mt-1">{c.lineas.length} líneas</p>
              </div>
              {c.recibida ? (
                <span className="font-mono text-[10px] uppercase tracking-[0.15em] text-secondary">Recibida</span>
              ) : (
                <Btn testid={`recibir-${c.id}`} onClick={() => recibir(c.id)}><PackageCheck size={14} /> Recibir</Btn>
              )}
            </div>
            <ul className="mt-3 space-y-1">
              {c.lineas.map((l, i) => (
                <li key={i} className="font-mono text-xs text-foreground/80">— {l.nombre} · {l.cantidad} · {l.precio} €</li>
              ))}
            </ul>
          </Card>
        ))}
        {compras.length === 0 && <p className="font-mono text-sm text-muted-foreground">No hay pedidos.</p>}
      </div>

      {open && (
        <Modal onClose={() => setOpen(false)} title="Nuevo pedido de compra">
          <form onSubmit={crear} data-testid="compra-form" className="space-y-4">
            <Field label="Proveedor" value={proveedor} onChange={(e) => setProveedor(e.target.value)} required data-testid="compra-proveedor" />
            <div className="space-y-3">
              {lineas.map((l, i) => (
                <div key={i} className="grid grid-cols-6 gap-2 items-end">
                  <div className="col-span-3">
                    <select
                      data-testid={`compra-linea-producto-${i}`}
                      value={l.producto_id}
                      onChange={(e) => setLinea(i, { producto_id: e.target.value })}
                      className="w-full rounded-lg border border-input bg-background px-2 py-2 text-xs text-foreground outline-none focus:border-primary"
                    >
                      <option value="">Producto…</option>
                      {productos.map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}
                    </select>
                  </div>
                  <input type="number" step="any" value={l.cantidad} onChange={(e) => setLinea(i, { cantidad: e.target.value })} className="col-span-1 rounded-lg border border-input bg-background px-2 py-2 text-xs text-foreground outline-none focus:border-primary" placeholder="Cant" />
                  <input type="number" step="any" value={l.precio} onChange={(e) => setLinea(i, { precio: e.target.value })} className="col-span-2 rounded-lg border border-input bg-background px-2 py-2 text-xs text-foreground outline-none focus:border-primary" placeholder="Precio €" />
                </div>
              ))}
              <button type="button" onClick={() => setLineas([...lineas, { producto_id: "", cantidad: 1, precio: 0 }])} className="font-mono text-[10px] uppercase tracking-[0.15em] text-primary hover:underline">+ añadir línea</button>
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <Btn variant="ghost" onClick={() => setOpen(false)}>Cancelar</Btn>
              <Btn type="submit" testid="compra-save">Crear pedido</Btn>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
