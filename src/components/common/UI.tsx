import React, { useEffect } from "react";
import { X } from "lucide-react";

export const Card: React.FC<{
  children: React.ReactNode;
  className?: string;
  interactive?: boolean;
  onClick?: () => void;
}> = ({ children, className = "", interactive = true, onClick }) => (
  <div
    onClick={onClick}
    role={onClick ? "button" : undefined}
    tabIndex={onClick ? 0 : undefined}
    onKeyDown={
      onClick
        ? (e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              onClick();
            }
          }
        : undefined
    }
    className={`rounded-[12px] border border-[var(--border)] bg-[var(--surface)] shadow-[0_1px_3px_rgba(30,33,30,0.04)] p-5 ${
      interactive ? "interactive-card" : ""
    } ${onClick ? "is-clickable cursor-pointer" : ""} ${className}`}
  >
    {children}
  </div>
);

export const PageHeader: React.FC<{
  eyebrow?: string;
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
}> = ({ eyebrow, title, subtitle, actions }) => (
  <div className="flex flex-wrap items-end justify-between gap-4 mb-6 pb-4 border-b border-[var(--border)]">
    <div>
      {eyebrow && (
        <div className="font-mono-tabular text-[11px] font-semibold uppercase tracking-[0.1em] text-[var(--accent)] mb-1">
          {eyebrow}
        </div>
      )}
      <h1 className="font-editorial text-[34px] sm:text-[38px] font-normal leading-[1.06] text-[var(--text)]">
        {title}
      </h1>
      {subtitle && <p className="mt-1.5 text-[13.5px] text-[var(--text-secondary)] max-w-2xl">{subtitle}</p>}
    </div>
    {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
  </div>
);

export const StatCard: React.FC<{
  label: string;
  value: string | number;
  meta?: string;
  actionLabel?: string;
  icon?: React.ReactNode;
  onClick?: () => void;
}> = ({ label, value, meta, actionLabel, icon, onClick }) => (
  <div
    onClick={onClick}
    role={onClick ? "button" : undefined}
    tabIndex={onClick ? 0 : undefined}
    onKeyDown={
      onClick
        ? (e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              onClick();
            }
          }
        : undefined
    }
    className={`group interactive-card ${onClick ? "is-clickable cursor-pointer" : ""} rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-4 shadow-[0_1px_3px_rgba(30,33,30,0.04)] flex flex-col gap-1.5`}
  >
    <div className="flex items-center justify-between text-[12px] font-medium text-[var(--text-secondary)]">
      <span className="group-hover:text-[var(--text)] transition-colors">{label}</span>
      <span className="w-7 h-7 rounded-[8px] bg-[var(--muted-bg)] flex items-center justify-center text-[var(--text-secondary)] group-hover:bg-[var(--accent-soft)] group-hover:text-[var(--accent-ink)] transition-colors">
        {icon}
      </span>
    </div>
    <div className="font-mono-tabular text-[26px] font-semibold tracking-[-0.02em] leading-tight text-[var(--text)]">
      {value}
    </div>
    <div className="min-h-[18px] text-[12px] text-[var(--text-secondary)] flex items-center justify-between gap-2">
      <span className={actionLabel ? "group-hover:hidden" : ""}>{meta}</span>
      {actionLabel && (
        <span className="hidden group-hover:inline-flex items-center gap-1 text-[var(--accent)] font-medium">
          {actionLabel}
        </span>
      )}
    </div>
  </div>
);

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "default" | "primary" | "soft" | "danger";
  size?: "xs" | "sm" | "md";
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant = "default", size = "md", className = "", children, ...rest }, ref) => {
    const variants = {
      default: "border-[var(--border)] bg-[var(--surface)] text-[var(--text)] hover:bg-[var(--surface-hover)] hover:border-[var(--border-strong)]",
      primary: "border-[var(--accent)] bg-[var(--accent)] text-white hover:bg-[var(--accent-hover)] shadow-xs hover:shadow-sm",
      soft: "border-[var(--border)] bg-[var(--muted-bg)] text-[var(--text)] hover:bg-[var(--border)]",
      danger: "border-[color-mix(in_srgb,var(--danger)_30%,transparent)] bg-[var(--danger-soft)] text-[var(--danger)] hover:opacity-90",
    };
    const sizes = {
      xs: "h-[27px] px-2 text-[11.5px] gap-1",
      sm: "h-[31px] px-2.5 text-[12.5px] gap-1.5",
      md: "h-[36px] px-3.5 text-[13px] gap-1.5",
    };
    return (
      <button
        ref={ref}
        {...rest}
        className={`inline-flex items-center justify-center rounded-[9px] border font-medium whitespace-nowrap transition-all duration-150 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer ${variants[variant]} ${sizes[size]} ${className}`}
      >
        {children}
      </button>
    );
  }
);
Button.displayName = "Button";

