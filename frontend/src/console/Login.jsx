import { useState } from "react";
import { motion } from "framer-motion";
import { useAuth } from "./AuthContext";
import { Terminal, Loader2 } from "lucide-react";

export default function Login() {
  const { login, error } = useAuth();
  const [usuario, setUsuario] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    await login(usuario.trim(), password);
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-6 grain">
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute left-1/2 top-1/2 h-[500px] w-[500px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary/15 blur-[140px]" />
      </div>
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-10 w-full max-w-md"
      >
        <div className="mb-10 text-center">
          <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl border border-primary/40 bg-primary/10 text-primary">
            <Terminal size={26} />
          </div>
          <h1 className="font-serif text-5xl tracking-tight text-foreground">PARRAKE</h1>
          <p className="mt-2 font-mono text-xs uppercase tracking-[0.3em] text-muted-foreground">
            GPS5.5 OS — Consola
          </p>
        </div>

        <form onSubmit={submit} data-testid="login-form" className="space-y-5 rounded-2xl border border-border bg-card/80 p-8 backdrop-blur">
          <div>
            <label className="mb-2 block font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">Usuario</label>
            <input
              data-testid="login-usuario"
              value={usuario}
              onChange={(e) => setUsuario(e.target.value)}
              autoFocus
              className="w-full rounded-lg border border-input bg-background px-4 py-3 text-foreground outline-none focus:border-primary transition-colors"
              placeholder="leo"
            />
          </div>
          <div>
            <label className="mb-2 block font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">Contraseña</label>
            <input
              data-testid="login-password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-lg border border-input bg-background px-4 py-3 text-foreground outline-none focus:border-primary transition-colors"
              placeholder="••••••"
            />
          </div>

          {error && (
            <p data-testid="login-error" className="font-mono text-xs text-destructive">{error}</p>
          )}

          <button
            type="submit"
            data-testid="login-submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-primary py-3.5 font-mono text-xs uppercase tracking-[0.2em] text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-60"
          >
            {loading ? <Loader2 size={16} className="animate-spin" /> : "Entrar"}
          </button>
          <p className="text-center font-mono text-[10px] text-muted-foreground">demo: leo / gps55</p>
        </form>
      </motion.div>
    </div>
  );
}
