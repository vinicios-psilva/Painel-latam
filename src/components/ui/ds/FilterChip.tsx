import { X } from "lucide-react";
import { cn } from "@/lib/utils";

export interface FilterChipProps {
  label: string;
  onRemove: () => void;
  className?: string | undefined;
}

export function FilterChip({ label, onRemove, className }: FilterChipProps) {
  return (
    <button
      type="button"
      onClick={onRemove}
      aria-label={`Remover filtro ${label}`}
      className={cn("ds-chip", className)}
    >
      <span>{label}</span>
      <X className="h-3 w-3 shrink-0 opacity-80" aria-hidden="true" />
    </button>
  );
}
