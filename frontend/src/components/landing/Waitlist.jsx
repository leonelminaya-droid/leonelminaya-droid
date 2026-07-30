import { useState, useEffect } from "react";
import axios from "axios";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { Reveal } from "./Reveal";
import { ArrowRight, Check, Loader2 } from "lucide-react";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function Waitlist() {
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [business, setBusiness] = useState("");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [count, setCount] = useState(null);

  useEffect(() => {
    axios
      .get(`${API}/waitlist/count`)
      .then((r) => setCount(r.data.count))
      .catch(() => {});
  }, []);

  const submit = async (e) => {
    e.preventDefault();
    if (!email.trim()) {
      toast.error("Introduce tu correo electrónico");
      return;
    }
    setLoading(true);
    try {
      await axios.post(`${API}/waitlist`, { email, name, business });
      setDone(true);
      setCount((c) => (c === null ? 1 : c + 1));
      toast.success("¡Estás dentro! Te avisaremos del acceso Alpha.");
    } catch (err) {
      const msg = err?.response?.data?.detail || "No se pudo completar el registro";
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <section id="waitlist" data-testid="waitlist-section" className="relative py-24 md:py-40 border-t border-border">
      <div className="mx-auto max-w-[1400px] px-6 md:px-10 grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-20 items-center">
        <Reveal>
          <span className="font-mono text-xs uppercase tracking-[0.3em] text-primary">Acceso anticipado</span>
          <h2 className="mt-6 font-serif text-5xl sm:text-6xl lg:text-7xl tracking-tight leading-[0.9] text-foreground">
            Entra en la <span className="italic text-primary">Alpha</span>.
          </h2>
          <p className="mt-8 text-base md:text-lg text-muted-foreground leading-relaxed max-w-md">
            GPS5.5 OS está en versión 0.0.1. Deja tu correo y serás de los primeros en probar el sistema y a PARRAKE.
          </p>
          {count !== null && (
            <p className="mt-6 font-mono text-sm text-secondary" data-testid="waitlist-count">
              {count} {count === 1 ? "negocio ya en la lista" : "negocios ya en la lista"}
            </p>
          )}
        </Reveal>

        <Reveal delay={0.1}>
          {done ? (
            <div
              data-testid="waitlist-success"
              className="rounded-2xl border border-primary/40 bg-primary/10 p-10 text-center"
            >
              <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-full bg-primary text-primary-foreground">
                <Check size={26} />
              </div>
              <h3 className="font-serif text-3xl text-foreground mb-2">Estás en la lista</h3>
              <p className="text-muted-foreground">Te escribiremos a <span className="text-foreground font-mono text-sm">{email}</span> en cuanto abramos el acceso.</p>
            </div>
          ) : (
            <form onSubmit={submit} data-testid="waitlist-form" className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <FloatingInput id="wl-name" label="Nombre" value={name} onChange={setName} testid="waitlist-name-input" />
                <FloatingInput id="wl-business" label="Negocio (opcional)" value={business} onChange={setBusiness} testid="waitlist-business-input" />
              </div>
              <FloatingInput id="wl-email" label="Correo electrónico" type="email" value={email} onChange={setEmail} testid="waitlist-email-input" required />

              <motion.button
                type="submit"
                data-testid="waitlist-submit-button"
                disabled={loading}
                whileTap={{ scale: 0.98 }}
                className="group flex w-full items-center justify-center gap-3 rounded-full bg-primary px-8 py-5 font-mono text-xs uppercase tracking-[0.25em] text-primary-foreground transition-colors duration-300 hover:bg-primary/90 disabled:opacity-60"
              >
                {loading ? <Loader2 size={16} className="animate-spin" /> : <>Unirme a la lista <ArrowRight size={16} className="transition-transform duration-300 group-hover:translate-x-1" /></>}
              </motion.button>
              <p className="text-center font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
                Sin spam · Solo el aviso de lanzamiento
              </p>
            </form>
          )}
        </Reveal>
      </div>
    </section>
  );
}

function FloatingInput({ id, label, value, onChange, type = "text", testid, required }) {
  return (
    <div className="relative">
      <input
        id={id}
        type={type}
        value={value}
        required={required}
        placeholder=" "
        data-testid={testid}
        onChange={(e) => onChange(e.target.value)}
        className="peer w-full border-0 border-b border-border bg-transparent px-0 py-3 text-foreground outline-none transition-colors duration-300 focus:border-primary"
      />
      <label
        htmlFor={id}
        className="pointer-events-none absolute left-0 top-3 font-mono text-sm text-muted-foreground transition-all duration-300 peer-focus:-top-3.5 peer-focus:text-xs peer-focus:text-primary peer-[:not(:placeholder-shown)]:-top-3.5 peer-[:not(:placeholder-shown)]:text-xs"
      >
        {label}
      </label>
    </div>
  );
}
