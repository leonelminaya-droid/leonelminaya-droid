import { useEffect, useState, useCallback } from "react";
import { toast } from "sonner";
import { Plus, Trash2 } from "lucide-react";
import api from "../api";
import { PageHeader, Card, Btn, Field } from "./ui";
import { Modal } from "./Inventario";

export default function Recetas() {
  const [recetas, setRecetas] = useState([]);
  const [productos, setProductos] = useState([]);
  const [open, setOpen] = useState(false);
  const [nombre, setNombre] = useState("");
  const [raciones, setRaciones] = useState(1);
  const [ingOpen, setIngOpen] = useState(null); // receta id
  const [ing, setIng] = useState({ producto_id: "", cantidad: 1 });

  const load = useCallback(() => {
    api.get("/recetas").then((r) => setRecetas(r.data)).catch(() => {});
    api.get("/productos").then((r) => setProductos(r.data)).catch(() => {});
  }, []);
  useEffect(() => { load(); }, [load]);

  const crear = async (e) => {
    e.preventDefault();
    await api.post("/recetas", { nombre, raciones: Number(raciones), activa: true });
    toast.success("Receta creada");
    setOpen(false); setNombre(""); setRaciones(1); load();
  };

  const addIng = async (e) => {
    e.preventDefault();
    if (!ing.producto_id) return toast.error("Elige un producto");
    await api.post(`/recetas/${ingOpen}/ingredientes`, { producto_id: ing.producto_id, cantidad: Number(ing.cantidad) });
    toast.success("Ingrediente añadido");
    setIngOpen(null); setIng({ producto_id: "", cantidad: 1 }); load();
  };

  const delReceta = async (id) => { await api.delete(`/recetas/${id}`); toast.success("Receta eliminada"); load(); };
  const delIng = async (ingId) => { await api.delete(`/ingredientes/${ingId}`); load(); };

  return (
    <div className="p-6 md:p-10 max-w-[1100px]">
      <PageHeader eyebrow="Escandallos" title="Recetas">
        <Btn testid="add-receta" onClick={() => setOpen(true)}><Plus size={14} /> Nueva receta</Btn>
      </PageHeader>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4" data-testid="recetas-list">
        {recetas.map((r) => (
          <Card key={r.id}>
            <div className="flex items-start justify-between">
              <div>
                <h3 className="font-serif text-2xl text-foreground">{r.nombre}</h3>
                <p className="font-mono text-xs text-muted-foreground mt-1">{r.raciones} raciones</p>
              </div>
              <button data-testid={`del-receta-${r.id}`} onClick={() => delReceta(r.id)} className="text-muted-foreground hover:text-destructive transition-colors"><Trash2 size={16} /></button>
            </div>
            <ul className="mt-4 space-y-1.5">
              {(r.ingredientes || []).map((i) => (
                <li key={i.ing_id} className="flex items-center justify-between font-mono text-xs text-foreground/80">
                  <span>— {i.nombre} · {i.cantidad} {i.unidad}</span>
                  <button onClick={() => delIng(i.ing_id)} className="text-muted-foreground hover:text-destructive"><Trash2 size={12} /></button>
                </li>
              ))}
              {(r.ingredientes || []).length === 0 && <li className="font-mono text-xs text-muted-foreground">Sin ingredientes</li>}
            </ul>
            <div className="mt-4">
              <Btn variant="outline" testid={`add-ing-${r.id}`} onClick={() => setIngOpen(r.id)}><Plus size={12} /> Ingrediente</Btn>
            </div>
          </Card>
        ))}
      </div>

      {open && (
        <Modal onClose={() => setOpen(false)} title="Nueva receta">
          <form onSubmit={crear} data-testid="receta-form" className="space-y-4">
            <Field label="Nombre" value={nombre} onChange={(e) => setNombre(e.target.value)} required data-testid="receta-nombre" />
            <Field label="Raciones" type="number" value={raciones} onChange={(e) => setRaciones(e.target.value)} />
            <div className="flex justify-end gap-3 pt-2">
              <Btn variant="ghost" onClick={() => setOpen(false)}>Cancelar</Btn>
              <Btn type="submit" testid="receta-save">Crear</Btn>
            </div>
          </form>
        </Modal>
      )}

      {ingOpen && (
        <Modal onClose={() => setIngOpen(null)} title="Añadir ingrediente">
          <form onSubmit={addIng} data-testid="ingrediente-form" className="space-y-4">
            <label className="block">
              <span className="mb-1.5 block font-mono text-[10px] uppercase tracking-[0.15em] text-muted-foreground">Producto</span>
              <select
                data-testid="ingrediente-producto"
                value={ing.producto_id}
                onChange={(e) => setIng({ ...ing, producto_id: e.target.value })}
                className="w-full rounded-lg border border-input bg-background px-3 py-2.5 text-sm text-foreground outline-none focus:border-primary"
              >
                <option value="">Selecciona…</option>
                {productos.map((p) => <option key={p.id} value={p.id}>{p.nombre} ({p.unidad})</option>)}
              </select>
            </label>
            <Field label="Cantidad" type="number" step="any" value={ing.cantidad} onChange={(e) => setIng({ ...ing, cantidad: e.target.value })} />
            <div className="flex justify-end gap-3 pt-2">
              <Btn variant="ghost" onClick={() => setIngOpen(null)}>Cancelar</Btn>
              <Btn type="submit" testid="ingrediente-save">Añadir</Btn>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
