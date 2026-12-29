import type { ReactNode } from "react";
import { AlertTriangle, CheckCircle2, Info, XCircle } from "lucide-react";
import { cn } from "@/lib/utils";

export type StatusTone = "success" | "warning" | "danger" | "info" | "neutral";

export interface StatusBadgeProps {
  tone: StatusTone;
  label: string;
  icon?: ReactNode;
  className?: string | undefined;
}

const TONE_CLASSES: Record<StatusTone, string> = {
  success: "border-emerald-500/40 bg-emerald-500/15 text-emerald-300",
  warning: "border-amber-500/40 bg-amber-500/15 text-amber-300",
  danger: "border-rose-500/40 bg-rose-500/15 text-rose-300",
  info: "border-primary-soft/40 bg-primary-soft/15 text-primary-soft",
  neutral: "border-border bg-muted/70 text-muted-foreground",
};

const DEFAULT_ICONS: Record<StatusTone, ReactNode> = {
  success: <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />,
  warning: <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />,
  danger: <XCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />,
  info: <Info className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />,
  neutral: null,
};

export function StatusBadge({ tone, label, icon, className }: StatusBadgeProps) {
  return (
    <span className={cn("ds-badge", TONE_CLASSES[tone], className)}>
      {icon !== undefined ? icon : DEFAULT_ICONS[tone]}
      <span>{label}</span>
    </span>
  );
}