export const Badge: React.FC<{
  children: React.ReactNode;
  tone?: "neutral" | "accent" | "danger" | "warning";
  className?: string;
}> = ({ children, tone = "neutral", className = "" }) => {
  const tones = {
    neutral: "bg-[var(--muted-bg)] text-[var(--text-secondary)] border-[var(--border)]",
    accent: "bg-[var(--accent-soft)] text-[var(--accent-ink)] border-[color-mix(in_srgb,var(--accent)_24%,transparent)]",
    danger: "bg-[var(--danger-soft)] text-[var(--danger)] border-[color-mix(in_srgb,var(--danger)_24%,transparent)]",
    warning: "bg-[var(--warning-soft)] text-[var(--warning)] border-[color-mix(in_srgb,var(--warning)_24%,transparent)]",
  };
  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-[6px] border text-[11.5px] font-medium ${tones[tone]} ${className}`}
    >
      {children}
    </span>
  );
};

export const ProgressBar: React.FC<{ value: number }> = ({ value }) => (
  <div className="w-full h-[7px] rounded-full bg-[var(--muted-bg)] border border-[var(--border)] overflow-hidden">
    <div
      className="h-full rounded-full bg-[var(--accent)] transition-all duration-300"
      style={{ width: `${Math.min(100, Math.max(0, value))}%` }}
    />
  </div>
);

export const Modal: React.FC<{
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}> = ({ open, onClose, title, subtitle, children }) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-80 flex items-center justify-center p-4 bg-black/45"
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-[520px] max-h-[88vh] overflow-y-auto rounded-[12px] border border-[var(--border)] bg-[var(--surface-elevated)] p-5 shadow-xl">
        <div className="flex items-start justify-between gap-3 mb-4 pb-3 border-b border-[var(--border)]">
          <div>
            <h3 className="font-editorial text-[23px] font-normal leading-tight text-[var(--text)]">{title}</h3>
            {subtitle && <p className="text-[12.5px] text-[var(--text-secondary)] mt-0.5">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="w-8 h-8 inline-flex items-center justify-center rounded-[8px] text-[var(--text-secondary)] hover:bg-[var(--muted-bg)] hover:text-[var(--text)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
};

export const EmptyState: React.FC<{
  title: string;
  description: string;
  icon?: React.ReactNode;
  action?: React.ReactNode;
}> = ({ title, description, icon, action }) => (
  <div className="rounded-[12px] border border-dashed border-[var(--border-strong)] bg-[var(--muted-bg)]/45 p-7 text-center">
    {icon && (
      <div className="w-10 h-10 rounded-[10px] bg-[var(--surface)] border border-[var(--border)] mx-auto mb-3 flex items-center justify-center text-[var(--accent)]">
        {icon}
      </div>
    )}
    <div className="text-[14.5px] font-semibold text-[var(--text)]">{title}</div>
    <p className="mt-1 text-[13px] text-[var(--text-secondary)] max-w-md mx-auto leading-relaxed">{description}</p>
    {action && <div className="mt-4 flex justify-center flex-wrap gap-2">{action}</div>}
  </div>
);

export const LoadingSkeleton: React.FC<{
  lines?: number;
  className?: string;
}> = ({ lines = 3, className = "" }) => (
  <div className={`space-y-2.5 ${className}`} role="status" aria-label="Loading">
    {Array.from({ length: lines }).map((_, idx) => (
      <div
        key={idx}
        className="skeleton-pulse h-3.5"
        style={{ width: idx === lines - 1 ? "62%" : idx % 2 === 0 ? "94%" : "82%" }}
      />
    ))}
  </div>
);

export const inputClass =
  "w-full h-[40px] sm:h-[36px] rounded-[9px] border border-[var(--border)] bg-[var(--surface-elevated)] px-3 text-[15px] sm:text-[13.5px] text-[var(--text)] outline-none focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent-soft)] transition";

export const selectClass =
  "w-full h-[40px] sm:h-[36px] rounded-[9px] border border-[var(--border)] bg-[var(--surface-elevated)] px-2.5 text-[15px] sm:text-[13.5px] text-[var(--text)] outline-none focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent-soft)] transition";
