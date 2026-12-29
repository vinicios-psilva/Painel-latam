import type { ReactNode } from "react";
import { AlertTriangle, CheckCircle2, Info, XCircle } from "lucide-react";
import { cn } from "@/lib/utils";

export type StatusTone = "success" | "warning" | "danger" | "info" | "neutral";

export interface StatusBadgeProps {
  tone: StatusTone;
  label: string;
  icon?: ReactNode;
  variant?: "pill" | "dot";
  className?: string | undefined;
}

const TONE_CLASSES: Record<StatusTone, string> = {
  success: "border-emerald-500/35 bg-emerald-500/15 text-emerald-300",
  warning: "border-amber-500/35 bg-amber-500/15 text-amber-300",
  danger: "border-rose-500/35 bg-rose-500/15 text-rose-300",
  info: "border-primary-soft/35 bg-primary-soft/15 text-primary-soft",
  neutral: "border-border/70 bg-muted/60 text-muted-foreground",
};

const DEFAULT_ICONS: Record<StatusTone, ReactNode> = {
  success: <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />,
  warning: <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />,
  danger: <XCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />,
  info: <Info className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />,
  neutral: null,
};

export function StatusBadge({
  tone,
  label,
  icon,
  variant = "dot",
  className,
}: StatusBadgeProps) {
  const visual =
    variant === "dot" ? (
      <span className="ds-badge__dot" aria-hidden="true" />
    ) : icon !== undefined ? (
      icon
    ) : (
      DEFAULT_ICONS[tone]
    );

  return (
    <span className={cn("ds-badge", TONE_CLASSES[tone], className)}>
      {visual}
      <span>{label}</span>
    </span>
  );
}