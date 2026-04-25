import type { AnchorHTMLAttributes, ButtonHTMLAttributes, HTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";
import { cn } from "../../lib/utils";

export function Button({ className, variant = "primary", ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "secondary" | "danger" | "ghost" }) {
  return (
    <button
      className={buttonClass(variant, className)}
      {...props}
    />
  );
}

export function LinkButton({ className, variant = "primary", ...props }: AnchorHTMLAttributes<HTMLAnchorElement> & { variant?: "primary" | "secondary" | "danger" | "ghost" }) {
  return <a className={buttonClass(variant, className)} {...props} />;
}

export function Card({ className, children, ...props }: HTMLAttributes<HTMLElement> & { children: ReactNode }) {
  return <section className={cn("rounded-lg border border-border bg-card/88 p-5 shadow-glow backdrop-blur", className)} {...props}>{children}</section>;
}

export function Badge({ className, variant = "default", children }: { className?: string; variant?: "default" | "success" | "warning" | "danger" | "info"; children: ReactNode }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-bold uppercase tracking-wide",
        variant === "default" && "border-border bg-white/7 text-muted-foreground",
        variant === "success" && "border-emerald-400/35 bg-emerald-400/12 text-emerald-200",
        variant === "warning" && "border-amber-300/35 bg-amber-300/12 text-amber-100",
        variant === "danger" && "border-red-400/35 bg-red-400/12 text-red-100",
        variant === "info" && "border-cyan-300/35 bg-cyan-300/12 text-cyan-100",
        className
      )}
    >
      {children}
    </span>
  );
}

export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cn(fieldClass, className)} {...props} />;
}

export function Select({ className, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select className={cn(fieldClass, className)} {...props} />;
}

export function Textarea({ className, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cn(fieldClass, "min-h-28 resize-y", className)} {...props} />;
}

export function Switch({
  name,
  defaultChecked,
  checked,
  onCheckedChange,
  label = "Demo only",
  disabled = false
}: {
  name: string;
  defaultChecked?: boolean;
  checked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  label?: string;
  disabled?: boolean;
}) {
  return (
    <label className={cn("inline-flex items-center gap-3 text-sm text-muted-foreground", disabled ? "cursor-not-allowed opacity-60" : "cursor-pointer")}>
      <input
        name={name}
        type="checkbox"
        checked={checked}
        defaultChecked={checked === undefined ? defaultChecked : undefined}
        disabled={disabled}
        onChange={(event) => onCheckedChange?.(event.target.checked)}
        className="peer sr-only"
      />
      <span className="h-6 w-11 rounded-full border border-border bg-white/10 transition after:ml-0.5 after:mt-0.5 after:block after:h-5 after:w-5 after:rounded-full after:bg-slate-300 after:transition peer-checked:bg-primary/45 peer-checked:after:translate-x-5 peer-focus-visible:ring-2 peer-focus-visible:ring-primary/70" aria-hidden="true" />
      {label}
    </label>
  );
}

export function Tabs({ items, active }: { items: string[]; active: string }) {
  return (
    <div className="inline-flex rounded-lg border border-border bg-white/5 p-1">
      {items.map((item) => (
        <span key={item} className={cn("rounded-md px-3 py-1.5 text-sm font-medium text-muted-foreground", item === active && "bg-white/10 text-foreground")}>
          {item}
        </span>
      ))}
    </div>
  );
}

export function Alert({ children, variant = "warning" }: { children: ReactNode; variant?: "warning" | "info" | "danger" }) {
  return (
    <div
      role={variant === "danger" ? "alert" : "status"}
      className={cn(
        "rounded-lg border px-4 py-3 text-sm leading-6",
        variant === "warning" && "border-amber-300/25 bg-amber-300/10 text-amber-50",
        variant === "info" && "border-cyan-300/25 bg-cyan-300/10 text-cyan-50",
        variant === "danger" && "border-red-400/25 bg-red-400/10 text-red-50"
      )}
    >
      {children}
    </div>
  );
}

export function StatCard({ label, value, detail, tone = "info" }: { label: string; value: string; detail?: string; tone?: "success" | "warning" | "danger" | "info" }) {
  return (
    <Card className="p-4">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm text-muted-foreground">{label}</p>
          <p className="mt-2 text-2xl font-bold text-foreground">{value}</p>
          {detail ? <p className="mt-1 text-xs text-muted-foreground">{detail}</p> : null}
        </div>
        <Badge variant={tone}>{tone}</Badge>
      </div>
    </Card>
  );
}

export function PageHeader({ title, eyebrow, description, action }: { title: string; eyebrow?: string; description?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        {eyebrow ? <p className="mb-2 text-xs font-bold uppercase tracking-[0.18em] text-primary">{eyebrow}</p> : null}
        <h1 className="text-3xl font-bold tracking-tight text-foreground">{title}</h1>
        {description ? <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">{description}</p> : null}
      </div>
      {action ? <div className="flex shrink-0 items-center gap-2">{action}</div> : null}
    </div>
  );
}

export function EmptyState({ title, description }: { title: string; description: string }) {
  return (
    <div className="rounded-lg border border-dashed border-border bg-white/[0.03] p-8 text-center">
      <h3 className="text-base font-semibold text-foreground">{title}</h3>
      <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">{description}</p>
    </div>
  );
}

export function LoadingState() {
  return <div className="h-28 animate-pulse rounded-lg border border-border bg-white/[0.04]" />;
}

export function ErrorState({ message }: { message: string }) {
  return <Alert variant="danger">{message}</Alert>;
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="grid gap-2 text-sm font-medium text-slate-300">
      {label}
      {children}
    </label>
  );
}

const fieldClass =
  "h-10 rounded-md border border-input bg-slate-950/50 px-3 text-sm text-foreground outline-none transition placeholder:text-muted-foreground focus:border-primary/70 focus:ring-2 focus:ring-primary/20";

function buttonClass(variant: "primary" | "secondary" | "danger" | "ghost", className?: string) {
  return cn(
    "inline-flex h-10 items-center justify-center rounded-md px-4 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/70 disabled:pointer-events-none disabled:opacity-45",
    variant === "primary" && "bg-primary text-primary-foreground shadow-lg shadow-cyan-950/30 hover:bg-cyan-300",
    variant === "secondary" && "border border-border bg-white/5 text-foreground hover:bg-white/10",
    variant === "danger" && "bg-danger text-white shadow-lg shadow-red-950/30 hover:bg-red-400",
    variant === "ghost" && "text-muted-foreground hover:bg-white/8 hover:text-foreground",
    className
  );
}
