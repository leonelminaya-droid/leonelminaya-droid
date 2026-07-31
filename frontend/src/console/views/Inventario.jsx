import { useEffect, useState, useCallback } from "react";
import { toast } from "sonner";
import { Plus, Trash2, X } from "lucide-react";
import api from "../api";
import { PageHeader, Card, Btn, Field } from "./ui";

const EMPTY = { nombre: "", categoria: "", unidad: "ud", stock: 0, stock_minimo: 0, precio_compra: 0, precio_venta: 0 };

export default function Inventario() {
  const [items, setItems] = useState([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(EMPTY);

  const load = useCallback(() => {
    api.get("/productos").then((r) => setItems(r.data)).catch(() => {});
  }, []);
  useEffect(() => { load(); }, [load]);

  const save = async (e) => {
    e.preventDefault();
    try {
      await api.post("/productos", {
        ...form,
        stock: Number(form.stock),
        stock_minimo: Number(form.stock_minimo),
        precio_compra: Number(form.precio_compra),
        precio_venta: Number(form.precio_venta),
      });
      toast.success("Producto añadido");
      setOpen(false); setForm(EMPTY); load();
    } catch {
      toast.error("No se pudo guardar");
    }
  };

  const remove = async (id) => {
    await api.delete(`/productos/${id}`);
    toast.success("Producto eliminado");
    load();
  };

  return (
    <div className="p-6 md:p-10 max-w-[1200px]">
      <PageHeader eyebrow="Almacén" title="Inventario">
        <Btn testid="add-producto" onClick={() => setOpen(true)}><Plus size={14} /> Nuevo producto</Btn>
      </PageHeader>

      <Card className="p-0 overflow-hidden">
        <table className="w-full text-sm" data-testid="inventario-table">
          <thead>
            <tr className="border-b border-border text-left font-mono text-[10px] uppercase tracking-[0.15em] text-muted-foreground">
              <th className="p-4">Producto</th><th className="p-4">Categoría</th><th className="p-4">Stock</th><th className="p-4">Mín</th><th className="p-4">P. compra</th><th className="p-4"></th>
            </tr>
          </thead>
          <tbody>
            {items.map((p) => (
              <tr key={p.id} className="border-b border-border/50 hover:bg-muted/40 transition-colors">
                <td className="p-4 text-foreground">{p.nombre}</td>
                <td className="p-4 text-muted-foreground font-mono text-xs">{p.categoria || "—"}</td>
                <td className={`p-4 font-mono ${p.stock < p.stock_minimo ? "text-destructive" : "text-foreground"}`}>{p.stock} {p.unidad}</td>
                <td className="p-4 font-mono text-muted-foreground">{p.stock_minimo}</td>
                <td className="p-4 font-mono text-muted-foreground">{p.precio_compra} €</td>
                <td className="p-4 text-right">
                  <button data-testid={`del-producto-${p.id}`} onClick={() => remove(p.id)} className="text-muted-foreground hover:text-destructive transition-colors"><Trash2 size={16} /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      {open && (
        <Modal onClose={() => setOpen(false)} title="Nuevo producto">
          <form onSubmit={save} data-testid="producto-form" className="grid grid-cols-2 gap-4">
            <div className="col-span-2"><Field label="Nombre" value={form.nombre} onChange={(e) => setForm({ ...form, nombre: e.target.value })} required data-testid="producto-nombre" /></div>
            <Field label="Categoría" value={form.categoria} onChange={(e) => setForm({ ...form, categoria: e.target.value })} />
            <Field label="Unidad" value={form.unidad} onChange={(e) => setForm({ ...form, unidad: e.target.value })} />
            <Field label="Stock" type="number" step="any" value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} data-testid="producto-stock" />
            <Field label="Stock mínimo" type="number" step="any" value={form.stock_minimo} onChange={(e) => setForm({ ...form, stock_minimo: e.target.value })} />
            <Field label="Precio compra €" type="number" step="any" value={form.precio_compra} onChange={(e) => setForm({ ...form, precio_compra: e.target.value })} />
            <Field label="Precio venta €" type="number" step="any" value={form.precio_venta} onChange={(e) => setForm({ ...form, precio_venta: e.target.value })} />
            <div className="col-span-2 flex justify-end gap-3 pt-2">
              <Btn variant="ghost" onClick={() => setOpen(false)}>Cancelar</Btn>
              <Btn type="submit" testid="producto-save">Guardar</Btn>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}

export function Modal({ children, onClose, title }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm" onClick={onClose}>
      <div className="w-full max-w-lg rounded-2xl border border-border bg-card p-6 md:p-8" onClick={(e) => e.stopPropagation()}>
        <div className="mb-6 flex items-center justify-between">
          <h3 className="font-serif text-2xl text-foreground">{title}</h3>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground"><X size={20} /></button>
        </div>
        {children}
      </div>
    </div>
  );
}
