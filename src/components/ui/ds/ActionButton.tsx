import type { ButtonHTMLAttributes, ReactNode } from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

export type ActionButtonVariant = "primary" | "secondary" | "ghost" | "danger";

export interface ActionButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ActionButtonVariant | undefined;
  loading?: boolean | undefined;
  disabledReason?: string | undefined;
  leftIcon?: ReactNode;
  children: ReactNode;
}

const VARIANT_CLASSES: Record<ActionButtonVariant, string> = {
  primary: "ds-btn ds-btn--primary",
  secondary: "ds-btn ds-btn--secondary",
  ghost: "ds-btn ds-btn--ghost",
  danger: "ds-btn ds-btn--danger",
};

export function ActionButton({
  variant = "ghost",
  loading = false,
  disabledReason,
  disabled,
  leftIcon,
  title,
  type = "button",
  className,
  children,
  ...rest
}: ActionButtonProps) {
  const isDisabled = Boolean(disabled) || loading;
  const resolvedTitle = isDisabled && disabledReason ? disabledReason : title;

  return (
    <button
      type={type}
      disabled={isDisabled}
      aria-disabled={isDisabled || undefined}
      aria-busy={loading || undefined}
      title={resolvedTitle}
      className={cn(VARIANT_CLASSES[variant], className)}
      {...rest}
    >
      {loading ? (
        <Loader2 className="h-4 w-4 shrink-0 animate-spin" aria-hidden="true" />
      ) : (
        leftIcon
      )}
      <span>{children}</span>
    </button>
  );
}
