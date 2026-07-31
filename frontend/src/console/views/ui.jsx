export function PageHeader({ eyebrow, title, children }) {
  return (
    <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 mb-8">
      <div>
        <span className="font-mono text-[10px] uppercase tracking-[0.3em] text-primary">{eyebrow}</span>
        <h1 className="mt-2 font-serif text-4xl md:text-5xl tracking-tight text-foreground">{title}</h1>
      </div>
      {children}
    </div>
  );
}

export function Btn({ children, onClick, variant = "primary", type = "button", testid, disabled }) {
  const styles =
    variant === "primary"
      ? "bg-primary text-primary-foreground hover:bg-primary/90"
      : variant === "ghost"
      ? "text-muted-foreground hover:text-foreground hover:bg-muted"
      : "border border-border text-foreground hover:border-primary/50";
  return (
    <button
      type={type}
      data-testid={testid}
      onClick={onClick}
      disabled={disabled}
      className={`inline-flex items-center gap-2 rounded-lg px-4 py-2.5 font-mono text-xs uppercase tracking-[0.15em] transition-colors disabled:opacity-50 ${styles}`}
    >
      {children}
    </button>
  );
}

export function Field({ label, ...props }) {
  return (
    <label className="block">
      <span className="mb-1.5 block font-mono text-[10px] uppercase tracking-[0.15em] text-muted-foreground">{label}</span>
      <input
        {...props}
        className="w-full rounded-lg border border-input bg-background px-3 py-2.5 text-sm text-foreground outline-none focus:border-primary transition-colors"
      />
    </label>
  );
}

export function Card({ children, className = "" }) {
  return <div className={`rounded-2xl border border-border bg-card p-6 ${className}`}>{children}</div>;
}
