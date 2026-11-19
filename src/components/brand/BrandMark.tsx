import { Plane } from "lucide-react";

export function BrandMark({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <span className="btn-brand h-9 w-9 shrink-0 !rounded-xl !shadow-none" aria-hidden="true">
        <Plane className="h-4 w-4 -rotate-45" />
      </span>
      {!compact && (
        <div className="leading-none">
          <div className="font-display text-[15px] font-extrabold tracking-tight text-foreground">
            Qualidade <span className="text-gradient-brand">LATAM</span>
          </div>
          <div className="mt-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
            by Konecta
          </div>
        </div>
      )}
    </div>
  );
}
