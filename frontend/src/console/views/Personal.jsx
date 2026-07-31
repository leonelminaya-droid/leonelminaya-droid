import { useEffect, useState, useCallback } from "react";
import { toast } from "sonner";
import { Plus, Trash2 } from "lucide-react";
import api from "../api";
import { PageHeader, Card, Btn, Field } from "./ui";
import { Modal } from "./Inventario";

const EMPTY = { nombre: "", puesto: "", telefono: "", salario: 0, activo: true };

export default function Personal() {
  const [items, setItems] = useState([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(EMPTY);

  const load = useCallback(() => {
    api.get("/personal").then((r) => setItems(r.data)).catch(() => {});
  }, []);
  useEffect(() => { load(); }, [load]);

  const save = async (e) => {
    e.preventDefault();
    try {
      await api.post("/personal", { ...form, salario: Number(form.salario) });
      toast.success("Empleado añadido");
      setOpen(false); setForm(EMPTY); load();
    } catch {
      toast.error("No se pudo guardar");
    }
  };

  const remove = async (id) => { await api.delete(`/personal/${id}`); toast.success("Empleado eliminado"); load(); };

  return (
    <div className="p-6 md:p-10 max-w-[1100px]">
      <PageHeader eyebrow="Equipo" title="Personal">
        <Btn testid="add-empleado" onClick={() => setOpen(true)}><Plus size={14} /> Nuevo empleado</Btn>
      </PageHeader>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4" data-testid="personal-list">
        {items.map((e) => (
          <Card key={e.id}>
            <div className="flex items-start justify-between">
              <div>
                <h3 className="font-serif text-xl text-foreground">{e.nombre}</h3>
                <p className="font-mono text-xs text-primary mt-1">{e.puesto || "—"}</p>
              </div>
              <button data-testid={`del-empleado-${e.id}`} onClick={() => remove(e.id)} className="text-muted-foreground hover:text-destructive transition-colors"><Trash2 size={16} /></button>
            </div>
            <div className="mt-4 space-y-1 font-mono text-xs text-muted-foreground">
              <div>Tel: {e.telefono || "—"}</div>
              <div>Salario: {e.salario} €</div>
            </div>
          </Card>
        ))}
      </div>

      {open && (
        <Modal onClose={() => setOpen(false)} title="Nuevo empleado">
          <form onSubmit={save} data-testid="empleado-form" className="grid grid-cols-2 gap-4">
            <div className="col-span-2"><Field label="Nombre" value={form.nombre} onChange={(e) => setForm({ ...form, nombre: e.target.value })} required data-testid="empleado-nombre" /></div>
            <Field label="Puesto" value={form.puesto} onChange={(e) => setForm({ ...form, puesto: e.target.value })} />
            <Field label="Teléfono" value={form.telefono} onChange={(e) => setForm({ ...form, telefono: e.target.value })} />
            <Field label="Salario €" type="number" step="any" value={form.salario} onChange={(e) => setForm({ ...form, salario: e.target.value })} />
            <div className="col-span-2 flex justify-end gap-3 pt-2">
              <Btn variant="ghost" onClick={() => setOpen(false)}>Cancelar</Btn>
              <Btn type="submit" testid="empleado-save">Guardar</Btn>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
